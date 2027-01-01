#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"
#include "tokens.h"
#include <string.h>

enum { NO_DELIMITER = -1, SYMBOL_SPACE = -2, SHIFTED_END = -3 };

typedef enum {
  // Must match the opening token order.
  ARGUMENT,
  DOLLAR,
  OPTION,
  PARENTHESIS,
  ROOT,
  RELATION,
  CELL,
  LEFT,
  RIGHT,
  UP,
  DOWN,
  CENTER,
  LINE,
  GROUP,
  OPEN_BRACE,
  CLOSE_BRACE
} Range;

enum {
  BASE = 16,
  MAX_LENGTH = TREE_SITTER_SERIALIZATION_BUFFER_SIZE - sizeof(int32_t),
  // One range tag and two eight-digit counts.
  MAX_SAVED = 17
};

typedef struct {
  int32_t delimiter;
  Range range;
  int32_t groups;
  int32_t braces;
  uint32_t length;
  uint8_t saved[MAX_LENGTH];
} Scanner;

static int32_t take(Scanner *scanner, Range entry) {
  int32_t count = 0;
  while (scanner->length && scanner->saved[scanner->length - 1] % BASE == entry)
    count = count * BASE + scanner->saved[--scanner->length] / BASE + 1;
  return count;
}

static void put(Scanner *scanner, Range entry, int32_t count) {
  for (; count > 0; count = (count - 1) / BASE)
    scanner->saved[scanner->length++] =
      (uint8_t)(entry + BASE * ((count - 1) % BASE));
}

static void save(Scanner *scanner) {
  if (scanner->range != LINE)
    put(scanner, scanner->range, take(scanner, scanner->range) + 1);
  put(scanner, OPEN_BRACE, scanner->braces);
  put(scanner, CLOSE_BRACE, -scanner->braces);
  put(scanner, GROUP, scanner->groups);
}

static void restore(Scanner *scanner) {
  scanner->groups = take(scanner, GROUP);
  scanner->braces = take(scanner, OPEN_BRACE) - take(scanner, CLOSE_BRACE);
  scanner->range =
    scanner->length ? scanner->saved[scanner->length - 1] % BASE : LINE;
  put(scanner, scanner->range, take(scanner, scanner->range) - 1);
}

static bool push(Scanner *scanner, Range range) {
  save(scanner);
  if (scanner->length > MAX_LENGTH - MAX_SAVED) {
    restore(scanner);
    return false;
  }
  scanner->range = range;
  scanner->groups = 0;
  scanner->braces = 0;
  return true;
}

unsigned
tree_sitter_mathjax_external_scanner_serialize(void *payload, char *buffer) {
  Scanner *scanner = payload;
  save(scanner);
  uint32_t length = scanner->length;
  if (length || scanner->delimiter != NO_DELIMITER) {
    memcpy(buffer, &scanner->delimiter, sizeof(int32_t));
    memcpy(buffer + sizeof(int32_t), scanner->saved, length);
    length += sizeof(int32_t);
  }
  restore(scanner);
  return length;
}

void tree_sitter_mathjax_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  Scanner *scanner = payload;
  scanner->delimiter = NO_DELIMITER;
  scanner->length = 0;
  if (length) {
    scanner->length = length - sizeof(int32_t);
    memcpy(&scanner->delimiter, buffer, sizeof(int32_t));
    memcpy(scanner->saved, buffer + sizeof(int32_t), scanner->length);
  }
  restore(scanner);
}

void *tree_sitter_mathjax_external_scanner_create(void) {
  Scanner *scanner = ts_malloc(sizeof(Scanner));
  if (!scanner) abort();
  tree_sitter_mathjax_external_scanner_deserialize(scanner, NULL, 0);
  return scanner;
}

void tree_sitter_mathjax_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

static int32_t open_braces(const Scanner *scanner) {
  return scanner->groups + scanner->braces;
}

static void count_brace(Scanner *scanner, int32_t c) {
  if (scanner->range != LINE) scanner->braces += (c == '{') - (c == '}');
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
  return set_contains(
    layout_spaces,
    sizeof(layout_spaces) / sizeof(*layout_spaces),
    c
  );
}

