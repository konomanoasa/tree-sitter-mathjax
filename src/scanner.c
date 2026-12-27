#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"
#include "tokens.h"
#include <string.h>

enum { NO_DELIMITER = -1, SYMBOL_SPACE = -2, ROOT_END = -3, RELATION_END = -4 };

typedef struct {
  uint32_t depth;
  uint32_t opens;
  uint32_t closes;
} WordArgument;

typedef struct {
  int32_t delimiter;
  uint32_t comment_braces;
  uint32_t nested_arguments;
  uint32_t saved_count;
  WordArgument word;
  WordArgument saved[];
} Scanner;

enum {
  SAVED_BYTES = TREE_SITTER_SERIALIZATION_BUFFER_SIZE - sizeof(Scanner),
  MAX_SAVED_ARGUMENTS = SAVED_BYTES / sizeof(WordArgument)
};

static const Scanner initial_scanner = {.delimiter = NO_DELIMITER};

static unsigned state_size(const Scanner *scanner) {
  return sizeof(Scanner) + scanner->saved_count * sizeof(WordArgument);
}

void *tree_sitter_mathjax_external_scanner_create(void) {
  Scanner *scanner = ts_malloc(TREE_SITTER_SERIALIZATION_BUFFER_SIZE);
  if (!scanner) abort();
  *scanner = initial_scanner;
  return scanner;
}

void tree_sitter_mathjax_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned
tree_sitter_mathjax_external_scanner_serialize(void *payload, char *buffer) {
  Scanner *scanner = payload;
  if (
    scanner->delimiter == NO_DELIMITER &&
    !scanner->comment_braces &&
    !scanner->word.depth
  )
    return 0;
  unsigned length = state_size(scanner);
  memcpy(buffer, scanner, length);
  return length;
}

void tree_sitter_mathjax_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  Scanner *scanner = payload;
  if (
    length >= sizeof(Scanner) && length <= TREE_SITTER_SERIALIZATION_BUFFER_SIZE
  ) {
    memcpy(scanner, buffer, length);
    if (
      scanner->saved_count <= MAX_SAVED_ARGUMENTS &&
      length == state_size(scanner)
    )
      return;
  }
  *scanner = initial_scanner;
}

static bool balanced(const Scanner *scanner) {
  return !scanner->word.opens && !scanner->word.closes;
}

static bool start_word_argument(Scanner *scanner, TSLexer *lexer) {
  // Balanced parents share a depth counter, even for mixed roots and relations.
  if (!balanced(scanner)) {
    if (scanner->saved_count == MAX_SAVED_ARGUMENTS) return false;
    scanner->saved[scanner->saved_count++] = scanner->word;
    scanner->word = (WordArgument){0};
  }
  ++scanner->word.depth;
  lexer->mark_end(lexer);
  lexer->result_symbol = WORD_ARGUMENT_START;
  return true;
}

static void count_literal_brace(Scanner *scanner, int32_t c) {
  if (!scanner->word.depth) return;
  if (c == '{') ++scanner->word.opens;
  if (c == '}') {
    if (scanner->word.opens) --scanner->word.opens;
    else ++scanner->word.closes;
  }
}

// A group can absorb one unmatched } followed by { from its contents.
// Groups starting after that } must not discharge it.
static void open_group(Scanner *scanner) {
  if (scanner->word.closes) {
    ++scanner->word.opens;
    ++scanner->word.closes;
  }
}

static void close_group(Scanner *scanner) {
  if (scanner->word.opens && scanner->word.closes) {
    --scanner->word.opens;
    --scanner->word.closes;
  }
}

static bool consume_character(TSLexer *lexer) {
  int32_t c = lexer->lookahead;
  if (lexer->eof(lexer) || c < 0 || (c >= 0xdc00 && c <= 0xdfff)) return false;
  lexer->advance(lexer, false);
  if (c >= 0xd800 && c <= 0xdbff) {
    if (lexer->lookahead < 0xdc00 || lexer->lookahead > 0xdfff) return false;
    lexer->advance(lexer, false);
  }
  return true;
}

static bool is_digit(int32_t c) {
  return '0' <= c && c <= '9';
}

static bool is_prime(int32_t c) {
  return c == '\'' || c == 0x2019;
}

static bool is_layout(int32_t c) {
  return c == ' ' || c == '\t' || c == '\r' || c == '\n' || c == 0xa0;
}

