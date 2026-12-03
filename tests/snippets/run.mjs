// Checks the code snippets in the skill's reference files.
//
// 1. Every snippet marked with <!-- snippet: tests/snippets/<file> --> in
//    skills/bitnob/references/*.md matches that file. When the file has
//    "snippet-start" and "snippet-end" comment lines, only the code between
//    them is shown in the reference file. The rest is setup the test needs,
//    such as the signing helper from auth.md.
// 2. Every snippet file runs, and its output passes the check listed for it
//    below. Most run against the sandbox.
//
// Run from the repo root with sandbox credentials in the environment:
//   node --env-file-if-exists=.env --test tests/snippets/run.mjs
// Snippets that cost noticeable sandbox funds (card-flow) only run when
// BITNOB_RUN_COSTLY=1 is set.
//
// Locally, a language whose runtime isn't installed is skipped. In CI it fails.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { test } from "node:test";

const referencesDir = "skills/bitnob/references";
const snippetsDir = "tests/snippets";

const runners = {
  ".mjs": ["node", []],
  ".py": ["python3", []],
  ".go": ["go", ["run"]],
  ".php": ["php", []],
};

// What each snippet must print, keyed by file name without the extension.
// Snippets print one JSON value per line. Output is checked here and never
// printed, because some responses hold account details.
const checks = {
  auth: {
    sandbox: true,
    check([whoami, validate], path) {
      assert.equal(whoami?.data?.environment, "sandbox", `${path}: GET whoami failed (${whoami?.code ?? whoami?.error?.code ?? "no environment"})`);
      assert.equal(validate?.success, true, `${path}: signed POST failed (${validate?.code ?? validate?.error?.code})`);
      assert.equal(validate?.data?.valid, true, `${path}: the address wasn't validated`);
    },
  },
  "payout-flow": {
    sandbox: true,
    check(lines, path) {
      const last = lines.at(-1);
      assert.equal(last?.status, "SUCCESS", `${path}: the payout ended as ${last?.status ?? JSON.stringify(last)}`);
    },
  },
  "stablecoin-receive": {
    sandbox: true,
    check([out], path) {
      assert.equal(out?.decimals, 6, `${path}: USDT decimals`);
      assert.equal(out?.status, "active", `${path}: the address isn't active`);
      assert.match(out?.address ?? "", /^0x[0-9a-fA-F]{40}$/, `${path}: not a Polygon address`);
    },
  },
  "stablecoin-send": {
    sandbox: true,
    check([out], path) {
      assert.deepEqual(out, { status: "pending", hasId: true }, `${path}: the send wasn't accepted`);
    },
  },
  "webhook-handler": {
    sandbox: false,
    check([out], path) {
      assert.deepEqual(out, { signed: 200, replayed: 200, tampered: 401, reserialized: 401, handledOnce: true, failed: 500, redelivered: 200, recordedAfterWork: true, nonAsciiSignature: false }, `${path}: wrong responses`);
    },
  },
  "webhook-verify": {
    sandbox: false,
    check([out], path) {
      assert.deepEqual(out, { signed: true, tampered: false, missing: false, non_ascii: false }, `${path}: wrong verification results`);
    },
  },
  "card-flow": {
    sandbox: true,
    // Costs $4 of sandbox USDC a run.
    costly: true,
    check([out], path) {
      assert.deepEqual(out, { status: "active", balance: "2000000" }, `${path}: the card isn't active with a $2 balance`);
    },
  },
  trade: {
    sandbox: true,
    check([out], path) {
      assert.deepEqual(out, { status: "filled", filled: "1" }, `${path}: the order didn't fill`);
    },
  },
  "virtual-account": {
    sandbox: true,
    check([out], path) {
      assert.equal(out?.status, "active", `${path}: the account isn't active`);
      assert.deepEqual(out?.deposits, [["credit", "1000000", "completed"]], `${path}: the simulated deposit isn't listed`);
    },
  },
  "payout-events": {
    sandbox: false,
    check(lines, path) {
      assert.deepEqual(lines, [{ status: "SUCCESS" }], `${path}: out-of-order events changed the final status`);
    },
  },
};

function installed(command) {
  return spawnSync(command, ["--version"], { stdio: "ignore" }).status === 0
    || spawnSync(command, ["version"], { stdio: "ignore" }).status === 0;
}

// The part of a snippet file that's shown in a reference file.
function shownPart(source) {
  const lines = source.split("\n");
  const start = lines.findIndex((line) => /^\s*(\/\/|#) snippet-start\s*$/.test(line));
  const end = lines.findIndex((line) => /^\s*(\/\/|#) snippet-end\s*$/.test(line));
  if (start === -1 && end === -1) return source;
  assert.ok(start !== -1 && end > start, "snippet-start and snippet-end must both be present, in order");
  return lines.slice(start + 1, end).join("\n") + "\n";
}

// Snippet markers in the reference files: path -> [{ file, code }].
function markedSnippets() {
  const found = new Map();
  const marker = /<!-- snippet: (\S+) -->\n```[a-z]*\n([\s\S]*?)```/g;
  for (const name of readdirSync(referencesDir).filter((n) => n.endsWith(".md"))) {
    const text = readFileSync(`${referencesDir}/${name}`, "utf8");
    for (const [, path, code] of text.matchAll(marker)) {
      if (!found.has(path)) found.set(path, []);
      found.get(path).push({ file: `${referencesDir}/${name}`, code });
    }
  }
  return found;
}

const snippetFiles = readdirSync(snippetsDir)
  .filter((name) => name !== "run.mjs" && runners[name.slice(name.lastIndexOf("."))])
  .map((name) => `${snippetsDir}/${name}`);

test("snippets in the reference files match the tested files", () => {
  const marked = markedSnippets();
  assert.ok(marked.size > 0, "no snippet markers found");
  for (const [path, uses] of marked) {
    const shown = shownPart(readFileSync(path, "utf8"));
    for (const { file, code } of uses) {
      assert.equal(code, shown, `${file}: the ${path} snippet differs from the file`);
    }
  }
});

for (const path of snippetFiles) {
  const extension = path.slice(path.lastIndexOf("."));
  const [command, args] = runners[extension];
  const name = basename(path, extension);

  test(`${path} runs and passes its check`, (t) => {
    const spec = checks[name];
    assert.ok(spec, `${path}: add a check for "${name}" to run.mjs`);
    if (!installed(command)) {
      if (process.env.CI) assert.fail(`${command} isn't installed`);
      t.skip(`${command} isn't installed`);
      return;
    }
    if (spec.costly && !process.env.BITNOB_RUN_COSTLY) {
      t.skip("costs sandbox funds; set BITNOB_RUN_COSTLY=1 to run it");
      return;
    }
    if (spec.sandbox) {
      assert.ok(process.env.BITNOB_CLIENT_ID && process.env.BITNOB_CLIENT_SECRET, "set sandbox credentials");
    }

    const result = spawnSync(command, [...args, path], { encoding: "utf8", timeout: 180_000 });
    assert.equal(result.status, 0, `${path} exited with ${result.status}: ${(result.stderr ?? "").split("\n").find((l) => /error/i.test(l)) ?? ""}`);
    const lines = result.stdout.trim().split("\n").filter(Boolean).map((line) => JSON.parse(line));
    spec.check(lines, path);
  });
}

// Every snippet file should be in a reference file, except ones still waiting
// for a first run. This only warns.
test("snippet files are used in a reference file", () => {
  const marked = markedSnippets();
  const unused = snippetFiles.filter((path) => !marked.has(path));
  if (unused.length) console.log(`# not in a reference file yet: ${unused.join(", ")}`);
});
