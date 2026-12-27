#include "../src/tree_sitter/parser.h"
#include <assert.h>

typedef struct {
  TSLexer lexer;
  const int32_t *input;
  size_t length, start, offset, end;
  bool marked;
} MockLexer;

static void mock_advance(TSLexer *lexer, bool skip) {
  MockLexer *mock = (MockLexer *)lexer;
  assert(mock->offset < mock->length);
  ++mock->offset;
  if (skip) mock->start = mock->offset;
  lexer->lookahead =
    mock->offset < mock->length ? mock->input[mock->offset] : 0;
}

static void mock_mark_end(TSLexer *lexer) {
  MockLexer *mock = (MockLexer *)lexer;
  mock->end = mock->offset;
  mock->marked = true;
}

static bool mock_eof(const TSLexer *lexer) {
  const MockLexer *mock = (const MockLexer *)lexer;
  return mock->offset == mock->length;
}

static MockLexer source(const int32_t *input, size_t length, size_t offset) {
  return (
    MockLexer
  ){.lexer =
      {.lookahead = offset < length ? input[offset] : 0,
        .advance = mock_advance,
        .mark_end = mock_mark_end,
        .eof = mock_eof},
    .input = input,
    .length = length,
    .start = offset,
    .offset = offset};
}

#include "../src/scanner.c"

#ifdef TREE_SITTER_REUSE_ALLOCATOR
void *(*ts_current_malloc)(size_t) = malloc;
void (*ts_current_free)(void *) = free;
#endif

static void expect_token(
  const MockLexer *mock,
  enum Token token,
  size_t start,
  size_t end
) {
  assert(mock->lexer.result_symbol == token);
  assert(mock->start == start);
  assert((mock->marked ? mock->end : mock->offset) == end);
}

typedef struct {
  const int32_t *input;
  size_t length;
  enum Token valid;
  bool accepted;
  size_t end, looked;
} TokenCase;

static void check_token(Scanner *scanner, const TokenCase *item) {
  bool valid[TOKEN_COUNT] = {false};
  valid[item->valid] = true;
  MockLexer mock = source(item->input, item->length, 0);
  assert(
    tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid) ==
    item->accepted
  );
  if (item->accepted) expect_token(&mock, item->valid, 0, item->end);
  assert(mock.offset == item->looked);
}

static void unicode_handles_split_pairs_and_rejects_isolated_surrogates(void) {
  static const int32_t pair[] = {0xd83d, 0xde00, 'x'};
  const TokenCase cases[] = {
    {pair, 3, SPECIAL_SYMBOL, true, 2, 2},
    {pair, 1, SPECIAL_SYMBOL, false, 0, 1},
    {pair + 1, 2, SPECIAL_SYMBOL, false, 0, 0},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i)
    check_token(scanner, &cases[i]);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void
text_with_an_isolated_surrogate_is_rejected_before_a_backslash(void) {
  static const int32_t input[] = {'a', 0xd83d, '\\'};
  bool valid[TOKEN_COUNT] = {false};
  valid[TEXT] = valid[CELL_TEXT] = valid[FINAL_BACKSLASH] = true;
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  MockLexer mock = source(input, 3, 0);
  assert(
    !tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
  );
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void separators_depend_on_the_text_that_follows(void) {
  static const int32_t thousands[] = {'{', ',', '}', '2', '3', '4', 'x'};
  static const int32_t dot[] = {'.', '5'};
  static const int32_t arrow[] = {'@', ' ', '>'};
  static const int32_t template[] = {'\\', '#'};
  static const int32_t placement[] = {'[', 't', ']', 't', 't'};
  const TokenCase cases[] = {
    {thousands, 7, THOUSANDS_OPEN, true, 1, 6},
    {thousands, 5, THOUSANDS_OPEN, false, 0, 5},
    {dot, 2, LEADING_DOT, true, 1, 1},
    {dot, 1, LEADING_DOT, false, 0, 1},
    {arrow, 3, ARROW_START, true, 1, 2},
    {arrow, 2, ARROW_START, false, 0, 2},
    {template, 2, TEMPLATE_BACKSLASH, true, 1, 1},
    {template, 1, TEMPLATE_BACKSLASH, false, 0, 1},
    {template, 1, FINAL_BACKSLASH, true, 1, 1},
    {template, 2, FINAL_BACKSLASH, false, 0, 1},
    {placement, 3, PLACEMENT_OPEN, true, 1, 2},
    {placement, 2, PLACEMENT_OPEN, false, 0, 2},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i)
    check_token(scanner, &cases[i]);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void single_token_arguments_end_after_one_character(void) {
  static const int32_t digits[] = {'1', '2'};
  static const int32_t primes[] = {0x2019, '\''};
  const TokenCase cases[] = {
    {digits, 2, DIGIT, true, 1, 1},
    {primes, 2, PRIME, true, 1, 1},
    {primes, 2, DIGIT, false, 0, 0},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i)
    check_token(scanner, &cases[i]);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void lookahead_includes_a_following_non_ascii_character(void) {
  static const int32_t prime[] = {'\'', 0xe9, 'x'};
  static const int32_t arrow[] = {'@', 0xe9, 'x'};
  static const int32_t escape[] = {'\\', 0x3000, 'x'};
  static const int32_t script[] = {'^', 0xe9, 'x'};
  static const int32_t space[] = {0x3000, 0xe9, 'x'};
  const TokenCase cases[] = {
    {prime, 3, LEADING_DOT, false, 0, 2},
    {arrow, 3, ARROW_START, false, 0, 2},
    {escape, 3, CHARACTER, true, 1, 2},
    {script, 3, LEADING_DOT, false, 0, 2},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i)
    check_token(scanner, &cases[i]);
  const bool valid[TOKEN_COUNT] = {
    [SPECIAL_SYMBOL] = true,
    [IGNORED_SPACE] = true,
  };
  MockLexer mock = source(space, 3, 0);
  assert(
    tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
  );
  expect_token(&mock, IGNORED_SPACE, 0, 1);
  assert(mock.offset == 2);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void verbatim_restores_only_the_open_delimiter(void) {
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  const int32_t input[] = {'+', '{', 0, '}', '+', 'x'};
  MockLexer mock = source(input, 6, 0);
  const bool open[TOKEN_COUNT] = {[VERB_OPEN] = true};
  const bool body[TOKEN_COUNT] = {[VERBATIM_TEXT] = true, [VERB_CLOSE] = true};
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, open));
  expect_token(&mock, VERB_OPEN, 0, 1);
  unsigned length =
    tree_sitter_mathjax_external_scanner_serialize(scanner, buffer);
  assert(length > 0 && length <= sizeof(buffer));
  tree_sitter_mathjax_external_scanner_deserialize(scanner, NULL, 0);
  mock = source(input, 6, 1);
  assert(
    !tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body)
  );
  tree_sitter_mathjax_external_scanner_deserialize(scanner, buffer, length);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body));
  expect_token(&mock, VERBATIM_TEXT, 1, 4);
  mock = source(input, 6, 4);
  assert(tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, body));
  expect_token(&mock, VERB_CLOSE, 4, 5);
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

