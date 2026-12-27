import assert from "node:assert/strict";
import { test } from "node:test";
import { checkHistory } from "./support/parser.js";

test("Replacing a group member and repairing the closing delimiter matches fresh parsing", () => {
  const root = checkHistory("{x}", [
    { startIndex: 1, remove: "x", insert: "y" },
    { startIndex: 2, remove: "}" },
    { startIndex: 2, insert: "}" },
  ]);
  assert.equal(root.text, "{y}");
  assert.equal(root.hasError, false);
});

test("Changing a command reclassifies the body and restores it after a broken group", () => {
  const root = checkHistory("\\text{a b}", [
    { startIndex: 1, remove: "text", insert: "foo" },
    { startIndex: 5, insert: "{" },
    { startIndex: 10, insert: "}" },
    { startIndex: 1, remove: "foo", insert: "text" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("text")[0]?.text, "a b");
});

test("Seeded edits and inverses restore nested math after each damaged input", () => {
  const initial =
    "\\begin{matrix}\\frac{1}{x_i}&\\sqrt[3]{x}\\\\\\text{a $x$}&\\verb+{y}+\\end{matrix}";
  const fragments = [
    "",
    "\\",
    "% c\n",
    "&",
    "{",
    "}",
    "2",
    "^",
    "\\alpha",
    "\\frac",
    "\\verb|a|",
    "$",
    "_",
    "\\\\",
    "😀",
  ];
  const editCount = 120;
  const maxDeleteCount = 4;
  const seed = 0x5cc1;
  let state = seed;
  function index(size) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state % size;
  }
  const edits = [];
  for (let i = 0; i < editCount; i++) {
    const startIndex = index(initial.length);
    const remove = initial.slice(
      startIndex,
      startIndex + 1 + index(maxDeleteCount),
    );
    const insert = fragments[index(fragments.length)];
    edits.push(
      { startIndex, remove, insert },
      { startIndex, remove: insert, insert: remove },
    );
  }
  const root = checkHistory(initial, edits);
  assert.equal(root.hasError, false);
  assert.equal(root.text, initial);
});
