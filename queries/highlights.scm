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
  (row_separator
    !name)
  "&"
  ","
] @punctuation.delimiter

(row_separator
  [
    "\\"
    (control_name)
  ] @punctuation.delimiter)

(text_builtin
  !name) @function.builtin

(text_builtin
  [
    "\\"
    (control_name)
  ] @function.builtin)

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

(macro_name
  !name) @function.macro

(macro_name
  [
    "\\"
    (control_name)
  ] @function.macro)

(identifier
  !name) @function.macro

(identifier
  [
    "\\"
    (control_name)
  ] @function.macro)

[
  "*"
  "="
] @operator

(command_name
  [
    "\\"
    (control_name)
  ] @function.builtin)

[
  "["
  "]"
  (delimiter
    !name)
] @punctuation.bracket

(delimiter
  [
    "\\"
    (control_name)
  ] @punctuation.bracket)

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

(builtin
  !name) @function.builtin

(builtin
  [
    "\\"
    (control_name)
  ] @function.builtin)

(control_sequence
  !name) @function.macro

(control_sequence
  [
    "\\"
    (control_name)
  ] @function.macro)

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
