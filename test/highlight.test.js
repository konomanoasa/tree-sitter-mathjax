import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import language from "@konomanoasa/tree-sitter-mathjax";
import Parser from "tree-sitter";
import {
  createTreeSitter,
  grammars,
  packageName,
  root,
} from "../scripts/tree-sitter.js";
import { createParser } from "./support/parser.js";

const highlightTimeoutMs = 60_000;
const firstThemeColor = 17;

function decodeEntities(text) {
  return text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");
}

function renderedCaptures(html, source) {
  const start = html.indexOf("<pre><code>");
  const end = html.indexOf("</code></pre>");
  assert.ok(start >= 0 && end >= start, html);
  const content = html.slice(start + "<pre><code>".length, end);
  const stack = [];
  const captures = [];
  let text = "";
  for (const part of content.matchAll(
    /<span class='([^']*)'>|<[/]span>|([^<]+)/g,
  )) {
    if (part[1] !== undefined) stack.push(part[1].replaceAll(" ", "."));
    else if (part[0] === "</span>") assert.notEqual(stack.pop(), undefined);
    else {
      const decoded = decodeEntities(part[2]);
      text += decoded;
      captures.push(
        ...Array(Buffer.byteLength(decoded)).fill(stack.at(-1) ?? ""),
      );
    }
  }
  assert.equal(stack.length, 0, "unclosed highlight span");
  assert.equal(
    text.replace(/\n$/, ""),
    source.replace(/\n$/, ""),
    "rendered source differs from the input",
  );
  return captures;
}

function createHighlighter({ directory, root, run, captureNames }) {
  const parserDirectory = join(directory, "parsers");
  mkdirSync(parserDirectory);
  symlinkSync(root, join(parserDirectory, "tree-sitter-test"), "junction");
  const configPath = join(directory, "highlight.json");
  const capturePath = join(directory, "captures.txt");
  writeFileSync(
    configPath,
    JSON.stringify({
      "parser-directories": [parserDirectory],
      theme: Object.fromEntries(
        captureNames.map((name, index) => [name, index + firstThemeColor]),
      ),
    }),
  );
  writeFileSync(capturePath, `${captureNames.join("\n")}\n`);

  return (scope, source, valid = true) => {
    const path = join(directory, "highlight.txt");
    writeFileSync(path, source);
    if (valid) {
      const parsed = run(["parse", "--cst", "--scope", scope, path]);
      assert.doesNotMatch(parsed, /^[0-9: \t-]+•/m, parsed);
    }
    const captures = renderedCaptures(
      run([
        "highlight",
        "--check",
        "--captures-path",
        capturePath,
        "--config-path",
        configPath,
        "--html",
        "--layout",
        "fragment",
        "--style",
        "classes",
        "--scope",
        scope,
        path,
      ]),
      source,
    );
    for (const capture of captures) {
      assert.ok(
        capture === "" || captureNames.includes(capture),
        `unexpected final capture: ${capture}`,
      );
    }
    return captures;
  };
}

function assertCaptures(source, actual, ranges) {
  const bytes = Buffer.from(source);
  const expected = Array(bytes.length).fill("");
  let previousEnd = 0;
  for (const [start, end, capture] of ranges) {
    assert.ok(
      Number.isSafeInteger(start) && start >= previousEnd,
      "expected ranges must be ordered and disjoint",
    );
    assert.ok(
      Number.isSafeInteger(end) && end > start && end <= bytes.length,
      "expected range exceeds source bytes",
    );
    expected.fill(capture, start, end);
    previousEnd = end;
  }
  for (const [index, byte] of bytes.entries()) {
    if (byte !== 10)
      assert.equal(
        actual[index],
        expected[index],
        `byte ${index} in ${JSON.stringify(source)}`,
      );
  }
}

const captureNames = [
  "variable",
  "punctuation.bracket",
  "number",
  "operator",
  "function.builtin",
  "function.macro",
  "variable.parameter",
  "type.builtin",
  "string",
  "punctuation.delimiter",
  "punctuation.special",
  "comment",
  "character",
];
let highlight;

let directory;
let runner;
before(() => {
  directory = mkdtempSync(join(tmpdir(), `${packageName}-highlight-`));
  runner = createTreeSitter();
  highlight = createHighlighter({
    directory,
    root,
    run: assertCommand,
    captureNames,
  });
});
after(() => {
  try {
    runner?.close();
  } finally {
    if (directory) rmSync(directory, { recursive: true, force: true });
  }
});

function assertCommand(arguments_) {
  const result = runner.run(arguments_, {
    timeout: highlightTimeoutMs,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.doesNotMatch(result.stderr, /Non-standard highlight captures/);
  return result.stdout;
}

test("Groups highlight letters and braces separately from layout", () => {
  const source = "{ x }";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 1, "punctuation.bracket"],
    [2, 3, "variable"],
    [4, 5, "punctuation.bracket"],
  ]);
});

test("Control names and prefixes are captured separately and an escape is captured once", () => {
  const source = "\\alpha\\%\\?";
  const tree = createParser().parse(source);
  const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
  assert.deepEqual(
    query
      .captures(tree.rootNode)
      .map(({ node, name }) => [
        node.startIndex,
        node.endIndex,
        node.text,
        name,
      ]),
    [
      [0, 1, "\\", "function.builtin"],
      [1, 6, "alpha", "function.builtin"],
      [6, 8, "\\%", "function.builtin"],
      [8, 9, "\\", "function.macro"],
      [9, 10, "?", "function.macro"],
    ],
  );
});

