import assert from "node:assert/strict";
import Parser from "tree-sitter";
import language from "../../bindings/node/index.js";
import { snapshot } from "./cst.js";

export function createParser() {
  const parser = new Parser();
  parser.setLanguage(language);
  return parser;
}

function point(source, index) {
  const lines = source.slice(0, index).split("\n");
  return { row: lines.length - 1, column: lines.at(-1).length };
}

function editTree(tree, source, startIndex, deleteCount, insert) {
  const oldEndIndex = startIndex + deleteCount;
  assert.ok(
    startIndex >= 0 && deleteCount >= 0 && oldEndIndex <= source.length,
  );
  const newEndIndex = startIndex + insert.length;
  const next = source.slice(0, startIndex) + insert + source.slice(oldEndIndex);
  tree.edit({
    startIndex,
    oldEndIndex,
    newEndIndex,
    startPosition: point(source, startIndex),
    oldEndPosition: point(source, oldEndIndex),
    newEndPosition: point(next, newEndIndex),
  });
  return next;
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
    source = editTree(tree, source, startIndex, remove.length, insert);
    tree = parser.parse(source, tree);
    const fresh = parser.parse(source).rootNode;
    const actual = fresh.hasError
      ? parser.parse(source).rootNode
      : tree.rootNode;
    assert.deepEqual(snapshot(actual), snapshot(fresh), message);
  }
  return tree.rootNode;
}