static bool is_other_space(int32_t c) {
  return c == 0x0b ||
    c == 0x0c ||
    c == 0x1680 ||
    (0x2000 <= c && c <= 0x200a) ||
    c == 0x2028 ||
    c == 0x2029 ||
    c == 0x202f ||
    c == 0x205f ||
    c == 0x3000 ||
    c == 0xfeff;
}

static bool is_space(int32_t c) {
  return is_layout(c) || is_other_space(c);
}

static bool is_one_of(int32_t c, const char *set) {
  return 0 < c && c < 128 && strchr(set, (char)c);
}

static bool is_letter(int32_t c) {
  return ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z');
}

// An edit inside a multi-byte character invalidates a token that ends before it.
static void look_past(TSLexer *lexer) {
  if (lexer->lookahead > 127) lexer->advance(lexer, false);
}

static int32_t next_nonspace(TSLexer *lexer) {
  while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
  int32_t c = lexer->lookahead;
  look_past(lexer);
  return c;
}

static bool accept(TSLexer *lexer, enum Token token) {
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  lexer->result_symbol = token;
  return true;
}

static bool scan_special(TSLexer *lexer, enum Token token) {
  if (
    (lexer->lookahead >= 32 && lexer->lookahead < 127) ||
    !consume_character(lexer)
  )
    return false;
  lexer->result_symbol = token;
  return true;
}

static bool scan_until(TSLexer *lexer, enum Token token, const char *stops) {
  bool any = false;
  while (!lexer->eof(lexer)) {
    if (is_one_of(lexer->lookahead, stops)) break;
    if (!consume_character(lexer)) return false;
    any = true;
  }
  lexer->result_symbol = token;
  return any;
}

static bool scan_name(TSLexer *lexer, bool target) {
  bool accepted = false;
  uint32_t depth = 0;
  while (lexer->lookahead != '}' || depth) {
    int32_t c = lexer->lookahead;
    if (c == '\\') {
      if (!target) return false;
      lexer->advance(lexer, false);
    } else if (c == '{') {
      ++depth;
    } else if (c == '}') {
      --depth;
    }
    if (
      target ||
      depth ||
      c == '}' ||
      ((c < ' ' || c > '~') && c != '\t' && c != '\r' && c != '\n')
    )
      accepted = true;
    if (!consume_character(lexer)) return false;
  }
  lexer->result_symbol = target ? TARGET_NAME : SPECIAL_NAME;
  return accepted;
}

static bool look_at_thousands(TSLexer *lexer) {
  for (const char *c = ",}"; *c; ++c) {
    if (lexer->lookahead != *c) return false;
    lexer->advance(lexer, false);
  }
  for (int digits = 0; digits < 3; ++digits) {
    if (!is_digit(lexer->lookahead)) return false;
    lexer->advance(lexer, false);
  }
  return true;
}

static void look_at_next_thousands(TSLexer *lexer) {
  if (lexer->lookahead != '{') return;
  lexer->advance(lexer, false);
  look_at_thousands(lexer);
}

static bool scan_verbatim(Scanner *scanner, TSLexer *lexer, bool body) {
  if (scanner->delimiter == NO_DELIMITER || lexer->eof(lexer)) return false;
  if (lexer->lookahead == scanner->delimiter) {
    if (body) count_literal_brace(scanner, lexer->lookahead);
    scanner->delimiter = NO_DELIMITER;
    return accept(lexer, VERB_CLOSE);
  }
  if (!body) return false;
  bool escaped = scanner->delimiter == '\\';
  do {
    int32_t c = lexer->lookahead;
    if (!escaped) count_literal_brace(scanner, c);
    escaped = !escaped && c == '\\';
    if (!consume_character(lexer)) return false;
  } while (lexer->lookahead != scanner->delimiter && !lexer->eof(lexer));
  if (!escaped) count_literal_brace(scanner, lexer->lookahead);
  lexer->mark_end(lexer);
  look_past(lexer);
  lexer->result_symbol = VERBATIM_TEXT;
  return true;
}

static bool scan_verbatim_open(Scanner *scanner, TSLexer *lexer) {
  while (is_space(lexer->lookahead)) lexer->advance(lexer, true);
  int32_t c = lexer->lookahead;
  if (lexer->eof(lexer) || c < 0 || c > 0xffff || (c >= 0xd800 && c <= 0xdfff))
    return false;
  count_literal_brace(scanner, c);
  scanner->delimiter = c;
  return accept(lexer, VERB_OPEN);
}