static bool is_space(int32_t c) {
  return set_contains(spaces, sizeof(spaces) / sizeof(*spaces), c);
}

static bool is_one_of(int32_t c, const char *set) {
  return 0 < c && c < 128 && memchr(set, c, strlen(set));
}

static bool is_letter(int32_t c) {
  return ('a' <= c && c <= 'z') || ('A' <= c && c <= 'Z');
}

static void look_past(TSLexer *lexer) {
  if (lexer->lookahead > 127) lexer->advance(lexer, false);
}

static int32_t next_nonspace(TSLexer *lexer) {
  while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
  int32_t c = lexer->lookahead;
  look_past(lexer);
  return c;
}

static bool finish(TSLexer *lexer, enum Token token) {
  lexer->mark_end(lexer);
  lexer->result_symbol = token;
  return true;
}

static bool accept(TSLexer *lexer, enum Token token) {
  lexer->advance(lexer, false);
  return finish(lexer, token);
}

static bool scan_special(TSLexer *lexer, enum Token token) {
  int32_t c = lexer->lookahead;
  bool printable = ' ' <= c && c <= '~';
  return !printable && consume_character(lexer) && finish(lexer, token);
}

static bool scan_until(TSLexer *lexer, enum Token token, const char *stops) {
  bool any = false;
  while (!lexer->eof(lexer)) {
    if (is_one_of(lexer->lookahead, stops)) break;
    if (!consume_character(lexer)) return false;
    any = true;
  }
  return finish(lexer, token) && any;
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
    if (target || depth || c < ' ' || c > '~') accepted = true;
    if (!consume_character(lexer)) return false;
  }
  return finish(lexer, target ? TARGET_NAME : SPECIAL_NAME) && accepted;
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

static bool scan_verbatim_text(Scanner *scanner, TSLexer *lexer) {
  bool escaped = scanner->delimiter == '\\';
  do {
    int32_t c = lexer->lookahead;
    if (!escaped) count_brace(scanner, c);
    escaped = !escaped && c == '\\';
    if (!consume_character(lexer)) return false;
  } while (lexer->lookahead != scanner->delimiter && !lexer->eof(lexer));
  if (!escaped) count_brace(scanner, lexer->lookahead);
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
  count_brace(scanner, c);
  scanner->delimiter = c;
  accept(lexer, VERB_OPEN);
  if (lexer->lookahead == c) count_brace(scanner, c);
  return true;
}

static int32_t space_after_comment(TSLexer *lexer) {
  while (is_layout(lexer->lookahead)) lexer->advance(lexer, false);
  int32_t c = lexer->lookahead;
  look_past(lexer);
  return is_space(c) ? SYMBOL_SPACE : NO_DELIMITER;
}

static bool scan_word(TSLexer *lexer, const char *word) {
  for (; *word; ++word) {
    if (lexer->lookahead != *word) return false;
    lexer->advance(lexer, false);
  }
  return true;
}

static bool scan_control_word(TSLexer *lexer, const char *word) {
  return scan_word(lexer, word) && !is_letter(lexer->lookahead);
}

static int32_t end_character(Range range) {
  switch (range) {
    case DOLLAR:
      return '$';
    case OPTION:
      return ']';
    case CELL:
      return '&';
    case LEFT:
      return '<';
    case RIGHT:
      return '>';
    case UP:
      return 'A';
    case DOWN:
      return 'V';
    default:
      return '}';
  }
}

static bool ends_range(const Scanner *scanner, int32_t c) {
  return scanner->range != LINE &&
    !open_braces(scanner) &&
    (c == '}' || c == end_character(scanner->range));
}

static bool scan_second_backslash(const Scanner *scanner, TSLexer *lexer) {
  lexer->mark_end(lexer);
  lexer->advance(lexer, false);
  return scanner->range == CENTER && scan_word(lexer, "fCenter");
}

static bool scan_character(const Scanner *scanner, TSLexer *lexer) {
  lexer->result_symbol = CHARACTER;
  int32_t c = lexer->lookahead;
  if (c == '\n' || c == '\r' || c == 0x2028 || c == 0x2029) return false;
  if (!consume_character(lexer)) return false;
  lexer->mark_end(lexer);
  if (c != '\\') return true;
  c = lexer->lookahead;
  if (c == '\\') return scan_second_backslash(scanner, lexer);
  if (lexer->eof(lexer) || is_space(c)) {
    look_past(lexer);
    return true;
  }
  if (!consume_character(lexer)) return false;
  lexer->mark_end(lexer);
  return !is_letter(c) || !is_letter(lexer->lookahead);
}

