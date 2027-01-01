import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

import files from "./harnavel-files.json" with { type: "json" };

const root = path.resolve(import.meta.dirname, "..");
const harnavel = process.argv[2];

if (harnavel === undefined) {
  console.error("Usage: node scripts/compare-harnavel.ts <path to a harnavel checkout>");
  process.exit(2);
}

function git(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(
    "git",
    ["-C", path.resolve(harnavel ?? ""), ...args],
    {
      encoding: "utf8",
    },
  );

  if (status !== 0) {
    throw new Error(`git ${args.join(" ")} failed:\n${stderr}`);
  }

  return stdout;
}

const drifted = files.identical.filter(
  (file) => git("show", `origin/main:${file}`) !== readFileSync(path.join(root, file), "utf8"),
);
const changes = git(
  "log",
  "--oneline",
  "--stat",
  `${files.syncedCommit}..origin/main`,
  "--",
  ...files.adapted,
);

if (drifted.length > 0) {
  console.log(`Differs from harnavel, but must be identical:\n${drifted.join("\n")}\n`);
}

if (changes !== "") {
  console.log(`Changed in harnavel since ${files.syncedCommit.slice(0, 7)}:\n${changes}`);
}

if (drifted.length > 0 || changes !== "") {
  process.exitCode = 1;
} else {
  console.log("✓ Nothing to absorb from harnavel.");
}
