import assert from "node:assert/strict";
import { test } from "node:test";
import { checkHistory } from "./support/parser.js";

test("Editing the fraction name changes argument ownership and a missing argument can be restored", () => {
  const root = checkHistory("\\frac{a}{b}", [
    { startIndex: 5, insert: "x" },
    { startIndex: 5, remove: "x" },
    { startIndex: 8, remove: "{b}" },
    { startIndex: 8, insert: "2" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(
    root.firstNamedChild?.childForFieldName("denominator")?.text,
    "2",
  );
});

test("Inserting a definition preserves the relative ranges of the next control sequence and groups", () => {
  const prefix = "\\def\\foo{\\frac}";
  const source = "\\foo{a}{b}";
  const root = checkHistory(source, [{ startIndex: 0, insert: prefix }]);
  assert.deepEqual(
    root.namedChildren
      .slice(1)
      .map((n) => [
        n.type,
        n.startIndex - prefix.length,
        n.endIndex - prefix.length,
      ]),
    [
      ["control_sequence", 0, 4],
      ["group", 4, 7],
      ["group", 7, 10],
    ],
  );
  assert.equal(
    checkHistory(prefix + source, [
      { startIndex: 0, remove: prefix },
    ]).toString(),
    "(formula (control_sequence) (group (letter)) (group (letter)))",
  );
});

test("Verbatim delimiter replacement and deletion restore ordinary math", () => {
  const root = checkHistory("\\verb+{x}+y", [
    { startIndex: 5, remove: "+", insert: "|" },
    { startIndex: 9, remove: "+", insert: "|" },
    { startIndex: 9, remove: "|" },
    { startIndex: 9, insert: "|" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("verbatim_text")[0]?.text, "{x}");
  assert.equal(root.lastNamedChild?.text, "y");
});

test("Replacing a nested column separator with a row break leaves the outer alignment intact", () => {
  const root = checkHistory("\\begin{aligned}x&\\matrix{a&b}\\end{aligned}", [
    { startIndex: 26, remove: "&", insert: "\\\\" },
    { startIndex: 26, remove: "\\\\" },
    { startIndex: 26, insert: "&" },
    { startIndex: 16, remove: "&" },
    { startIndex: 16, insert: "&" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("row").length, 2);
  assert.equal(root.descendantsOfType("cell").length, 4);
});

test("Neither requiring physics nor using an autoloaded extension changes later command syntax", () => {
  const prefix = "\\require{physics}\\ce{H2O}";
  const source = "\\qty(x)\\pu{2 kg}";
  const root = checkHistory(source, [
    { startIndex: 0, insert: prefix },
    { startIndex: 0, remove: prefix },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.namedChildren.map((n) => n.type),
    ["control_sequence", "symbol", "letter", "symbol", "chemical_expression"],
  );
});