static bool scan_control_end(const Scanner *scanner, TSLexer *lexer) {
  bool nested = open_braces(scanner);
  switch (scanner->range) {
    case PARENTHESIS:
      return !nested && scan_word(lexer, ")");
    case ROOT:
      return !nested && scan_control_word(lexer, "of");
    case RELATION:
      return !nested && scan_control_word(lexer, "over");
    case CENTER:
      return scan_word(lexer, "fCenter");
    case CELL:
      return lexer->lookahead == '\\' || scan_control_word(lexer, "cr");
    default:
      return false;
  }
}

// Only the outer range pairs backslashes from the closing delimiter.
static bool shifted_end(Scanner *scanner, TSLexer *lexer) {
  if (scanner->range == LINE) return false;
  bool has_backslash = lexer->lookahead == '\\';
  bool escaped = true;
  while (lexer->lookahead == '\\') {
    lexer->advance(lexer, false);
    escaped = !escaped;
  }
  int32_t c = lexer->lookahead;
  if (c == '{' || c == '}') {
    if (
      !escaped &&
      c == '}' &&
      scanner->range == ARGUMENT &&
      !open_braces(scanner)
    )
      return true;
    int change = c == '{' ? 1 : -1;
    scanner->braces += escaped ? -change : change;
    return false;
  }
  if (open_braces(scanner) || scanner->range == CENTER) return false;
  int32_t end = end_character(scanner->range);
  if (is_letter(end)) {
    while (is_letter(lexer->lookahead) && lexer->lookahead != end)
      lexer->advance(lexer, false);
    return lexer->lookahead == end;
  }
  return c == end || (has_backslash && scan_control_end(scanner, lexer));
}

static bool scan_verbatim(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  if (lexer->eof(lexer)) return false;
  if (lexer->lookahead != scanner->delimiter)
    return scan_verbatim_text(scanner, lexer);
  accept(lexer, VERB_CLOSE);
  bool shift = scanner->delimiter == '\\' && !valid[VERBATIM_TEXT];
  scanner->delimiter =
    shift && shifted_end(scanner, lexer) ? SHIFTED_END : NO_DELIMITER;
  return true;
}

// One extra letter prevents truncated prefix matches.
typedef char Word[sizeof(control_words[0].name) + 1];

static void read_word(TSLexer *lexer, int32_t end, Word word) {
  size_t length = 0;
  while (is_letter(lexer->lookahead) && lexer->lookahead != end) {
    if (length < sizeof(Word) - 1) word[length++] = (char)lexer->lookahead;
    lexer->advance(lexer, false);
  }
  word[length] = 0;
}

static const ControlWord *lookup_word(const Word word) {
  static const ControlWord unknown = {"", COMMAND_START, WORD};
  size_t low = 0;
  size_t high = sizeof(control_words) / sizeof(*control_words);
  while (low < high) {
    size_t mid = (low + high) / 2;
    int order = strcmp(word, control_words[mid].name);
    if (!order) return &control_words[mid];
    if (order < 0) high = mid;
    else low = mid + 1;
  }
  return &unknown;
}

static bool word_start(TSLexer *lexer, const bool *valid, const Word word) {
  enum Token start = lookup_word(word)->start;
  if ((start == TOGGLE_END && !valid[start]) || valid[TEXT_SYMBOL])
    start = COMMAND_START;
  if (start == TOKEN_COUNT) return false;
  lexer->result_symbol = start;
  return valid[start];
}