typedef struct {
  enum Token valid, token;
  size_t offset, start, end;
  bool stateful;
} CommentStep;

static void check_comment_steps(
  Scanner *scanner,
  const int32_t *input,
  size_t length,
  const CommentStep *steps,
  size_t count
) {
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  for (size_t i = 0; i < count; ++i) {
    const CommentStep *step = &steps[i];
    bool valid[TOKEN_COUNT] = {[SPECIAL_SYMBOL] = true};
    valid[step->valid] = true;
    MockLexer mock = source(input, length, step->offset);
    assert(
      tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
    );
    expect_token(&mock, step->token, step->start, step->end);
    unsigned state =
      tree_sitter_mathjax_external_scanner_serialize(scanner, buffer);
    assert(state <= sizeof(buffer));
    assert((state > 0) == step->stateful);
    tree_sitter_mathjax_external_scanner_deserialize(scanner, NULL, 0);
    tree_sitter_mathjax_external_scanner_deserialize(scanner, buffer, state);
  }
}

static void check_comments(
  const int32_t *input,
  size_t length,
  const CommentStep *steps,
  size_t count
) {
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  check_comment_steps(scanner, input, length, steps, count);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void comment_braces_are_restored_until_they_balance(void) {
  const int32_t input[] = {'%', '{', '\n', '{', '}', '%', '}', '\n', '}'};
  const CommentStep steps[] = {
    {ARGUMENT_CLOSE, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 2, true},
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 2, 3, 4, true},
    {ARGUMENT_CLOSE, ARGUMENT_CLOSE, 4, 4, 5, true},
    {ARGUMENT_CLOSE, COMMENT_OPEN, 5, 5, 6, true},
    {COMMENT_TEXT, COMMENT_TEXT, 6, 6, 7, false},
    {ARGUMENT_CLOSE, ARGUMENT_CLOSE, 7, 8, 9, false},
  };
  check_comments(input, 9, steps, sizeof(steps) / sizeof(steps[0]));
}

static void unbalanced_comment_braces_reject_the_argument_close(void) {
  const int32_t input[] = {'%', '{', '\n', '}'};
  const CommentStep steps[] = {
    {ARGUMENT_CLOSE, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 2, true},
    {ARGUMENT_CLOSE, UNEXPECTED, 2, 3, 4, false},
  };
  check_comments(input, 4, steps, sizeof(steps) / sizeof(steps[0]));
}

