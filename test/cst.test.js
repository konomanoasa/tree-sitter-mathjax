import assert from "node:assert/strict";
import { test } from "node:test";
import language from "@konomanoasa/tree-sitter-mathjax";
import { buildParser, createTreeSitter } from "../scripts/tree-sitter.js";
import nodeTypes from "../src/node-types.json" with { type: "json" };
import { createParser } from "./support/parser.js";

function nodes(root) {
  return [root, ...root.children.flatMap(nodes)];
}

test("Nested group fields refer to the immediate delimiters and preserve their ranges", () => {
  const root = createParser().parse("{x{}}").rootNode;
  const groups = root.descendantsOfType("group");
  assert.deepEqual(
    groups.map((node) => [
      node.childForFieldName("opening")?.startIndex,
      node.childForFieldName("closing")?.endIndex,
    ]),
    [
      [0, 5],
      [2, 4],
    ],
  );
  const metadata = language.nodeTypeInfo.find(
    (node) => node.type === "group" && node.named,
  );
  assert.ok(metadata && "fields" in metadata);
  assert.deepEqual(Object.keys(metadata.fields), ["closing", "opening"]);
});

test("Every element of a cell, a scripted expression and an arrow label is required", () => {
  for (const type of ["cell", "scripted_expression", "arrow_label"]) {
    const metadata = nodeTypes.find((node) => node.type === type);
    assert.equal(metadata?.children?.required, true, type);
  }
});

test("Leaves cover the source except layout between tokens", () => {
  const parser = createParser();
  const sources = [
    "x\\ y\\\n1{,}234.5 \u00a0{a'’}^2_3 .5",
    "\\sqrt[a% b]{c}\\genfrac(]{0pt}{2}{a}{b}\\big{(}",
    "\\begin{CD}A @ >a>b> B\\\\@= % c\n\\end{CD}\\\\*",
    "\\text{a % b}\\text{\\'e $x$\\(y\\)}\\verb |a |",
    '\\char"4F\\char`\\{\\unicode[.5,1]{x41}\\U{41}\\kern-,5em',
    "\\def\\a\\#1.{#1#x}\\newcolumntype{d}[1][a]{>{b}}\\let\\f= {",
    "\\Newextarrow{\\a}{5,10}{0x21D4}\\fcolorbox[RGB]{1,2,3}{b}{c}",
    "\\Axiom$a\\fCenter b$\\toggle{a}b\\endtoggle\\label{a{b}c}",
  ];
  for (const source of sources) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    let end = 0;
    for (const leaf of nodes(root).filter((node) => node.childCount === 0)) {
      assert.match(
        source.slice(end, leaf.startIndex),
        /^[ \n\u00a0]*$/,
        source,
      );
      assert.ok(leaf.endIndex > leaf.startIndex, source);
      end = leaf.endIndex;
    }
    assert.equal(end, source.length, source);
  }
});

test("An incomplete command always leaves a visible error or missing node", () => {
  const parser = createParser();
  for (const source of [
    "x^\\big",
    "x^\\char",
    "\\let'",
    "\\def(x)",
    "x^\\label",
  ]) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, true, source);
    assert.ok(
      nodes(root).some((node) => node.isError || node.isMissing),
      source,
    );
  }
});

test("Extra ECMAScript spaces are symbols between letters and skipped after a caret", () => {
  const parser = createParser();
  const layout = " \t\r\n\u00a0";
  const extra = "\v\f\u1680\u2000\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";
  const root = parser.parse(`x${layout}${extra}y^${extra}${layout}z`).rootNode;
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.descendantsOfType("symbol").map((node) => node.text),
    [...extra],
  );
  const superscript = root.descendantsOfType("superscript")[0];
  assert.equal(superscript.childForFieldName("argument")?.text, "z");
});

test("Next line and zero width space remain symbols after a caret", () => {
  const parser = createParser();
  for (const character of ["\u0085", "\u200b"]) {
    const root = parser.parse(`x^${character}y`).rootNode;
    assert.equal(root.hasError, false);
    const superscript = root.descendantsOfType("superscript")[0];
    assert.equal(superscript.childForFieldName("argument")?.text, character);
  }
});

test("Only the initial BOM is skipped and one symbol spans a split UTF-16 pair", () => {
  const source = "\ufeff\ufeff\u0000😀\ufffdx";
  for (const input of [source, (index) => source.slice(index, index + 1)]) {
    const root = createParser().parse(input).rootNode;
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root.namedChildren.map((n) => [n.type, n.startIndex, n.endIndex]),
      [
        ["symbol", 1, 2],
        ["symbol", 2, 3],
        ["symbol", 3, 5],
        ["symbol", 5, 6],
        ["letter", 6, 7],
      ],
    );
  }
});

test("UTF-8 byte ranges distinguish symbols, NUL and replacement characters from decoding errors", () => {
  using runner = createTreeSitter();
  const library = buildParser(runner);
  function parseCst(input) {
    const result = runner.run(
      [
        "parse",
        "--lib-path",
        library,
        "--lang-name",
        "mathjax",
        "--encoding",
        "utf8",
        "--cst",
      ],
      { input },
    );
    assert.ifError(result.error);
    return result;
  }

  const valid = parseCst(Buffer.from("x😀\0\ufffdx"));
  assert.equal(valid.status, 0, valid.stderr);
  assert.deepEqual(
    Array.from(
      valid.stdout.matchAll(/^0:(\d+)\s+- 0:(\d+)\s+(letter|symbol)\b/gm),
      ([, start, end, type]) => [type, Number(start), Number(end)],
    ),
    [
      ["letter", 0, 1],
      ["symbol", 1, 5],
      ["symbol", 5, 6],
      ["symbol", 6, 9],
      ["letter", 9, 10],
    ],
  );

  for (const bytes of [[0xff], [0xff, 0x78], [0x25, 0x61, 0xff, 0x62]]) {
    const invalid = parseCst(Buffer.from(bytes));
    assert.equal(invalid.status, 1, JSON.stringify(bytes));
    assert.match(invalid.stdout, /ERROR/);
  }
});

test("Isolated UTF-16 surrogates fail alone and within text", () => {
  const parser = createParser();
  for (const unit of ["\ud800", "\udc00"]) {
    for (const source of [unit, `\\text{x${unit}y}`]) {
      assert.ok(parser.parse(source).rootNode.hasError, JSON.stringify(source));
    }
  }
});