static bool scan_control_symbol(TSLexer *lexer, const bool *valid) {
  int32_t c = lexer->lookahead;
  enum Token token;
  if (valid[RAW_SYMBOL]) token = RAW_SYMBOL;
  else if (is_one_of(c, "{}"))
    return valid[BRACE_ESCAPE] && accept(lexer, BRACE_ESCAPE);
  else if (is_one_of(c, " #$%&_\n\r") || c == 0xa0)
    return valid[SHARED_ESCAPE] && accept(lexer, SHARED_ESCAPE);
  else if (is_one_of(c, "!,:;>")) token = SPACING_SYMBOL;
  else if (c == '|' && valid[DOUBLE_BAR]) return accept(lexer, DOUBLE_BAR);
  else if (c == '|' || c == '*') token = MATH_SYMBOL;
  else if (valid[TEXT_SYMBOL]) {
    if (is_one_of(c, ".'\"^=\x60~") || c == 0x2018 || c == 0x2019)
      token = ACCENT_SYMBOL;
    else if (c < ' ' || c > '~' || is_one_of(c, "+-?@") || is_digit(c))
      token = TEXT_SYMBOL;
    else return false;
  } else token = UNKNOWN_SYMBOL;
  lexer->mark_end(lexer);
  lexer->result_symbol = token;
  return valid[token] && consume_character(lexer);
}

static bool
scan_shifted_end(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  scanner->delimiter = NO_DELIMITER;
  if (is_letter(lexer->lookahead)) {
    if (!valid[LETTER]) return false;
    accept(lexer, LETTER);
    if (is_letter(lexer->lookahead)) scanner->delimiter = SHIFTED_END;
    return true;
  }
  if (lexer->lookahead != '\\')
    return valid[SPECIAL_SYMBOL] && accept(lexer, SPECIAL_SYMBOL);
  lexer->advance(lexer, false);
  lexer->mark_end(lexer);
  int32_t end = end_character(scanner->range);
  if (lexer->lookahead == '\\') {
    lexer->advance(lexer, false);
    if (!scan_control_end(scanner, lexer)) return false;
  } else if (lexer->lookahead != end) {
    if (!is_letter(lexer->lookahead)) return scan_control_symbol(lexer, valid);
    Word word;
    read_word(lexer, end, word);
    scanner->delimiter = SHIFTED_END;
    return word_start(lexer, valid, word);
  }
  lexer->result_symbol = FINAL_BACKSLASH;
  return valid[FINAL_BACKSLASH];
}

static bool scan_comment_text(Scanner *scanner, TSLexer *lexer) {
  while (!lexer->eof(lexer) && lexer->lookahead != '\n') {
    int32_t c = lexer->lookahead;
    if (c != '\\') {
      if (ends_range(scanner, c)) break;
      count_brace(scanner, c);
      if (!consume_character(lexer)) return false;
    } else {
      lexer->advance(lexer, false);
      c = lexer->lookahead;
      if (scan_control_end(scanner, lexer)) break;
      if (c == '\\') {
        if (scan_second_backslash(scanner, lexer)) break;
      } else if (is_letter(c)) {
        while (is_letter(lexer->lookahead)) lexer->advance(lexer, false);
      } else if (c != '\n' && !lexer->eof(lexer) && !consume_character(lexer)) {
        return false;
      }
    }
    lexer->mark_end(lexer);
  }
  scanner->delimiter = space_after_comment(lexer);
  lexer->result_symbol = COMMENT_TEXT;
  return true;
}

static bool scan_comment_open(Scanner *scanner, TSLexer *lexer) {
  accept(lexer, COMMENT_OPEN);
  int32_t c = lexer->lookahead;
  bool empty = lexer->eof(lexer) || c == '\n' || ends_range(scanner, c);
  if (c == '\\') {
    lexer->advance(lexer, false);
    empty = scan_control_end(scanner, lexer);
  }
  if (!empty) return true;
  scanner->delimiter = space_after_comment(lexer);
  lexer->result_symbol = EMPTY_COMMENT;
  return true;
}

static bool open_range(Scanner *scanner, TSLexer *lexer, enum Token token) {
  lexer->result_symbol = token;
  if (token == GROUP_OPEN) {
    ++scanner->groups;
    return true;
  }
  Range range = ARGUMENT + (token - ARGUMENT_OPEN);
  if (range >= LEFT) push(scanner, range == CENTER ? DOLLAR : range);
  if (!push(scanner, range)) lexer->result_symbol = UNEXPECTED;
  return true;
}

