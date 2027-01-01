import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, it, onTestFinished } from "vite-plus/test";

const hook = path.resolve(import.meta.dirname, "stop-verify.mjs");

function workspace() {
  const root = mkdtempSync(path.join(tmpdir(), "harnavel-static-stop-verify-"));
  onTestFinished(() => {
    rmSync(root, { recursive: true, force: true });
  });
  const repo = path.join(root, "repo");
  const env = {
    PATH: [root, "/usr/bin", "/bin"].join(path.delimiter),
    TMPDIR: root,
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
  };
  const git = (...args: string[]) =>
    execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", ...args], {
      cwd: repo,
      env,
      stdio: "pipe",
    });
  const pnpm = (script: string) => {
    writeFileSync(path.join(root, "pnpm"), `#!/bin/sh\n${script}\n`, { mode: 0o755 });
  };
  const change = (file = "changed.ts", content = "export {};\n") => {
    mkdirSync(path.dirname(path.join(repo, file)), { recursive: true });
    writeFileSync(path.join(repo, file), content);
  };

  execFileSync("git", ["init", "-q", repo], { env });
  git("commit", "-q", "--allow-empty", "-m", "initial");
  change();
  pnpm("");

  return {
    change,
    pnpm,
    revert: () => {
      rmSync(path.join(repo, "changed.ts"));
    },
    read: (file: string) => readFileSync(path.join(repo, file), "utf8"),
    commit: () => {
      git("add", "-A");
      git("commit", "-q", "-m", "change");
    },
    stop: (payload: object = { session_id: "one" }, ...args: string[]) => {
      const output = execFileSync(process.execPath, [hook, ...args], {
        cwd: repo,
        env,
        encoding: "utf8",
        input: JSON.stringify(payload),
      });

      return (output === "" ? {} : JSON.parse(output)) as {
        decision?: string;
        reason?: string;
        systemMessage?: string;
      };
    },
  };
}

const failUnitTests = 'test "$1" != test:unit || { echo "unit test output"; exit 1; }';

describe("停止前の検証", () => {
  it("検査が失敗したら、失敗の内容を添えて差し戻す", () => {
    const { pnpm, stop } = workspace();
    pnpm(failUnitTests);

    const result = stop();

    assert.equal(result.decision, "block");
    assert.match(result.reason ?? "", /\[test:unit\]\nunit test output/);
    assert.doesNotMatch(result.reason ?? "", /\[lint:check\]/);
  });

  it("長すぎて省いた出力は、全文を読める場所を示す", () => {
    const { pnpm, stop } = workspace();
    pnpm('test "$1" != test:unit || { seq -f "line %g" 1 100; exit 1; }');

    const { reason = "" } = stop();
    const file = /Full output: (\S+)/.exec(reason)?.[1];

    assert.doesNotMatch(reason, /line 100/);
    assert.match(readFileSync(file ?? "", "utf8"), /line 100/);
  });

  it("自動で直すのは変更したファイルだけで、削除だけの変更でもほかのファイルを書き換えない", () => {
    const { change, pnpm, commit, read, revert, stop } = workspace();
    // 本物と同じく、ファイルを渡されなければ全体を書き換える。
    pnpm(
      `test "$1" = exec || exit 0
      files=$(for arg in "$@"; do test ! -f "$arg" || echo "$arg"; done)
      for file in \${files:-*.ts}; do echo fixed > "$file"; done`,
    );
    change("other.ts", "untouched");
    commit();

    change("edited.ts", "edited");
    stop();
    assert.equal(read("edited.ts"), "fixed\n");
    assert.equal(read("other.ts"), "untouched");

    commit();
    revert();
    stop();
    assert.equal(read("other.ts"), "untouched");
  });

  it("ビルドで型を作り直してから、型を確かめる", () => {
    const { pnpm, stop } = workspace();
    pnpm(
      'case "$1" in build) sleep 0.2; touch generated ;; types:check) test -f generated ;; esac',
    );

    assert.deepEqual(stop(), {});
  });

  it("文書だけの変更では、コードの検査を走らせない", () => {
    const { change, pnpm, revert, stop } = workspace();
    pnpm('case "$1" in exec|format:check|lint:docs) ;; *) exit 1 ;; esac');
    revert();
    change("docs/readme.md", "# 文書\n");
    change("README.md", "# 文書\n");

    assert.deepEqual(stop(), {});
  });

  it("サイトのページになる Markdown の変更では、ビルドも確かめる", () => {
    const { change, pnpm, revert, stop } = workspace();
    pnpm('test "$1" != build || { echo "build output"; exit 1; }');
    revert();
    change("src/pages/about.md", "# ページ\n");

    assert.match(stop().reason ?? "", /\[build\]\nbuild output/);
  });

  it("直らない失敗は3回差し戻し、その後は失敗したままであることを利用者に知らせて停止を許す", () => {
    const { pnpm, stop } = workspace();
    pnpm(failUnitTests);

    const decisions = [1, 2, 3].map(() => stop().decision);
    const last = stop();

    assert.deepEqual(decisions, ["block", "block", "block"]);
    assert.equal(last.decision, undefined);
    assert.match(last.systemMessage ?? "", /unit test output/);
    assert.equal(stop().decision, "block");
  });

  it("Antigravity にも同じ回数だけ差し戻す", () => {
    const { pnpm, stop } = workspace();
    pnpm(failUnitTests);

    const results = [1, 2, 3, 4].map(() => stop({ conversationId: "one" }, "--format=antigravity"));

    assert.deepEqual(
      results.map(({ decision }) => decision),
      ["continue", "continue", "continue", undefined],
    );
  });

  it("直るか変更がなくなったら数え直し、ほかのセッションの回数とも混ぜない", () => {
    const { change, pnpm, revert, stop } = workspace();
    const blocksThreeTimes = () => {
      assert.deepEqual(
        [1, 2, 3].map(() => stop().decision),
        ["block", "block", "block"],
      );
    };
    pnpm(failUnitTests);
    blocksThreeTimes();
    assert.equal(stop({ session_id: "two" }).decision, "block");

    pnpm("");
    assert.deepEqual(stop(), {});
    pnpm(failUnitTests);
    blocksThreeTimes();

    revert();
    assert.deepEqual(stop(), {});
    change();
    blocksThreeTimes();
  });
});