test("Commands, numbers and comments keep their distinct byte ranges", () => {
  const source = "\\alpha \\foo+1{,}200.5% x\n\\%";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 6, "function.builtin"],
    [7, 11, "function.macro"],
    [11, 12, "operator"],
    [12, 21, "number"],
    [21, 24, "comment"],
    [25, 27, "function.builtin"],
  ]);
});

test("A radical with an index and a scripted radicand", () => {
  const source = "\\sqrt[3]{x_i}";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 5, "function.builtin"],
    [5, 6, "punctuation.bracket"],
    [6, 7, "number"],
    [7, 9, "punctuation.bracket"],
    [9, 10, "variable"],
    [10, 11, "operator"],
    [11, 12, "variable"],
    [12, 13, "punctuation.bracket"],
  ]);
});

test("A preceding definition has no effect on later captures", () => {
  const source = "\\foo{a}{b}";
  const prefix = "\\def\\foo#1{#1}";
  const captures = highlight(grammars[0].scope, prefix + source);
  assert.deepEqual(
    captures.slice(prefix.length),
    highlight(grammars[0].scope, source),
  );
  assertCaptures(prefix, captures.slice(0, prefix.length), [
    [0, 4, "function.builtin"],
    [4, 8, "function.macro"],
    [8, 10, "variable.parameter"],
    [10, 11, "punctuation.bracket"],
    [11, 13, "variable.parameter"],
    [13, 14, "punctuation.bracket"],
  ]);
});

test("Verbatim delimiters and embedded math interrupt string highlighting", () => {
  const source = "\\text{a $x$}\\verb+%+";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 5, "function.builtin"],
    [5, 6, "punctuation.bracket"],
    [6, 8, "string"],
    [8, 9, "punctuation.special"],
    [9, 10, "variable"],
    [10, 11, "punctuation.special"],
    [11, 12, "punctuation.bracket"],
    [12, 17, "function.builtin"],
    [17, 18, "punctuation.delimiter"],
    [18, 19, "string"],
    [19, 20, "punctuation.delimiter"],
  ]);
});

test("Matrix names, column separators and line breaks", () => {
  const source = "\\begin{matrix}a&b\\\\c\\end{matrix}";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 6, "function.builtin"],
    [6, 7, "punctuation.bracket"],
    [7, 13, "type.builtin"],
    [13, 14, "punctuation.bracket"],
    [14, 15, "variable"],
    [15, 16, "punctuation.delimiter"],
    [16, 17, "variable"],
    [17, 19, "punctuation.delimiter"],
    [19, 20, "variable"],
    [20, 24, "function.builtin"],
    [24, 25, "punctuation.bracket"],
    [25, 31, "type.builtin"],
    [31, 32, "punctuation.bracket"],
  ]);
});

test("Arrow marks and their labels", () => {
  const source = "\\begin{CD}A@>a>>\\end{CD}";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 6, "function.builtin"],
    [6, 7, "punctuation.bracket"],
    [7, 9, "type.builtin"],
    [9, 10, "punctuation.bracket"],
    [10, 11, "variable"],
    [11, 13, "operator"],
    [13, 14, "variable"],
    [14, 16, "operator"],
    [16, 20, "function.builtin"],
    [20, 21, "punctuation.bracket"],
    [21, 23, "type.builtin"],
    [23, 24, "punctuation.bracket"],
  ]);
});

test("Paddings, code bases, quoted characters and dimensions", () => {
  const source = "\\Newextarrow\\a{5,10}{0x41}\\char`b\\kern-1em";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 12, "function.builtin"],
    [12, 14, "function.macro"],
    [14, 15, "punctuation.bracket"],
    [15, 16, "number"],
    [16, 17, "punctuation.delimiter"],
    [17, 19, "number"],
    [19, 21, "punctuation.bracket"],
    [21, 23, "operator"],
    [23, 25, "number"],
    [25, 26, "punctuation.bracket"],
    [26, 31, "function.builtin"],
    [31, 33, "character"],
    [33, 38, "function.builtin"],
    [38, 39, "operator"],
    [39, 40, "number"],
    [40, 42, "type.builtin"],
  ]);
});

test("Package data and a following unregistered command keep separate captures", () => {
  const source = "\\require{physics}\\qty(x)";
  assertCaptures(source, highlight(grammars[0].scope, source), [
    [0, 8, "function.builtin"],
    [8, 9, "punctuation.bracket"],
    [9, 16, "string"],
    [16, 17, "punctuation.bracket"],
    [17, 21, "function.macro"],
    [21, 22, "operator"],
    [22, 23, "variable"],
    [23, 24, "operator"],
  ]);
});

test("Completed source before a stray brace or missing argument keeps its captures", () => {
  for (const source of ["x }", "x \\frac{a}"]) {
    const captures = highlight(grammars[0].scope, source, false);
    assertCaptures("x ", captures.slice(0, 2), [[0, 1, "variable"]]);
  }
});
