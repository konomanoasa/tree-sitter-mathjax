package tree_sitter_mathjax_test

import (
	"testing"

	grammar "github.com/konomanoasa/tree-sitter-mathjax/bindings/go"
	sitter "github.com/tree-sitter/go-tree-sitter"
)

func TestParsesMathJaxGroup(t *testing.T) {
	source := []byte("{x😀}")
	language := sitter.NewLanguage(grammar.Language())
	parser := sitter.NewParser()
	defer parser.Close()
	if err := parser.SetLanguage(language); err != nil {
		t.Fatal(err)
	}
	tree := parser.Parse(source, nil)
	if tree == nil {
		t.Fatal("parser returned no tree")
	}
	defer tree.Close()
	root := tree.RootNode()
	if root.Kind() != "formula" || root.HasError() || root.Utf8Text(source) != string(source) {
		t.Fatalf("expected a complete formula, got %s", root.ToSexp())
	}
}
