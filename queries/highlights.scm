(letter) @variable

(value_text) @string

(unit) @type.builtin

[
  "+"
  "-"
  "\""
  "'"
  "x"
  "0x"
  "0X"
] @operator

[
  "`"
  (character)
] @character

[
  "@"
  "<"
  ">"
  "A"
  "V"
  "|"
  "."
] @operator

(environment_identifier) @type.builtin

[
  (row_separator)
  "&"
  ","
] @punctuation.delimiter

(text_builtin) @function.builtin

[
  (text)
  (verbatim_text)
] @string

(verb_delimiter) @punctuation.delimiter

[
  "$"
  "\\("
  "\\)"
] @punctuation.special

(macro_name) @function.macro

(identifier) @function.macro

[
  "*"
  "="
] @operator

(command_name) @function.builtin

[
  "["
  "]"
  (delimiter)
] @punctuation.bracket

[
  "_"
  "^"
  (primes)
] @operator

[
  "{"
  "}"
] @punctuation.bracket

(symbol) @operator

(digits) @number

(number
  [
    "."
    "{"
    ","
    "}"
  ] @number)

(builtin) @function.builtin

(control_sequence) @function.macro

(comment
  "%" @comment)

(comment_text) @comment

[
  (parameter
    [
      "#"
      (digits)
    ] @variable.parameter)
  (parameter_reference
    [
      "#"
      (digits)
    ] @variable.parameter)
]
