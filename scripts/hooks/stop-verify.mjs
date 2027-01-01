#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const isAntigravity = process.argv.includes("--format=antigravity");

// 直せない失敗で停止できなくなるのを防ぐ。stop_hook_active は「2回目以降か」しか表さないため、回数は自分で数える。
const MAX_BLOCKS = 3;

// Antigravity は {} で停止を許可し、利用者向けの表示欄がない。Claude Code / Codex は空出力で許可する。
function allowStop(systemMessage) {
  if (isAntigravity) {
    console.log("{}");
  } else if (systemMessage) {
    console.log(JSON.stringify({ systemMessage }));
  }
}

function blockStop(reason) {
  console.log(JSON.stringify({ decision: isAntigravity ? "continue" : "block", reason }));
}

async function main() {
  const payload = JSON.parse(readFileSync(0, "utf8"));

  const blocksFile = join(tmpdir(), `stop-verify-${payload.session_id ?? payload.conversationId}`);
  const blocks = existsSync(blocksFile) ? Number(readFileSync(blocksFile, "utf8")) : 0;

  const repo = run(["git", "rev-parse", "--show-toplevel"]).stdout.trim();
  const changed = [
    ...gitFiles(["diff", "--name-only", "HEAD"], repo),
    ...gitFiles(["ls-files", "--others", "--exclude-standard"], repo),
  ];

  if (changed.length === 0) {
    rmSync(blocksFile, { force: true });
    allowStop();

    return;
  }

  // 直せなかったものは、後の検査が報告する。ファイルを渡さないと、変更していないファイルまで書き換える。
  const existing = changed.filter((file) => existsSync(join(repo, file)));

  if (existing.length > 0) {
    const target = ["--no-error-on-unmatched-pattern", ...existing];
    run(["pnpm", "exec", "vp", "lint", "--fix", ...target], repo);
    run(["pnpm", "exec", "vp", "fmt", ...target], repo);
  }

  const check = (name) => runAsync(["pnpm", name], repo, name);
  const results = [];

  // src の Markdown はサイトのページになるため、リポジトリの文書だけを除く。
  if (changed.some((file) => !/^(docs\/.*|[^/]+)\.md$/.test(file))) {
    // ビルドは型の生成も兼ねる。並列に走らせると、型検査が書き換え中の型を読む。
    results.push(await check("build"));
    results.push(
      ...(await Promise.all(["lint:check", "types:check", "unused:check", "test:unit"].map(check))),
    );
  }

  results.push(...(await Promise.all(["format:check", "lint:docs"].map(check))));

  const failures = results.filter(({ status }) => status !== 0);

  if (failures.length === 0) {
    rmSync(blocksFile, { force: true });
    allowStop();

    return;
  }

  const details = failures.map(({ title, output }) => `\n[${title}]\n${trim(output)}`);

  if (blocks >= MAX_BLOCKS) {
    rmSync(blocksFile, { force: true });
    allowStop(["検証に失敗したまま停止しました。", ...details].join("\n"));

    return;
  }

  writeFileSync(blocksFile, String(blocks + 1));
  blockStop(
    [
      "Verification failed before completion. Fix these issues before completing the task.",
      ...details,
    ].join("\n"),
  );
}

try {
  await main();
} catch (error) {
  if (isAntigravity) {
    const detail = error instanceof Error ? (error.stack ?? error.message) : String(error);
    blockStop(`stop-verify.mjs crashed. Blocking stop.\n${detail}`);
  } else {
    throw error;
  }
}

function gitFiles(command, cwd) {
  return run(["git", ...command, "-z"], cwd)
    .stdout.split("\0")
    .filter(Boolean);
}

function run([command, ...args], cwd) {
  return spawnSync(command, args, { cwd, encoding: "utf8" });
}

function runAsync([command, ...args], cwd, title) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd });
    let output = "";

    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("error", (error) => {
      resolve({ title, status: null, output: `Failed to spawn: ${error.message}` });
    });
    child.on("close", (status) => {
      resolve({ title, status, output: output.trim() || `Exited with ${status}.` });
    });
  });
}

function trim(output) {
  const lines = output.split("\n");

  if (lines.length <= 40) {
    return output;
  }

  const file = join(mkdtempSync(join(tmpdir(), "stop-verify-")), "output.txt");
  writeFileSync(file, output);

  return [
    ...lines.slice(0, 40),
    `... truncated ${lines.length - 40} lines. Full output: ${file}`,
  ].join("\n");
}