static bool close_range(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  if (valid[END_OF_INPUT]) {
    lexer->result_symbol = END_OF_INPUT;
  } else if (scanner->groups && valid[IMPLICIT_CLOSE]) {
    --scanner->groups;
    ++scanner->braces;
    lexer->result_symbol = IMPLICIT_CLOSE;
  } else {
    if (
      scanner->range != CELL &&
      scanner->range != ROOT &&
      scanner->range != RELATION &&
      scanner->range != CENTER
    )
      lexer->mark_end(lexer);
    lexer->result_symbol =
      scanner->range == ARGUMENT ? GROUP_CLOSE : RANGE_CLOSE;
    int32_t braces = open_braces(scanner);
    restore(scanner);
    if (scanner->range != LINE) scanner->braces += braces;
  }
  return true;
}

static bool
scan_close_brace(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  lexer->advance(lexer, false);
  if (
    !open_braces(scanner) &&
    (scanner->range == ARGUMENT || scanner->range == CELL)
  )
    return close_range(scanner, lexer, valid);
  bool literal = valid[LITERAL_CLOSE] &&
    !valid[GROUP_CLOSE] &&
    (open_braces(scanner) || scanner->range == LINE);
  if (literal || (!scanner->groups && scanner->braces)) {
    count_brace(scanner, '}');
    return finish(lexer, valid[LITERAL_CLOSE] ? LITERAL_CLOSE : UNEXPECTED);
  }
  while (!scanner->groups && scanner->range != ARGUMENT) {
    if (scanner->range == LINE) return false;
    restore(scanner);
  }
  if (scanner->groups) --scanner->groups;
  else restore(scanner);
  return finish(lexer, GROUP_CLOSE);
}

static bool reads_ends(const bool *valid) {
  return valid[SPECIAL_SYMBOL] || valid[GROUP_CLOSE] || valid[RANGE_CLOSE];
}

static bool ends_word_range(const Scanner *scanner, const Word word) {
  if (scanner->range == CENTER)
    return !strncmp(word, "fCenter", sizeof("fCenter") - 1);
  return !open_braces(scanner) &&
    ((scanner->range == ROOT && !strcmp(word, "of")) ||
      (scanner->range == RELATION && !strcmp(word, "over")));
}

static bool
scan_backslash(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  bool cell =
    scanner->range == CELL && (valid[CELL_WORD] || valid[RANGE_CLOSE]);
  if (cell) lexer->mark_end(lexer);
  lexer->advance(lexer, false);
  if (lexer->eof(lexer))
    return finish(lexer, FINAL_BACKSLASH) && valid[FINAL_BACKSLASH];
  int32_t c = lexer->lookahead;
  if (is_letter(c)) {
    bool check_end = reads_ends(valid);
    if (check_end && ((cell && c == 'c') || valid[END_OF_INPUT])) {
      if (scan_control_end(scanner, lexer))
        return close_range(scanner, lexer, valid);
      lexer->result_symbol = CELL_WORD;
      return valid[CELL_WORD];
    }
    if (valid[RAW_SYMBOL]) return false;
    lexer->mark_end(lexer);
    Word word;
    read_word(lexer, 0, word);
    if (check_end && ends_word_range(scanner, word))
      return close_range(scanner, lexer, valid);
    return word_start(lexer, valid, word);
  }
  if (reads_ends(valid) && scan_control_end(scanner, lexer))
    return close_range(scanner, lexer, valid);
  if (c == '\\') {
    lexer->result_symbol = FINAL_BACKSLASH;
    if (scan_second_backslash(scanner, lexer)) return valid[FINAL_BACKSLASH];
    if (valid[RAW_SYMBOL]) {
      lexer->result_symbol = RAW_SYMBOL;
      return true;
    }
    return false;
  }
  if (valid[TEMPLATE_BACKSLASH] && (c == '#' || c == '{')) {
    // Compensate for the escaped opening brace in the outer argument.
    if (c == '{') count_brace(scanner, '}');
    return finish(lexer, TEMPLATE_BACKSLASH);
  }
  if (valid[PARENTHESIS_OPEN] && c == '(') {
    accept(lexer, PARENTHESIS_OPEN);
    return open_range(scanner, lexer, PARENTHESIS_OPEN);
  }
  return scan_control_symbol(lexer, valid);
}

