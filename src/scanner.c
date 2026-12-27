#include "tree_sitter/alloc.h"
#include "tree_sitter/parser.h"
#include "tokens.h"
#include <string.h>

typedef struct {
  int32_t delimiter;
} Scanner;

void *tree_sitter_mathjax_external_scanner_create(void) {
  Scanner *scanner = ts_malloc(sizeof(Scanner));
  if (!scanner) abort();
  scanner->delimiter = -1;
  return scanner;
}

void tree_sitter_mathjax_external_scanner_destroy(void *payload) {
  ts_free(payload);
}

unsigned
tree_sitter_mathjax_external_scanner_serialize(void *payload, char *buffer) {
  Scanner *scanner = payload;
  if (scanner->delimiter < 0) return 0;
  memcpy(buffer, &scanner->delimiter, sizeof(scanner->delimiter));
  return sizeof(scanner->delimiter);
}

void tree_sitter_mathjax_external_scanner_deserialize(
  void *payload,
  const char *buffer,
  unsigned length
) {
  Scanner *scanner = payload;
  if (length == sizeof(scanner->delimiter))
    memcpy(&scanner->delimiter, buffer, length);
  else scanner->delimiter = -1;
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

static bool digit(int32_t c) {
  return '0' <= c && c <= '9';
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

static bool scan_value(TSLexer *lexer, bool option) {
  bool any = false;
  while (
    !lexer->eof(lexer) &&
    lexer->lookahead != '{' &&
    lexer->lookahead != '}' &&
    lexer->lookahead != '\\' &&
    (!option || lexer->lookahead != ']')
  ) {
    if (!consume_character(lexer)) return false;
    any = true;
  }
  lexer->result_symbol = option ? OPTION_TEXT : VALUE_TEXT;
  return any;
}

static bool scan_text(TSLexer *lexer) {
  bool any = false;
  while (
    !lexer->eof(lexer) &&
    lexer->lookahead != '{' &&
    lexer->lookahead != '}' &&
    lexer->lookahead != '%' &&
    lexer->lookahead != '$' &&
    lexer->lookahead != '\\'
  ) {
    if (!consume_character(lexer)) return false;
    any = true;
  }
  lexer->result_symbol = TEXT;
  return any;
}

static bool scan_verbatim(Scanner *scanner, TSLexer *lexer, bool body) {
  if (scanner->delimiter < 0 || lexer->eof(lexer)) return false;
  if (lexer->lookahead == scanner->delimiter) {
    lexer->advance(lexer, false);
    lexer->result_symbol = VERB_CLOSE;
    scanner->delimiter = -1;
    return true;
  }
  if (!body) return false;
  do {
    if (!consume_character(lexer)) return false;
  } while (lexer->lookahead != scanner->delimiter && !lexer->eof(lexer));
  lexer->result_symbol = VERBATIM_TEXT;
  return true;
}

bool tree_sitter_mathjax_external_scanner_scan(
  void *payload,
  TSLexer *lexer,
  const bool *valid
) {
  Scanner *scanner = payload;
  if (valid[VERB_CLOSE] && !valid[VERB_OPEN])
    return scan_verbatim(scanner, lexer, valid[VERBATIM_TEXT]);
  if (
    (valid[VALUE_TEXT] || valid[OPTION_TEXT]) &&
    !valid[VERB_OPEN] &&
    lexer->lookahead != '\\'
  )
    return scan_value(lexer, valid[OPTION_TEXT]);
  if (
    valid[BOUNDED_TEXT] &&
    !valid[VERB_OPEN] &&
    lexer->lookahead != '\n' &&
    lexer->lookahead != '}' &&
    !lexer->eof(lexer)
  ) {
    do {
      if (!consume_character(lexer)) return false;
    } while (
      lexer->lookahead != '\n' && lexer->lookahead != '}' && !lexer->eof(lexer)
    );
    lexer->result_symbol = BOUNDED_TEXT;
    return true;
  }
  if (
    valid[TEXT] &&
    !valid[VERB_OPEN] &&
    lexer->lookahead != '%' &&
    lexer->lookahead != '\\'
  )
    return scan_text(lexer);
  if (valid[COMMENT_TEXT] && !valid[SPECIAL_SYMBOL]) {
    if (lexer->lookahead == '\n' || lexer->eof(lexer)) return false;
    do {
      if (!consume_character(lexer)) return false;
    } while (lexer->lookahead != '\n' && !lexer->eof(lexer));
    lexer->result_symbol = COMMENT_TEXT;
    return true;
  }
  if (valid[TRAILING_DOT] && lexer->lookahead == '.') {
    lexer->advance(lexer, false);
    lexer->result_symbol = TRAILING_DOT;
    return true;
  }
  if (valid[THOUSANDS_OPEN] && lexer->lookahead == '{') {
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    if (lexer->lookahead != ',') return false;
    lexer->advance(lexer, false);
    if (lexer->lookahead != '}') return false;
    for (int i = 0; i < 3; i++) {
      lexer->advance(lexer, false);
      if (!digit(lexer->lookahead)) return false;
    }
    lexer->result_symbol = THOUSANDS_OPEN;
    return true;
  }
  while (
    lexer->lookahead == ' ' ||
    lexer->lookahead == '\t' ||
    lexer->lookahead == '\r' ||
    lexer->lookahead == '\n' ||
    lexer->lookahead == 0xa0
  )
    lexer->advance(lexer, true);
  if (valid[VERB_OPEN] && !valid[VERB_CLOSE]) {
    int32_t c = lexer->lookahead;
    if (
      lexer->eof(lexer) || c < 0 || c > 0xffff || (c >= 0xd800 && c <= 0xdfff)
    )
      return false;
    lexer->advance(lexer, false);
    scanner->delimiter = c;
    lexer->result_symbol = VERB_OPEN;
    return true;
  }
  if (
    (valid[ARGUMENT_PERCENT] || valid[BOUNDED_PERCENT]) &&
    !valid[VERB_OPEN] &&
    lexer->lookahead == '%'
  ) {
    lexer->advance(lexer, false);
    lexer->result_symbol =
      valid[ARGUMENT_PERCENT] ? ARGUMENT_PERCENT : BOUNDED_PERCENT;
    return true;
  }
  if (valid[EMPTY_COMMENT] && lexer->lookahead == '%') {
    lexer->advance(lexer, false);
    lexer->result_symbol = EMPTY_COMMENT;
    return lexer->lookahead == '\n' || lexer->eof(lexer);
  }
  if (valid[LEADING_DOT] && lexer->lookahead == '.') {
    lexer->advance(lexer, false);
    lexer->mark_end(lexer);
    lexer->result_symbol = LEADING_DOT;
    return digit(lexer->lookahead);
  }
  if (valid[SPECIAL_ESCAPE] && lexer->lookahead == '\\') {
    lexer->advance(lexer, false);
    if (
      valid[TEXT] && (lexer->lookahead == 0x2018 || lexer->lookahead == 0x2019)
    )
      return false;
    return scan_special(lexer, SPECIAL_ESCAPE);
  }
  return valid[SPECIAL_SYMBOL] && scan_special(lexer, SPECIAL_SYMBOL);
}
