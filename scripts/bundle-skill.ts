// Builds a single-file version of the skill: SKILL.md followed by every
// reference file, with links between files turned into in-page anchors.
// Pages that serve the skill as one file, such as bitnob.dev/skill.md, use it.
//
//   npm run bundle                    writes dist/skill.md
//   npm run bundle -- path/to/out.md
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const skillDir = "skills/bitnob";
const out = process.argv[2] ?? "dist/skill.md";
const REPO = "https://github.com/bitnob/bitnob-skills";

const skill = readFileSync(join(skillDir, "SKILL.md"), "utf8");
const frontmatter = /^---\n[\s\S]*?\n---\n/.exec(skill)?.[0] ?? "";
let body = skill.slice(frontmatter.length);

// Reference files in the order SKILL.md's table lists them.
const files = [...new Set([...body.matchAll(/\]\(references\/([\w-]+\.md)\)/g)].map((m) => m[1]))];

// GitHub and Mintlify style heading slugs, so anchors work on both.
const slug = (text: string) =>
  text.toLowerCase().replace(/`/g, "").replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");

const sections = files.map((file) => {
  const text = readFileSync(join(skillDir, "references", file), "utf8");
  const title = /^# (.+)$/m.exec(text)?.[1];
  if (!title) throw new Error(`${file} has no "# " title`);
  return { file, title, text };
});
const anchorFor = new Map(sections.map((s) => [s.file, `#${slug(s.title)}`]));

// references/x.md (from SKILL.md) or x.md (between reference files) -> #anchor.
// A link to a heading in the file, x.md#heading, keeps its own anchor.
const relink = (text: string) =>
  text.replace(/\]\((?:references\/)?([\w-]+\.md)(#[\w-]+)?\)/g, (match, file: string, fragment?: string) => {
    const anchor = anchorFor.get(file);
    return anchor ? `](${fragment ?? anchor})` : match;
  });

// Nest each reference file one level down: its "# Title" becomes "## Title".
// Headings inside code blocks are left alone.
function demote(text: string) {
  let inCode = false;
  return text
    .split("\n")
    .map((line) => {
      if (line.startsWith("```")) inCode = !inCode;
      return !inCode && /^#{1,5} /.test(line) ? `#${line}` : line;
    })
    .join("\n");
}

const stripSnippetMarkers = (text: string) => text.replace(/^<!-- snippet: [^>]+ -->\n/gm, "");

body = relink(body).replace(
  "## Reference files\n\nRead the file for the task before writing code.",
  `## Reference files\n\nEach topic has its own section below.`,
);

const note = `> This is the single-file version of the Bitnob skill. The skill itself, with installation instructions for Claude Code and other tools, is at ${REPO}.\n`;
const bundled = [
  frontmatter.trimEnd(),
  "",
  note,
  body.trim(),
  ...sections.map((s) => `\n${stripSnippetMarkers(demote(relink(s.text))).trim()}`),
  "",
].join("\n");

// Every in-page link must point at a heading that exists.
const headings = new Set([...bundled.matchAll(/^#{1,6} (.+)$/gm)].map((m) => `#${slug(m[1])}`));
const broken = [...bundled.matchAll(/\]\((#[^)]+)\)/g)].map((m) => m[1]).filter((a) => !headings.has(a));
if (broken.length) throw new Error(`Broken in-page links: ${[...new Set(broken)].join(", ")}`);
const leftover = [...bundled.matchAll(/\]\(([\w/-]+\.md)(?:#[^)]*)?\)/g)].map((m) => m[1]);
if (leftover.length) throw new Error(`Links to files that aren't in the bundle: ${leftover.join(", ")}`);

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, bundled);
console.log(`Wrote ${out}: SKILL.md and ${sections.length} reference files, ${bundled.split("\n").length} lines`);
