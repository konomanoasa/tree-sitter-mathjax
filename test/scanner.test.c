#include "../src/scanner.c"
#include <assert.h>

#ifdef TREE_SITTER_REUSE_ALLOCATOR
void *(*ts_current_malloc)(size_t) = malloc;
void (*ts_current_free)(void *) = free;
#endif

typedef struct {
  TSLexer lexer;
  const int32_t *input;
  size_t length, offset, end;
} MockLexer;

static void mock_advance(TSLexer *lexer, bool skip) {
  MockLexer *mock = (MockLexer *)lexer;
  assert(!skip && mock->offset < mock->length);
  ++mock->offset;
  lexer->lookahead =
    mock->offset < mock->length ? mock->input[mock->offset] : 0;
}

static void mock_mark_end(TSLexer *lexer) {
  MockLexer *mock = (MockLexer *)lexer;
  mock->end = mock->offset;
}

static bool mock_eof(const TSLexer *lexer) {
  const MockLexer *mock = (const MockLexer *)lexer;
  return mock->offset == mock->length;
}

static MockLexer source(const int32_t *input, size_t length) {
  return (
    MockLexer
  ){.lexer =
      {.lookahead = length ? input[0] : 0,
        .advance = mock_advance,
        .mark_end = mock_mark_end,
        .eof = mock_eof},
    .input = input,
    .length = length};
}

static void unicode_handles_split_pairs_and_rejects_isolated_surrogates(void) {
  const bool valid[TOKEN_COUNT] = {[SPECIAL_SYMBOL] = true};
  const int32_t pair[] = {0xd83d, 0xde00, 'x'};
  MockLexer mock = source(pair, 3);
  assert(tree_sitter_mathjax_external_scanner_scan(NULL, &mock.lexer, valid));
  assert(mock.lexer.result_symbol == SPECIAL_SYMBOL && mock.offset == 2);
  mock = source(pair, 1);
  assert(!tree_sitter_mathjax_external_scanner_scan(NULL, &mock.lexer, valid));
  mock = source(pair + 1, 2);
  assert(!tree_sitter_mathjax_external_scanner_scan(NULL, &mock.lexer, valid));
}

static void verbatim_restores_only_the_open_delimiter(void) {
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  const int32_t input[] = {'+', '{', 0, '}', '+', 'x'};
  MockLexer mock = source(input, 6);
  const bool open[TOKEN_COUNT] = {[VERB_OPEN] = true};
  const bool body[TOKEN_COUNT] = {[VERBATIM_TEXT] = true, [VERB_CLOSE] = true};
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, open));
  unsigned length =
    tree_sitter_mathjax_external_scanner_serialize(scanner, buffer);
  assert(length > 0 && length <= sizeof(buffer));
  tree_sitter_mathjax_external_scanner_deserialize(scanner, NULL, 0);
  assert(
    !tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body)
  );
  tree_sitter_mathjax_external_scanner_deserialize(scanner, buffer, length);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body));
  assert(mock.lexer.result_symbol == VERBATIM_TEXT && mock.offset == 4);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body));
  assert(mock.lexer.result_symbol == VERB_CLOSE && mock.offset == 5);
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

int main(void) {
  verbatim_restores_only_the_open_delimiter();
  unicode_handles_split_pairs_and_rejects_isolated_surrogates();
}