static bool scan_cell_start(Scanner *scanner, TSLexer *lexer) {
  if (next_nonspace(lexer) == '\\') {
    lexer->advance(lexer, false);
    if (scan_control_word(lexer, "text")) return false;
  }
  return open_range(scanner, lexer, CELL_START);
}

static enum Token opening_token(int32_t c, const bool *valid) {
  switch (c) {
    case '{':
      return valid[ARGUMENT_OPEN] ? ARGUMENT_OPEN : GROUP_OPEN;
    case '$':
      return valid[SEQUENT_OPEN] ? SEQUENT_OPEN : DOLLAR_OPEN;
    case '[':
      return OPTION_OPEN;
    case '<':
      return LEFT_OPEN;
    case '>':
      return RIGHT_OPEN;
    case 'A':
      return UP_OPEN;
    case 'V':
      return DOWN_OPEN;
    default:
      return UNEXPECTED;
  }
}

static bool reads_word(const bool *valid) {
  for (enum Token token = TEXT_WORD; token < UNEXPECTED; ++token)
    if (valid[token]) return true;
  return false;
}

static bool
scan_word_name(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  static const bool complete[TOKEN_COUNT] = {
    [WORD] = true,
    [WORD_SYMBOL] = true,
    [WORD_TEXT_SYMBOL] = true,
    [WORD_DELIMITER] = true,
    [WORD_TEXT_DELIMITER] = true,
    [WORD_OPERATOR] = true,
    [WORD_SCRIPTLESS] = true,
    [WORD_STYLE] = true,
    [WORD_NOTAG] = true,
    [WORD_F_CENTER] = true,
    [WORD_TEXT_FONT] = true,
    [WORD_TEXT_SIZE] = true,
    [WORD_NONSCRIPT] = true,
    [WORD_LIMITS] = true,
    [WORD_PROOF_STYLE] = true,
    [WORD_HFIL] = true,
    [WORD_ATOP] = true,
    [WORD_OVER] = true,
    [WORD_NEWLINE] = true,
  };
  int32_t end =
    scanner->delimiter == SHIFTED_END ? end_character(scanner->range) : 0;
  scanner->delimiter = NO_DELIMITER;
  Word word;
  read_word(lexer, end, word);
  enum Token token = lookup_word(word)->token;
  if (
    token == WORD ||
    (token == WORD_TEXT_ONLY && !valid[TEXT_WORD]) ||
    (token == WORD_ENDTOGGLE && !valid[token])
  )
    token = valid[TEXT_WORD] ? TEXT_WORD : WORD;
  if (!valid[token] || (end && !complete[token])) token = UNEXPECTED;
  return finish(lexer, token);
}

