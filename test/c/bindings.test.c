#include <assert.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <tree_sitter/api.h>
#include <tree_sitter/tree-sitter-mathjax.h>

static TSQuery *load_highlights(const TSLanguage *language, const char *path) {
  FILE *file = fopen(path, "rb");
  assert(file);
  assert(fseek(file, 0, SEEK_END) == 0);
  long size = ftell(file);
  assert(size > 0 && (unsigned long)size <= UINT32_MAX);
  rewind(file);
  char *source = malloc((size_t)size);
  assert(source);
  assert(fread(source, 1, (size_t)size, file) == (size_t)size);
  fclose(file);

  uint32_t offset;
  TSQueryError error;
  TSQuery *query =
    ts_query_new(language, source, (uint32_t)size, &offset, &error);
  free(source);
  assert(query);
  return query;
}

static const char source[] = "{x\xf0\x9f\x98\x80}";

static const char *
read_utf8(void *payload, uint32_t offset, TSPoint point, uint32_t *length) {
  (void)payload;
  (void)point;
  const uint32_t split = 4;
  const uint32_t end = sizeof(source) - 1;
  if (offset >= end) {
    *length = 0;
    return NULL;
  }
  *length = offset == 0 ? split : end - offset;
  return source + offset;
}

int main(int argc, char **argv) {
  assert(argc == 2);
  const TSLanguage *language = tree_sitter_mathjax();
  TSParser *parser = ts_parser_new();
  assert(ts_parser_set_language(parser, language));
  TSInput input = {.read = read_utf8, .encoding = TSInputEncodingUTF8};
  TSTree *tree = ts_parser_parse(parser, NULL, input);
  assert(tree);
  TSNode root = ts_tree_root_node(tree);
  assert(strcmp(ts_node_type(root), "formula") == 0);
  assert(!ts_node_has_error(root));
  assert(ts_node_start_byte(root) == 0);
  assert(ts_node_end_byte(root) == sizeof(source) - 1);

  TSQuery *query = load_highlights(language, argv[1]);
  TSQueryCursor *cursor = ts_query_cursor_new();
  ts_query_cursor_exec(cursor, query, root);
  TSQueryMatch match;
  uint32_t index;
  unsigned count = 0;
  while (ts_query_cursor_next_capture(cursor, &match, &index)) {
    TSQueryCapture capture = match.captures[index];
    uint32_t length;
    const char *name =
      ts_query_capture_name_for_id(query, capture.index, &length);
    if (length != 8 || memcmp(name, "variable", length) != 0) continue;
    assert(count < 1);
    assert(ts_node_start_byte(capture.node) == 1);
    assert(ts_node_end_byte(capture.node) == 2);
    ++count;
  }
  assert(count == 1);

  ts_query_cursor_delete(cursor);
  ts_query_delete(query);
  ts_tree_delete(tree);
  ts_parser_delete(parser);
  puts("Parsed mathjax and captured variable.");
  return 0;
}
