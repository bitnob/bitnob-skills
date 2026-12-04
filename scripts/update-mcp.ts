// Copies a bitnob-mcp release into the bitnob-mcp plugin, after checking it.
//
//   npm run update-mcp -- v0.1.0
//
// Downloads bitnob-mcp.js, SHA256SUMS and THIRD_PARTY_LICENSES.md from the
// release with the GitHub CLI, checks both files against SHA256SUMS, and
// checks bitnob-mcp.js was built by bitnob/bitnob-mcp's release workflow with
// `gh attestation verify`. Only then does it copy them into
// plugins/bitnob-mcp/server/ and set the plugin's version in the marketplace.
// Needs gh, signed in.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const REPO = "bitnob/bitnob-mcp";
const SIGNER = `${REPO}/.github/workflows/release.yml`;
const FILES = ["bitnob-mcp.js", "THIRD_PARTY_LICENSES.md"];
const serverDir = "plugins/bitnob-mcp/server";
const marketplace = ".claude-plugin/marketplace.json";

const tag = process.argv[2];
if (!tag || !/^v\d+\.\d+\.\d+$/.test(tag)) {
  console.error("Usage: npm run update-mcp -- v0.1.0");
  process.exit(2);
}

const gh = (args: string[]) => execFileSync("gh", args, { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" });
const dir = mkdtempSync(join(tmpdir(), "bitnob-mcp-"));
try {
  gh(["release", "download", tag, "--repo", REPO, "--dir", dir, "--pattern", "SHA256SUMS", ...FILES.flatMap((f) => ["--pattern", f])]);

  const sums = new Map(
    readFileSync(join(dir, "SHA256SUMS"), "utf8").trim().split("\n").map((line) => {
      const [hash, name] = line.split(/\s+\*?/);
      return [name, hash] as const;
    }),
  );
  for (const f of FILES) {
    const actual = createHash("sha256").update(readFileSync(join(dir, f))).digest("hex");
    if (sums.get(f) !== actual) throw new Error(`${f} doesn't match SHA256SUMS`);
  }

  // Throws unless the file was built by the release workflow from this tag.
  gh(["attestation", "verify", join(dir, "bitnob-mcp.js"), "--repo", REPO, "--signer-workflow", SIGNER, "--source-ref", `refs/tags/${tag}`]);

  mkdirSync(serverDir, { recursive: true });
  for (const f of FILES) copyFileSync(join(dir, f), join(serverDir, f));
  writeFileSync(join(serverDir, "VERSION"), `${tag}\n`);

  // Change only the plugin's version line, so the rest of the file keeps its
  // formatting, then check the result parses and says the new version.
  const version = tag.slice(1);
  const text = readFileSync(marketplace, "utf8");
  const start = text.indexOf('"name": "bitnob-mcp"');
  if (start === -1) throw new Error(`No bitnob-mcp plugin in ${marketplace}`);
  const end = text.indexOf("}", start);
  const entry = text.slice(start, end).replace(/"version": "[^"]*"/, `"version": "${version}"`);
  const updated = text.slice(0, start) + entry + text.slice(end);
  const plugin = JSON.parse(updated).plugins.find((p: { name: string }) => p.name === "bitnob-mcp");
  if (plugin?.version !== version) throw new Error(`Couldn't set the bitnob-mcp version in ${marketplace}`);
  writeFileSync(marketplace, updated);

  console.log(`Copied ${REPO} ${tag} into ${serverDir}, checksums and attestation verified.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
