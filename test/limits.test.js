import assert from "node:assert/strict";
import { test } from "node:test";
import { createParser } from "./support/parser.js";

function parseValid(source) {
  const root = createParser().parse(source).rootNode;
  assert.equal(root.hasError, false);
  assert.equal(root.endIndex, source.length);
  return root;
}

test("Deeply nested fraction arguments keep every numerator and denominator", () => {
  const depth = 2_048;
  const opening = "\\frac{".repeat(depth);
  const closing = "}{1}".repeat(depth);
  let node = parseValid(`${opening}x${closing}`).firstNamedChild;
  for (let level = 1; level <= depth; level++) {
    const message = `fraction ${level}`;
    assert.equal(node?.type, "fraction", message);
    assert.equal(node.childForFieldName("denominator")?.text, "{1}", message);
    const numerator = node.childForFieldName("numerator");
    assert.equal(numerator?.namedChildCount, 1, message);
    node = numerator.firstNamedChild;
  }
  assert.equal(node?.text, "x");
});

const guaranteedRangeCount = 1_000;
const alternatingRangeCapacity = 1_004;

function alternatingRanges(count) {
  const pairs = Math.floor(count / 2);
  const middle = count % 2 ? "\\text{x}" : "x";
  return "\\text{$".repeat(pairs) + middle + "$}".repeat(pairs);
}

for (const count of [
  guaranteedRangeCount - 1,
  guaranteedRangeCount,
  guaranteedRangeCount + 1,
  alternatingRangeCapacity,
]) {
  test(`All ${count} alternating text and math ranges close in reverse order`, () => {
    const source = alternatingRanges(count);
    const root = parseValid(source);
    const ranges = root.descendantsOfType(["text_group", "inline_math"]);
    assert.equal(ranges.length, count);
    for (const [index, range] of ranges.entries()) {
      const message = `range ${index + 1}`;
      const expected = index % 2 ? "inline_math" : "text_group";
      assert.equal(range.type, expected, message);
      assert.equal(range.endIndex, source.length - index, message);
    }
  });
}

test("Exhausting range storage recovers to the end with repeatable boundaries", () => {
  const source = alternatingRanges(alternatingRangeCapacity + 1);
  const parser = createParser();
  function recoveredRanges() {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, true);
    assert.equal(root.endIndex, source.length);
    return root
      .descendantsOfType(["text_group", "inline_math", "ERROR"])
      .map((node) => [node.type, node.startIndex, node.endIndex]);
  }
  const first = recoveredRanges();
  assert.deepEqual(recoveredRanges(), first);
});

test("A long control word starting with a known command keeps its entire name", () => {
  const name = `mhchemlongLeftrightharpoons${"x".repeat(65_536)}`;
  const root = parseValid(`\\${name}1`);
  const word = root.firstNamedChild;
  assert.equal(word?.type, "control_sequence");
  const body = word.childForFieldName("name");
  assert.equal(body?.type, "control_name");
  assert.equal(body.startIndex, 1);
  assert.equal(body.endIndex, 1 + name.length);
  assert.equal(root.lastNamedChild?.text, "1");
});

test("A long verbatim body stays one leaf and ends before its delimiter", () => {
  const bodyCodeUnits = 65_536;
  const opening = "\\verb|";
  const root = parseValid(`${opening}${"x".repeat(bodyCodeUnits)}|y`);
  assert.deepEqual(
    root
      .descendantsOfType("verbatim_text")
      .map((node) => [node.startIndex, node.endIndex, node.childCount]),
    [[opening.length, opening.length + bodyCodeUnits, 0]],
  );
  assert.equal(root.lastNamedChild?.text, "y");
});

test("A large macro replacement keeps every parameter reference inside the definition", () => {
  const referenceCount = 16_384;
  const replacement = "#1".repeat(referenceCount);
  const root = parseValid(String.raw`\def\f#1{${replacement}}\f{x}`);
  const body = root.firstNamedChild?.childForFieldName("replacement");
  assert.ok(body);
  assert.equal(body.namedChildCount, referenceCount);
  assert.equal(
    body.descendantsOfType("parameter_reference").length,
    referenceCount,
  );
  assert.equal(root.namedChild(1)?.text, "\\f");
});
