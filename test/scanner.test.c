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

static void a_brace_without_three_digits_opens_a_group(void) {
  static const int32_t input[] = {'{', ',', '}', '2', '3'};
  const bool valid[TOKEN_COUNT] = {[THOUSANDS_OPEN] = true};
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  MockLexer mock = source(input, 5, 0);
  assert(
    tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
  );
  expect_token(&mock, GROUP_OPEN, 0, 1);
  assert(mock.offset == 5);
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
  static const int32_t space[] = {0x3000, 0xe9, 'x'};
  const TokenCase cases[] = {
    {prime, 3, LEADING_DOT, false, 0, 2},
    {arrow, 3, ARROW_START, false, 0, 2},
    {escape, 3, CHARACTER, true, 1, 2},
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
  tree_sitter_mathjax_external_scanner_deserialize(scanner, buffer, length);
  mock = source(input, 6, 1);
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
} Step;

static void check_steps(
  Scanner *scanner,
  const int32_t *input,
  size_t length,
  const Step *steps,
  size_t count
) {
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  for (size_t i = 0; i < count; ++i) {
    const Step *step = &steps[i];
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

static void check_source(
  const int32_t *input,
  size_t length,
  const Step *steps,
  size_t count
) {
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  check_steps(scanner, input, length, steps, count);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void control_prefixes_leave_the_whole_name_for_the_next_token(void) {
  const int32_t word[] = {'\\', 'l', 'i', 'm', 'i', 't', 's', 'a'};
  const Step modifier[] = {
    {LIMIT_START, LIMIT_START, 0, 0, 1, false},
    {WORD_LIMITS, WORD_LIMITS, 1, 1, 7, false},
  };
  check_source(word, 7, modifier, 2);
  const Step unknown[] = {
    {COMMAND_START, COMMAND_START, 0, 0, 1, false},
    {WORD, WORD, 1, 1, 8, false},
  };
  check_source(word, 8, unknown, 2);
  const int32_t symbol[] = {'\\', '%', 'x'};
  const Step raw[] = {
    {RAW_SYMBOL, RAW_SYMBOL, 0, 0, 1, false},
    {SYMBOL_NAME, SYMBOL_NAME, 1, 1, 2, false},
  };
  check_source(symbol, 3, raw, 2);
}

static void a_restored_verbatim_close_leaves_the_root_separator_intact(void) {
  const int32_t input[] = {'\\', 'a', '\\', '\\', '\\', 'o', 'f', ' '};
  const Step steps[] = {
    {ROOT_START, ROOT_START, 0, 0, 0, true},
    {VERB_OPEN, VERB_OPEN, 0, 0, 1, true},
    {VERB_CLOSE, VERBATIM_TEXT, 1, 1, 2, true},
    {VERB_CLOSE, VERB_CLOSE, 2, 2, 3, true},
    {FINAL_BACKSLASH, FINAL_BACKSLASH, 3, 3, 4, true},
    {RANGE_CLOSE, RANGE_CLOSE, 4, 4, 5, false},
  };
  check_source(input, 8, steps, sizeof(steps) / sizeof(steps[0]));
}

static void comment_braces_are_restored_until_they_balance(void) {
  const int32_t input[] = {'{', '%', '{', '\n', '{', '}', '%', '}', '\n', '}'};
  const Step steps[] = {
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true},
    {GROUP_CLOSE, COMMENT_OPEN, 1, 1, 2, true},
    {COMMENT_TEXT, COMMENT_TEXT, 2, 2, 3, true},
    {GROUP_OPEN, GROUP_OPEN, 3, 4, 5, true},
    {GROUP_CLOSE, GROUP_CLOSE, 5, 5, 6, true},
    {GROUP_CLOSE, COMMENT_OPEN, 6, 6, 7, true},
    {COMMENT_TEXT, COMMENT_TEXT, 7, 7, 8, true},
    {GROUP_CLOSE, GROUP_CLOSE, 8, 9, 10, false},
  };
  check_source(input, 10, steps, sizeof(steps) / sizeof(steps[0]));
}

static void an_open_comment_brace_takes_the_closing_brace(void) {
  const int32_t input[] = {'{', '%', '{', '\n', '}', '}'};
  const Step steps[] = {
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true},
    {GROUP_CLOSE, COMMENT_OPEN, 1, 1, 2, true},
    {COMMENT_TEXT, COMMENT_TEXT, 2, 2, 3, true},
    {GROUP_CLOSE, UNEXPECTED, 3, 4, 5, true},
    {GROUP_CLOSE, GROUP_CLOSE, 5, 5, 6, false},
  };
  check_source(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
}

static void an_argument_ends_the_groups_that_it_leaves_open(void) {
  const int32_t input[] = {'{', '{', '%', '}', '\n', '}'};
  const Step steps[] = {
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true},
    {GROUP_OPEN, GROUP_OPEN, 1, 1, 2, true},
    {GROUP_CLOSE, COMMENT_OPEN, 2, 2, 3, true},
    {COMMENT_TEXT, COMMENT_TEXT, 3, 3, 4, true},
    {IMPLICIT_CLOSE, IMPLICIT_CLOSE, 5, 5, 5, true},
    {GROUP_CLOSE, GROUP_CLOSE, 5, 5, 6, false},
  };
  check_source(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
}

static void equal_ranges_share_their_saved_state(void) {
  const int32_t input[] = {'{', '}'};
  const Step argument = {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true};
  const Step group = {GROUP_OPEN, GROUP_OPEN, 0, 0, 1, true};
  const Step inner = {GROUP_CLOSE, GROUP_CLOSE, 1, 1, 2, true};
  const Step outer = {GROUP_CLOSE, GROUP_CLOSE, 1, 1, 2, false};
  const int count = 100000;
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (int i = 0; i < count; ++i) check_steps(scanner, input, 2, &argument, 1);
  for (int i = 0; i < count; ++i) check_steps(scanner, input, 2, &group, 1);
  for (int i = 1; i < 2 * count; ++i) check_steps(scanner, input, 2, &inner, 1);
  check_steps(scanner, input, 2, &outer, 1);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void a_range_that_cannot_be_saved_is_unexpected(void) {
  const int32_t input[] = {'{', '$', '$', '}'};
  const Step open[] = {
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true},
    {DOLLAR_OPEN, DOLLAR_OPEN, 1, 1, 2, true},
  };
  const Step close[] = {
    {RANGE_CLOSE, RANGE_CLOSE, 2, 2, 3, true},
    {GROUP_CLOSE, GROUP_CLOSE, 3, 3, 4, true},
  };
  const Step overflow = {ARGUMENT_OPEN, UNEXPECTED, 0, 0, 1, true};
  const Step last = {GROUP_CLOSE, GROUP_CLOSE, 3, 3, 4, false};
  const int count = 502;
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (int i = 0; i < count; ++i) check_steps(scanner, input, 4, open, 2);
  check_steps(scanner, input, 4, &overflow, 1);
  for (int i = 1; i < count; ++i) check_steps(scanner, input, 4, close, 2);
  check_steps(scanner, input, 4, close, 1);
  check_steps(scanner, input, 4, &last, 1);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void text_cell_comments_end_before_a_row_break(void) {
  const int32_t input[] = {'%', '\\', 'a', '\\', 'c', 'r'};
  const Step steps[] = {
    {CELL_START, CELL_START, 0, 0, 0, true},
    {TEXT, COMMENT_OPEN, 0, 0, 1, true},
    {COMMENT_TEXT, COMMENT_TEXT, 1, 1, 3, true},
    {RANGE_CLOSE, RANGE_CLOSE, 3, 3, 3, false},
  };
  check_source(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
  const int32_t separator[] = {'%', '\\', '\\'};
  const Step empty[] = {
    {CELL_START, CELL_START, 0, 0, 0, true},
    {TEXT, EMPTY_COMMENT, 0, 0, 1, true},
  };
  check_source(separator, 3, empty, 2);
}

static void escaped_braces_stay_inside_inline_math_comments(void) {
  const int32_t input[] = {'$', '%', '\\', '}', '$'};
  const Step steps[] = {
    {DOLLAR_OPEN, DOLLAR_OPEN, 0, 0, 1, true},
    {RANGE_CLOSE, COMMENT_OPEN, 1, 1, 2, true},
    {COMMENT_TEXT, COMMENT_TEXT, 2, 2, 4, true},
    {RANGE_CLOSE, RANGE_CLOSE, 4, 4, 5, false},
  };
  check_source(input, 5, steps, sizeof(steps) / sizeof(steps[0]));
}

static void a_wide_space_is_ignored_unless_it_follows_a_comment(void) {
  const int32_t input[] = {0x3000, '%', 'a', '\n', 0x3000, 'x'};
  const Step steps[] = {
    {IGNORED_SPACE, IGNORED_SPACE, 0, 0, 1, false},
    {IGNORED_SPACE, COMMENT_OPEN, 1, 1, 2, false},
    {COMMENT_TEXT, COMMENT_TEXT, 2, 2, 3, true},
    {IGNORED_SPACE, SPECIAL_SYMBOL, 3, 4, 5, false},
  };
  check_source(input, 6, steps, sizeof(steps) / sizeof(steps[0]));
}

static void recovery_does_not_take_a_space_as_a_symbol(void) {
  bool valid[TOKEN_COUNT];
  for (size_t i = 0; i < TOKEN_COUNT; ++i) valid[i] = true;
  const int32_t input[] = {0x3000, 0xfeff, 0xe9};
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  MockLexer space = source(input, 1, 0);
  assert(
    !tree_sitter_mathjax_external_scanner_scan(scanner, &space.lexer, valid)
  );
  MockLexer symbol = source(input, 3, 0);
  assert(
    tree_sitter_mathjax_external_scanner_scan(scanner, &symbol.lexer, valid)
  );
  expect_token(&symbol, SPECIAL_SYMBOL, 2, 3);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

static void recovery_leaves_only_unmatched_ends_to_the_generated_lexer(void) {
  bool valid[TOKEN_COUNT];
  for (size_t i = 0; i < TOKEN_COUNT; ++i) valid[i] = true;
  const int32_t unmatched[] = {'}', ']', '$', '.', '{', '@'};
  Scanner *scanner = tree_sitter_mathjax_external_scanner_create();
  for (size_t i = 0; i < sizeof(unmatched) / sizeof(unmatched[0]); ++i) {
    MockLexer mock = source(unmatched, 6, i);
    assert(
      !tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
    );
  }
  const int32_t input[] = {'{', '$', '}'};
  const Step open[] = {
    {ARGUMENT_OPEN, ARGUMENT_OPEN, 0, 0, 1, true},
    {DOLLAR_OPEN, DOLLAR_OPEN, 1, 1, 2, true},
  };
  check_steps(scanner, input, 3, open, 2);
  MockLexer mock = source(input, 3, 2);
  assert(
    tree_sitter_mathjax_external_scanner_scan(scanner, &mock.lexer, valid)
  );
  expect_token(&mock, GROUP_CLOSE, 2, 3);
  char buffer[TREE_SITTER_SERIALIZATION_BUFFER_SIZE];
  assert(tree_sitter_mathjax_external_scanner_serialize(scanner, buffer) == 0);
  tree_sitter_mathjax_external_scanner_destroy(scanner);
}

int main(void) {
  unicode_handles_split_pairs_and_rejects_isolated_surrogates();
  text_with_an_isolated_surrogate_is_rejected_before_a_backslash();
  separators_depend_on_the_text_that_follows();
  a_brace_without_three_digits_opens_a_group();
  single_token_arguments_end_after_one_character();
  lookahead_includes_a_following_non_ascii_character();
  verbatim_restores_only_the_open_delimiter();
  control_prefixes_leave_the_whole_name_for_the_next_token();
  a_restored_verbatim_close_leaves_the_root_separator_intact();
  comment_braces_are_restored_until_they_balance();
  an_open_comment_brace_takes_the_closing_brace();
  an_argument_ends_the_groups_that_it_leaves_open();
  equal_ranges_share_their_saved_state();
  a_range_that_cannot_be_saved_is_unexpected();
  text_cell_comments_end_before_a_row_break();
  escaped_braces_stay_inside_inline_math_comments();
  a_wide_space_is_ignored_unless_it_follows_a_comment();
  recovery_does_not_take_a_space_as_a_symbol();
  recovery_leaves_only_unmatched_ends_to_the_generated_lexer();
}