static bool scan(Scanner *scanner, TSLexer *lexer, const bool *valid) {
  static const char text_stops[] = "{}\\%$^_&#";
  lexer->mark_end(lexer);
  if (is_letter(lexer->lookahead) && !valid[LETTER] && reads_word(valid))
    return scan_word_name(scanner, lexer, valid);
  if (valid[SYMBOL_NAME])
    return consume_character(lexer) && finish(lexer, SYMBOL_NAME);
  if (valid[ROOT_START]) return open_range(scanner, lexer, ROOT_START);
  if (valid[RELATION_START]) return open_range(scanner, lexer, RELATION_START);
  if (valid[CELL_START]) return scan_cell_start(scanner, lexer);
  if (valid[COMMENT_TEXT]) return scan_comment_text(scanner, lexer);
  if (valid[VERB_CLOSE]) return scan_verbatim(scanner, lexer, valid);
  if (valid[VERB_OPEN]) return scan_verbatim_open(scanner, lexer);
  if (scanner->delimiter == SHIFTED_END)
    return scan_shifted_end(scanner, lexer, valid);
  bool symbol_space = scanner->delimiter == SYMBOL_SPACE;
  scanner->delimiter = NO_DELIMITER;
  int32_t c = lexer->lookahead;
  if (valid[CHARACTER]) {
    count_brace(scanner, c);
    return scan_character(scanner, lexer);
  }
  if (valid[TARGET_NAME]) return scan_name(lexer, true);
  if (valid[SPECIAL_NAME]) return scan_name(lexer, false);
  if (c == '\\' && (valid[VALUE_TEXT] || valid[OPTION_TEXT]))
    return scan_backslash(scanner, lexer, valid);
  if (valid[VALUE_TEXT]) return scan_until(lexer, VALUE_TEXT, "{}\\");
  if (valid[OPTION_TEXT]) return scan_until(lexer, OPTION_TEXT, "{}\\]");
  if (valid[TEXT] && !valid[CELL_TEXT] && !is_one_of(c, text_stops))
    return scan_until(lexer, TEXT, text_stops);
  if (valid[TRAILING_DOT] && c == '.') return accept(lexer, TRAILING_DOT);
  if (valid[THOUSANDS_OPEN] && c == '{') {
    accept(lexer, THOUSANDS_OPEN);
    if (!look_at_thousands(lexer))
      return open_range(scanner, lexer, GROUP_OPEN);
    look_at_next_thousands(lexer);
    return true;
  }
  bool skips_spaces =
    !valid[SPECIAL_SYMBOL] || valid[ARGUMENT_PERCENT] || valid[PLACEMENT_OPEN];
  while (
    skips_spaces ? is_space(lexer->lookahead) : is_layout(lexer->lookahead)
  )
    lexer->advance(lexer, true);
  if (lexer->eof(lexer)) {
    lexer->result_symbol = END_OF_INPUT;
    return valid[END_OF_INPUT];
  }
  c = lexer->lookahead;
  if (reads_ends(valid)) {
    if (c == '}') return scan_close_brace(scanner, lexer, valid);
    if (ends_range(scanner, c)) {
      lexer->advance(lexer, false);
      return close_range(scanner, lexer, valid);
    }
  }
  if (valid[LITERAL_OPEN] && c == '{') {
    count_brace(scanner, c);
    return accept(lexer, LITERAL_OPEN);
  }
  if (c == '%') {
    if (valid[ARGUMENT_PERCENT]) return accept(lexer, ARGUMENT_PERCENT);
    if (valid[SPECIAL_SYMBOL] || valid[TEXT])
      return scan_comment_open(scanner, lexer);
    return scan_until(lexer, UNEXPECTED, "\n");
  }
  if (valid[IGNORED_SPACE] && !symbol_space && is_space(c)) {
    while (is_space(lexer->lookahead)) lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    look_past(lexer);
    lexer->result_symbol = IGNORED_SPACE;
    return true;
  }
  enum Token opening = opening_token(c, valid);
  if (valid[opening]) {
    accept(lexer, opening);
    return open_range(scanner, lexer, opening);
  }
  if (valid[CELL_TEXT] && !is_one_of(c, text_stops))
    return scan_until(lexer, CELL_TEXT, text_stops);
  if (valid[PLACEMENT_OPEN] && c == '[') {
    accept(lexer, PLACEMENT_OPEN);
    if (is_one_of(lexer->lookahead, "tcb")) lexer->advance(lexer, false);
    return lexer->lookahead == ']';
  }
  if (valid[DIGIT] && is_digit(c)) return accept(lexer, DIGIT);
  if (valid[PRIME] && is_prime(c)) return accept(lexer, PRIME);
  if (valid[LEADING_DOT]) {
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
    if (c == '.') {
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

bool tree_sitter_mathjax_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  static const bool recovery_tokens[TOKEN_COUNT] = {
    [SPECIAL_SYMBOL] = true,
    [COMMAND_START] = true,
    [UNKNOWN_SYMBOL] = true,
    [MATH_SYMBOL] = true,
    [SPACING_SYMBOL] = true,
    [SHARED_ESCAPE] = true,
    [BRACE_ESCAPE] = true,
    [LINE_START] = true,
    [LIMIT_START] = true,
    [ALIGNMENT_START] = true,
    [DECLARATION_START] = true,
    [INFIX_START] = true,
    [MIDDLE_START] = true,
    [FINAL_BACKSLASH] = true,
  };
  if (!valid[UNEXPECTED]) return scan(payload, lexer, valid);
  // Recovery must not use a space as a missing argument.
  while (is_space(lexer->lookahead)) lexer->advance(lexer, true);
  return scan(payload, lexer, recovery_tokens);
}