static bool scan_character(TSLexer *lexer) {
  lexer->result_symbol = CHARACTER;
  int32_t c = lexer->lookahead;
  if (c == '\n' || c == '\r' || c == 0x2028 || c == 0x2029) return false;
  if (c != '\\') return consume_character(lexer);
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  c = lexer->lookahead;
  if (lexer->eof(lexer) || is_space(c)) {
    look_past(lexer);
    return true;
  }
  if (!consume_character(lexer)) return false;
  lexer->mark_end(lexer);
  return !is_letter(c) || !is_letter(lexer->lookahead);
}

static int32_t comment_delimiter(const bool *valid) {
  if (valid[ROOT_SEPARATOR]) return ROOT_END;
  if (valid[RELATION_SEPARATOR]) return RELATION_END;
  if (valid[ARGUMENT_CLOSE]) return '}';
  if (valid[OPTION_CLOSE]) return ']';
  if (valid[DOLLAR_CLOSE]) return '$';
  if (valid[PARENTHESIS_CLOSE]) return ')';
  if (valid[TEXT]) return '&';
  return '\n';
}

static int32_t space_after_comment(TSLexer *lexer) {
  while (is_layout(lexer->lookahead)) lexer->advance(lexer, false);
  int32_t c = lexer->lookahead;
  look_past(lexer);
  return is_other_space(c) ? SYMBOL_SPACE : NO_DELIMITER;
}

static bool scan_control_word(TSLexer *lexer, const char *word) {
  for (; *word; ++word) {
    if (lexer->lookahead != *word) return false;
    lexer->advance(lexer, false);
  }
  return !is_letter(lexer->lookahead);
}

static bool scan_control_delimiter(
  const Scanner *scanner,
  TSLexer *lexer,
  int32_t delimiter,
  uint32_t depth
) {
  if (delimiter == '&')
    return lexer->lookahead == '\\' || scan_control_word(lexer, "cr");
  if (delimiter == ROOT_END || delimiter == RELATION_END)
    return balanced(scanner) &&
      scan_control_word(lexer, delimiter == ROOT_END ? "of" : "over");
  return delimiter == ')' && !depth && lexer->lookahead == ')';
}

static uint32_t comment_depth(const Scanner *scanner, int32_t delimiter) {
  if (delimiter == ROOT_END || delimiter == RELATION_END)
    return scanner->word.opens;
  if (delimiter == '}' && !scanner->nested_arguments)
    return scanner->comment_braces;
  return 0;
}

static bool scan_comment_text(Scanner *scanner, TSLexer *lexer) {
  int32_t delimiter = scanner->delimiter;
  uint32_t depth = comment_depth(scanner, delimiter);
  bool any = false;
  while (!lexer->eof(lexer) && lexer->lookahead != '\n') {
    lexer->mark_end(lexer);
    int32_t c = lexer->lookahead;
    if (delimiter != '\n' || scanner->word.depth) {
      if (c == '\\') {
        lexer->advance(lexer, false);
        bool escaped = lexer->lookahead == '{' ||
          lexer->lookahead == '}' ||
          lexer->lookahead == '\\' ||
          (delimiter != '\n' && lexer->lookahead == delimiter);
        if (scan_control_delimiter(scanner, lexer, delimiter, depth)) break;
        any = true;
        if (!escaped) {
          lexer->mark_end(lexer);
          continue;
        }
      } else if (c == '{') {
        count_literal_brace(scanner, c);
        ++depth;
      } else if (c == '}') {
        if (!depth && delimiter != '\n') break;
        count_literal_brace(scanner, c);
        if (depth) --depth;
      } else if (c == delimiter && c != ')' && !depth) {
        break;
      }
    }
    if (!consume_character(lexer)) return false;
    lexer->mark_end(lexer);
    any = true;
  }
  if (delimiter == '}' && !scanner->nested_arguments)
    scanner->comment_braces = depth;
  scanner->delimiter = space_after_comment(lexer);
  lexer->result_symbol = COMMENT_TEXT;
  return any;
}

