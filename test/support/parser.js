import assert from "node:assert/strict";
import language from "@konomanoasa/tree-sitter-mathjax";
import Parser from "tree-sitter";

export function createParser() {
  const parser = new Parser();
  parser.setLanguage(language);
  return parser;
}

function snapshot(node) {
  return [
    node.type,
    node.isNamed,
    node.isMissing,
    node.startIndex,
    node.endIndex,
    node.startPosition,
    node.endPosition,
    node.children.map((child, i) => [
      node.fieldNameForChild(i),
      snapshot(child),
    ]),
  ];
}

function point(source, index) {
  const prefix = source.slice(0, index);
  return {
    row: prefix.split("\n").length - 1,
    column: index - prefix.lastIndexOf("\n") - 1,
  };
}

export function checkHistory(initial, edits) {
  const parser = createParser();
  let tree = parser.parse(initial);
  let source = initial;
  for (const [step, edit] of edits.entries()) {
    const { startIndex, remove = "", insert = "" } = edit;
    const message = `edit ${step + 1}: ${JSON.stringify(edit)}`;
    assert.ok(startIndex >= 0 && startIndex <= source.length, message);
    assert.equal(
      source.slice(startIndex, startIndex + remove.length),
      remove,
      message,
    );
    const before = source;
    const oldEndIndex = startIndex + remove.length;
    const newEndIndex = startIndex + insert.length;
    source = before.slice(0, startIndex) + insert + before.slice(oldEndIndex);
    tree.edit({
      startIndex,
      oldEndIndex,
      newEndIndex,
      startPosition: point(before, startIndex),
      oldEndPosition: point(before, oldEndIndex),
      newEndPosition: point(source, newEndIndex),
    });
    tree = parser.parse(source, tree);
    const fresh = parser.parse(source).rootNode;
    const actual = fresh.hasError
      ? parser.parse(source).rootNode
      : tree.rootNode;
    assert.deepEqual(snapshot(actual), snapshot(fresh), message);
  }
  return tree.rootNode;
}
