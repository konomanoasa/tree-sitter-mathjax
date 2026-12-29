import assert from "node:assert/strict";
import { test } from "node:test";
import { buildParser, createTreeSitter } from "../scripts/tree-sitter.js";
import { createParser } from "./support/parser.js";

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

test("a group keeps both atoms when the input callback splits a surrogate pair", () => {
  const source = "{x😀}";
  const root = createParser().parse((index) =>
    index === 0 ? source.slice(0, 3) : source.slice(index),
  ).rootNode;
  assert.equal(root.hasError, false);
  const [group] = root.descendantsOfType("group");
  assert.deepEqual([group.startIndex, group.endIndex], [0, 5]);
  assert.deepEqual(
    group
      .descendantsOfType(["letter", "symbol"])
      .map((node) => [node.type, node.startIndex, node.endIndex]),
    [
      ["letter", 1, 2],
      ["symbol", 2, 4],
    ],
  );
});

test("UTF-8 byte ranges distinguish symbols, NUL and replacement characters from decoding errors", () => {
  using runner = createTreeSitter();
  const library = buildParser(runner);
  function parseUtf8(input) {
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

  const grouped = parseUtf8(Buffer.from("{x😀}"));
  assert.equal(grouped.status, 0, grouped.stderr);
  assert.match(grouped.stdout, /^0:0 +- +0:7 +group\b/m);
  assert.match(grouped.stdout, /^0:1 +- +0:2 +letter\b/m);
  assert.match(grouped.stdout, /^0:2 +- +0:6 +symbol\b/m);

  const valid = parseUtf8(Buffer.from("x😀\0\ufffdx"));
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
    const invalid = parseUtf8(Buffer.from(bytes));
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