static void only_unbalanced_outer_arguments_need_saved_contexts(void) {
  const int32_t input[] = {'%', '{', '\n', '\\', 'o', 'f'};
  const CommentStep steps[] = {
    {WORD_ARGUMENT_START, WORD_ARGUMENT_START, 0, 0, 0, true},
    {ROOT_SEPARATOR, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 2, true},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i <= MAX_SAVED_ARGUMENTS; ++i)
    check_comment_steps(
      scanner,
      input,
      6,
      steps,
      sizeof(steps) / sizeof(steps[0])
    );
  const TokenCase overflow = {input, 6, WORD_ARGUMENT_START, false, 0, 0};
  const TokenCase blocked = {input + 3, 3, ROOT_SEPARATOR, false, 0, 1};
  check_token(scanner, &overflow);
  check_token(scanner, &blocked);

  tree_sitter_mathjax_external_scanner_deserialize(scanner, NULL, 0);
  const TokenCase end = {input + 3, 3, ROOT_SEPARATOR, true, 3, 3};
  for (size_t i = 0; i <= MAX_SAVED_ARGUMENTS + 1; ++i)
    check_comment_steps(scanner, input, 6, steps, 1);
  for (size_t i = 0; i <= MAX_SAVED_ARGUMENTS + 1; ++i)
    check_token(scanner, &end);
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void text_cell_comments_end_before_a_row_break(void) {
  const int32_t input[] = {'%', '\\', 'a', '\\', 'c', 'r'};
  const CommentStep steps[] = {
    {TEXT, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 3, false},
  };
  check_comments(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
  const CommentStep empty[] = {{TEXT, EMPTY_COMMENT, 0, 0, 1, false}};
  const int32_t separator[] = {'%', '\\', '\\'};
  check_comments(separator, 3, empty, 1);
}

static void escaped_braces_stay_inside_inline_math_comments(void) {
  const int32_t input[] = {'%', '\\', '}', '$'};
  const CommentStep steps[] = {
    {DOLLAR_CLOSE, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 3, false},
  };
  check_comments(input, 4, steps, sizeof(steps) / sizeof(steps[0]));
}

static void a_wide_space_is_ignored_unless_it_follows_a_comment(void) {
  const int32_t input[] = {0x3000, '%', 'a', '\n', 0x3000, 'x'};
  const CommentStep steps[] = {
    {IGNORED_SPACE, IGNORED_SPACE, 0, 0, 1, false},
    {IGNORED_SPACE, COMMENT_OPEN, 1, 1, 2, true},
    {COMMENT_TEXT, COMMENT_TEXT, 2, 2, 3, true},
    {IGNORED_SPACE, SPECIAL_SYMBOL, 3, 4, 5, false},
  };
  check_comments(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
}

static void a_script_sign_before_a_closing_brace_is_unexpected(void) {
  static const int32_t closed[] = {'_', ' ', 0x3000, '}'};
  static const int32_t argument[] = {'^', '{', '}'};
  const struct {
    const int32_t *input;
    size_t length;
    enum Token valid;
    bool unexpected;
    size_t looked;
  } cases[] = {
    {closed, 4, LEADING_DOT, true, 3},
    {closed, 3, LEADING_DOT, false, 3},
    {argument, 3, LEADING_DOT, false, 1},
    {closed, 4, ARGUMENT_CLOSE, false, 0},
  };
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(cases) / sizeof(cases[0]); ++i) {
    bool valid[TOKEN_COUNT] = {false};
    valid[cases[i].valid] = true;
    MockLexer mock = source(cases[i].input, cases[i].length, 0);
    assert(
      tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid) ==
      cases[i].unexpected
    );
    if (cases[i].unexpected) expect_token(&mock, UNEXPECTED, 0, 1);
    assert(mock.offset == cases[i].looked);
  }
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void recovery_leaves_region_ends_to_the_generated_lexer(void) {
  bool valid[TOKEN_COUNT];
  for (size_t i = 0; i < TOKEN_COUNT; ++i) valid[i] = true;
  const int32_t closers[] = {'}', ']', '$', '.', '{', '@'};
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(closers) / sizeof(closers[0]); ++i) {
    MockLexer mock = source(closers, 6, i);
    assert(
      !tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
    );
  }
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

int main(void) {
  unicode_handles_split_pairs_and_rejects_isolated_surrogates();
  text_with_an_isolated_surrogate_is_rejected_before_a_backslash();
  separators_depend_on_the_text_that_follows();
  single_token_arguments_end_after_one_character();
  lookahead_includes_a_following_non_ascii_character();
  verbatim_restores_only_the_open_delimiter();
  comment_braces_are_restored_until_they_balance();
  unbalanced_comment_braces_reject_the_argument_close();
  only_unbalanced_outer_arguments_need_saved_contexts();
  text_cell_comments_end_before_a_row_break();
  escaped_braces_stay_inside_inline_math_comments();
  a_wide_space_is_ignored_unless_it_follows_a_comment();
  a_script_sign_before_a_closing_brace_is_unexpected();
  recovery_leaves_region_ends_to_the_generated_lexer();
}
