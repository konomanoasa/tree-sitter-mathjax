import assert from "node:assert/strict";
import { test } from "node:test";
import language from "@konomanoasa/tree-sitter-mathjax";
import Parser from "tree-sitter";

test("Node.js language parses MathJax and exposes node metadata and highlights", () => {
  const parser = new Parser();
  parser.setLanguage(language);
  assert.equal(parser.getLanguage(), language);
  const source = "{x😀}";
  const root = parser.parse(source).rootNode;
  assert.equal(root.type, "formula");
  assert.equal(root.hasError, false);
  assert.equal(root.text, source);
  assert.ok(
    language.nodeTypeInfo.some((node) => node.type === "formula" && node.named),
  );

  const query = new Parser.Query(language, language.HIGHLIGHTS_QUERY);
  assert.deepEqual(
    query
      .captures(root)
      .filter(({ name }) => name === "variable")
      .map(({ name, node }) => [name, node.text]),
    [["variable", "x"]],
  );
});
