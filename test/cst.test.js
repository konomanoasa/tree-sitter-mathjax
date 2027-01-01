import assert from "node:assert/strict";
import { test } from "node:test";
import language from "@konomanoasa/tree-sitter-mathjax";
import nodeTypes from "../src/node-types.json" with { type: "json" };
import { walk } from "./support/cst.js";
import { createParser } from "./support/parser.js";

test("Only command names always require a single control name", () => {
  const leaf = { type: "control_name", named: true };
  assert.deepEqual(
    nodeTypes.find((node) => node.type === leaf.type),
    leaf,
  );
  for (const type of [
    "command_name",
    "builtin",
    "text_builtin",
    "control_sequence",
    "macro_name",
    "identifier",
    "delimiter",
    "row_separator",
  ]) {
    const metadata = nodeTypes.find((node) => node.type === type);
    assert.deepEqual(
      metadata?.fields?.name,
      { multiple: false, required: type === "command_name", types: [leaf] },
      type,
    );
  }
});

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

test("A group that its argument ends has no closing brace", () => {
  const parser = createParser();
  for (const [source, type] of [
    ["\\text{a{b%}\n}", "text_group"],
    ["\\def\\a{x{y%}\n}", "replacement_group"],
  ]) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    assert.deepEqual(
      root
        .descendantsOfType(type)
        .map((node) => node.childForFieldName("closing")?.endIndex),
      [source.length, undefined],
      source,
    );
  }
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
    "\\def\\a\\#1.{#1#x}\\newcolumntype{d}[1]{>{b}}\\let\\f= {",
    "\\Newextarrow{\\a}{5,10}{0x21D4}\\fcolorbox[RGB]{1,2,3}{b}{c}",
    "\\Axiom$a\\fCenter b$\\toggle{a}b\\endtoggle\\label{a{b}c}",
  ];
  for (const source of sources) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    let end = 0;
    for (const leaf of [...walk(root)].filter(
      (node) => node.childCount === 0,
    )) {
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
