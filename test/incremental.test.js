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

test("Completing and breaking a digit group moves digits between nodes", () => {
  const root = checkHistory("1{,}23x", [
    { startIndex: 6, insert: "4" },
    { startIndex: 5, remove: "3" },
    { startIndex: 5, insert: "3" },
  ]);
  assert.deepEqual(
    root.namedChildren.map((node) => [node.type, node.text]),
    [
      ["number", "1{,}234"],
      ["letter", "x"],
    ],
  );
});

test("Balancing the braces of a comment restores the end of its argument", () => {
  const root = checkHistory("\\frac{a%\n}{c}", [
    { startIndex: 8, insert: "{" },
    { startIndex: 10, insert: "%}\n" },
    { startIndex: 8, remove: "{", insert: "}" },
    { startIndex: 8, remove: "}", insert: "{" },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.descendantsOfType("comment_text").map((node) => node.text),
    ["{", "}"],
  );
});

test("Changing a control word moves the root separator into and out of a comment", () => {
  const root = checkHistory("a% \\of x\\of y", [
    { startIndex: 0, insert: "\\root " },
    { startIndex: 12, insert: "ten" },
    { startIndex: 12, remove: "ten" },
    { startIndex: 0, remove: "\\root " },
    { startIndex: 0, insert: "\\root " },
    { startIndex: 9, insert: "\\" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.firstNamedChild?.childForFieldName("radicand")?.text, "y");
  assert.equal(root.descendantsOfType("comment_text")[0].text, " \\\\of x");
});

test("A brace in a comment changes the next line's first over from a separator to an infix", () => {
  const root = checkHistory("\\buildrel a%\nb\\over c%} \\over d", [
    { startIndex: 12, insert: "{" },
    { startIndex: 12, remove: "{" },
    { startIndex: 12, insert: "{" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("infix")[0].text, "\\over");
  assert.equal(root.firstNamedChild?.childForFieldName("base")?.text, "d");
});

test("Editing a verbatim brace changes which root separator ends the comment", () => {
  const root = checkHistory("\\root \\verb!{!a% \\of x%} \\of b", [
    { startIndex: 12, insert: "\\" },
    { startIndex: 12, remove: "\\" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(
    root.firstNamedChild?.childForFieldName("separator")?.startIndex,
    25,
  );
  assert.equal(root.descendantsOfType("comment_text")[0].text, " \\of x%} ");
});

test("Removing and restoring a row break moves the end of a comment in a text cell", () => {
  const root = checkHistory("\\cases{a&b%c\\cr d}", [
    { startIndex: 12, remove: "\\cr" },
    { startIndex: 12, insert: "\\\\" },
    { startIndex: 12, remove: "\\\\" },
    { startIndex: 12, insert: "\\cr" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("row").length, 2);
  assert.deepEqual(
    root.descendantsOfType("comment_text").map((node) => node.text),
    ["c"],
  );
});

test("Removing a comment turns the wide space after a prime from a symbol into layout", () => {
  const root = checkHistory("x'%c\n\u3000^2", [
    { startIndex: 2, remove: "%c\n" },
    { startIndex: 2, insert: "%c\n" },
    { startIndex: 2, remove: "%c\n" },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.namedChildren.map((node) => [node.type, node.text]),
    [["scripted_expression", "x'\u3000^2"]],
  );
});

test("Changing a placement letter switches between an option and symbols", () => {
  const root = checkHistory("\\begin{aligned}[t]x\\end{aligned}", [
    { startIndex: 16, remove: "t", insert: "x" },
    { startIndex: 16, remove: "x", insert: "b" },
    { startIndex: 17, insert: "b" },
    { startIndex: 17, remove: "b" },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.descendantsOfType("value_option").map((node) => node.text),
    ["[b]"],
  );
  assert.deepEqual(
    root.descendantsOfType("cell").map((node) => node.text),
    ["x"],
  );
});

test("Changing the mark after an at sign switches between an arrow and symbols", () => {
  const root = checkHistory("\\begin{CD}A@=B\\end{CD}", [
    { startIndex: 12, remove: "=", insert: "x" },
    { startIndex: 12, remove: "x", insert: " |" },
    { startIndex: 12, remove: " |", insert: ">a>>" },
    { startIndex: 14, remove: ">" },
    { startIndex: 14, insert: ">" },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.descendantsOfType("arrow").map((node) => node.text),
    ["@>a>>"],
  );
});

test("Seeded edits and inverses restore nested math after each damaged input", () => {
  const initial =
    "\\begin{matrix}\\frac{1}{x_i}&\\sqrt[3]{x}\\\\\\text{a $x$}&\\verb+{y}+\\end{matrix}1{,}234x''\\frac{a%{\n%}\n}b";
  const fragments = [
    "",
    "\\",
    "% c\n",
    "&",
    "{",
    "}",
    "]",
    "'",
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