static bool
scan_comment_open(Scanner *scanner, TSLexer *lexer, int32_t delimiter) {
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  int32_t c = lexer->lookahead;
  bool empty = lexer->eof(lexer) || c == '\n';
  if (c == '\\') {
    lexer->advance(lexer, false);
    empty = scan_control_delimiter(scanner, lexer, delimiter, 0);
  } else if (c == '}' && delimiter != '\n') {
    empty = !comment_depth(scanner, delimiter);
  } else if (c == delimiter && c != ')') {
    empty = true;
  }
  scanner->delimiter = empty ? space_after_comment(lexer) : delimiter;
  lexer->result_symbol = empty ? EMPTY_COMMENT : COMMENT_OPEN;
  return true;
}

static bool scan_argument_close(Scanner *scanner, TSLexer *lexer) {
  close_group(scanner);
  if (scanner->nested_arguments) {
    --scanner->nested_arguments;
  } else if (scanner->comment_braces) {
    scanner->comment_braces = 0;
    return accept(lexer, UNEXPECTED);
  }
  return accept(lexer, ARGUMENT_CLOSE);
}

static bool
scan_backslash(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  lexer->advance(lexer, false);
  if (lexer->eof(lexer)) {
    lexer->result_symbol = FINAL_BACKSLASH;
    return valid[FINAL_BACKSLASH];
  }
  int32_t c = lexer->lookahead;
  if (c == 'o' && (valid[ROOT_SEPARATOR] || valid[RELATION_SEPARATOR])) {
    if (!scan_control_delimiter(scanner, lexer, comment_delimiter(valid), 0))
      return false;
    lexer->mark_end(lexer);
    look_past(lexer);
    if (scanner->word.depth) --scanner->word.depth;
    if (!scanner->word.depth && scanner->saved_count)
      scanner->word = scanner->saved[--scanner->saved_count];
    lexer->result_symbol =
      valid[ROOT_SEPARATOR] ? ROOT_SEPARATOR : RELATION_SEPARATOR;
    return true;
  }
  if (valid[TEMPLATE_BACKSLASH] && (c == '#' || c == '{')) {
    // The outer argument sees an escaped replacement opener but a plain closer.
    if (c == '{') count_literal_brace(scanner, '}');
    lexer->result_symbol = TEMPLATE_BACKSLASH;
    return true;
  }
  if (valid[PARENTHESIS_CLOSE] && c == ')')
    return accept(lexer, PARENTHESIS_CLOSE);
  return valid[SPECIAL_ESCAPE] &&
    c != '\n' &&
    c != '\r' &&
    c != 0xa0 &&
    c != 0x2018 &&
    c != 0x2019 &&
    scan_special(lexer, SPECIAL_ESCAPE);
}

// Error recovery marks every token as valid; these are the ones it can use.
static const bool recovery_tokens[TOKEN_COUNT] = {
  [SPECIAL_SYMBOL] = true,
  [SPECIAL_ESCAPE] = true,
  [FINAL_BACKSLASH] = true,
};

bool tree_sitter_mathjax_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  static const char value_stops[] = "{}\\";
  static const char option_stops[] = "{}\\]";
  static const char text_stops[] = "{}\\%$^_&#";
  Scanner *scanner = payload;
  if (valid[UNEXPECTED]) valid = recovery_tokens;
  if (valid[WORD_ARGUMENT_START]) return start_word_argument(scanner, lexer);
  if (valid[COMMENT_TEXT]) return scan_comment_text(scanner, lexer);
  if (valid[VERB_CLOSE])
    return scan_verbatim(scanner, lexer, valid[VERBATIM_TEXT]);
  if (valid[VERB_OPEN]) return scan_verbatim_open(scanner, lexer);
  bool symbol_space = scanner->delimiter == SYMBOL_SPACE;
  scanner->delimiter = NO_DELIMITER;
  if (valid[CHARACTER]) {
    count_literal_brace(scanner, lexer->lookahead);
    return scan_character(lexer);
  }
  if (valid[TARGET_NAME]) return scan_name(lexer, true);
  if (valid[SPECIAL_NAME]) return scan_name(lexer, false);
  int32_t c = lexer->lookahead;
  if (valid[VALUE_TEXT] && !is_one_of(c, value_stops))
    return scan_until(lexer, VALUE_TEXT, value_stops);
  if (valid[OPTION_TEXT] && !is_one_of(c, option_stops))
    return scan_until(lexer, OPTION_TEXT, option_stops);
  if (valid[TEXT] && !valid[CELL_TEXT] && !is_one_of(c, text_stops))
    return scan_until(lexer, TEXT, text_stops);
  if (valid[TRAILING_DOT] && c == '.') return accept(lexer, TRAILING_DOT);
  if (valid[THOUSANDS_OPEN] && c == '{') {
    accept(lexer, THOUSANDS_OPEN);
    if (!look_at_thousands(lexer)) return false;
    look_at_next_thousands(lexer);
    return true;
  }
  bool skips_spaces =
    !valid[SPECIAL_SYMBOL] || valid[ARGUMENT_PERCENT] || valid[PLACEMENT_OPEN];
  while (
    is_layout(lexer->lookahead) ||
    (skips_spaces && is_other_space(lexer->lookahead))
  )
    lexer->advance(lexer, true);
  if (lexer->eof(lexer)) {
    lexer->result_symbol = END_OF_INPUT;
    return valid[END_OF_INPUT];
  }
  c = lexer->lookahead;
  if ((valid[LITERAL_OPEN] && c == '{') || (valid[LITERAL_CLOSE] && c == '}')) {
    count_literal_brace(scanner, c);
    return accept(lexer, c == '{' ? LITERAL_OPEN : LITERAL_CLOSE);
  }
  if (c == '%') {
    if (valid[ARGUMENT_PERCENT]) return accept(lexer, ARGUMENT_PERCENT);
    if (valid[SPECIAL_SYMBOL] || valid[TEXT])
      return scan_comment_open(scanner, lexer, comment_delimiter(valid));
    return scan_until(lexer, UNEXPECTED, "\n");
  }
  if (valid[IGNORED_SPACE] && !symbol_space && is_other_space(c)) {
    while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    look_past(lexer);
    lexer->result_symbol = IGNORED_SPACE;
    return true;
  }
  if (
    valid[ARGUMENT_OPEN] &&
    (scanner->comment_braces || scanner->word.closes) &&
    c == '{'
  ) {
    if (scanner->comment_braces) ++scanner->nested_arguments;
    open_group(scanner);
    return accept(lexer, ARGUMENT_OPEN);
  }
  if (scanner->word.closes) {
    if (valid[GROUP_OPEN] && c == '{') {
      open_group(scanner);
      return accept(lexer, GROUP_OPEN);
    }
    if (valid[GROUP_CLOSE] && c == '}') {
      close_group(scanner);
      return accept(lexer, GROUP_CLOSE);
    }
  }
  if (valid[ARGUMENT_CLOSE] && c == '}')
    return scan_argument_close(scanner, lexer);
  if (valid[CELL_TEXT] && !is_one_of(c, text_stops))
    return scan_until(lexer, CELL_TEXT, text_stops);
  if (valid[OPTION_CLOSE] && c == ']') return accept(lexer, OPTION_CLOSE);
  if (valid[DOLLAR_CLOSE] && c == '$') return accept(lexer, DOLLAR_CLOSE);
  if (valid[PLACEMENT_OPEN] && c == '[') {
    accept(lexer, PLACEMENT_OPEN);
    if (is_one_of(lexer->lookahead, "tcb")) lexer->advance(lexer, false);
    return lexer->lookahead == ']';
  }
  if (valid[DIGIT] && is_digit(c)) return accept(lexer, DIGIT);
  if (valid[PRIME] && is_prime(c)) return accept(lexer, PRIME);
  if (valid[LEADING_DOT]) {
    // As a token, the sign would multiply recovery candidates in repeated `{x^}`.
    if (c == '^' || c == '_') {
      accept(lexer, UNEXPECTED);
      return next_nonspace(lexer) == '}';
    }
    // The generated lexer reads primes and digits. Looking at what follows
    // makes edits there invalidate them.
    if (is_prime(c)) {
      while (is_prime(lexer->lookahead)) lexer->advance(lexer, false);
      look_past(lexer);
      return false;
    }
    if (is_digit(c)) {
      while (is_digit(lexer->lookahead)) lexer->advance(lexer, false);
      look_at_next_thousands(lexer);
      return false;
    }
    if (c == '.' && !valid[PRIME]) {
      accept(lexer, LEADING_DOT);
      return is_digit(lexer->lookahead);
    }
  }
  if (valid[ARROW_START] && c == '@') {
    accept(lexer, ARROW_START);
    return is_one_of(next_nonspace(lexer), "<>AV=|.");
  }
  if (c == '\\') return scan_backslash(scanner, lexer, valid);
  return valid[SPECIAL_SYMBOL] &&
    c != 0x2019 &&
    scan_special(lexer, SPECIAL_SYMBOL);
}
