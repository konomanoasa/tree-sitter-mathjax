import starts from "./tokens.json" with { type: "json" };
import { spaces } from "./unicode/characters.js";
import { characterClass } from "./unicode/ranges.js";

const environments = {
  rows: `
align align* bmatrix Bmatrix cases CD eqnarray eqnarray* flalign flalign* gather
gather* matrix multline multline* pmatrix smallmatrix split vmatrix Vmatrix
`,
  placedRows: "aligned gathered",
  columns: "subarray",
  placedColumns: "array darray",
  countedRows: "alignat alignat* xalignat xalignat* xxalignat",
  placedCountedRows: "alignedat",
  body: "displaymath equation equation* math prooftree",
  indented: "indentalign",
};

const environmentContents = {
  rows: ($) => optional($._rows),
  placedRows: ($) =>
    seq(
      optional(
        choice(
          field("option", alias($.placement, $.value_option)),
          alias($.leading_comment, $.comment),
        ),
      ),
      optional($._rows),
    ),
  columns: ($) => seq(field("argument", $._column_argument), optional($._rows)),
  placedColumns: ($) =>
    seq(option($), field("argument", $._column_argument), optional($._rows)),
  countedRows: ($) =>
    seq(field("argument", $._count_argument), optional($._rows)),
  placedCountedRows: ($) =>
    seq(option($), field("argument", $._count_argument), optional($._rows)),
  body: ($) => body($),
  indented: ($) => {
    const length = alias($.dimension_option, $.optional_argument);
    return seq(
      upToThree(field("option", length)),
      field(
        "argument",
        choice(alias($.alignment_group, $.group), alias(/[lcr]/, $.letter)),
      ),
      body($),
    );
  },
};

function name($, key) {
  return field("name", alias($[`control_${key}`], $.command_name));
}

function control($, start, body) {
  return seq(alias(start, "\\"), field("name", alias(body, $.control_name)));
}

const wordStarts = Object.entries(starts).flatMap(([start, groups]) =>
  Object.keys(groups).map((key) => [key, start]),
);

const wordRules = Object.fromEntries(
  wordStarts.map(([key, start]) => [
    `control_${key}`,
    ($) => control($, $[start], $[`_word_${key}`]),
  ]),
);

function upToThree(rule) {
  return optional(seq(rule, optional(seq(rule, optional(rule)))));
}

function adjacent(rule) {
  return token.immediate(prec(-1, rule));
}

function digit($) {
  return alias($._digit, $.digits);
}

function rawDigit($) {
  return alias(/[0-9]/, $.digits);
}

function symbol($) {
  return choice(
    $.symbol,
    // Share parser states across row boundaries.
    alias(
      choice($._bracket_close, $._bar, $._arrow_start, $._special_symbol),
      $.symbol,
    ),
  );
}

function rawControl($, node) {
  return alias(choice($.raw_control, $._final_backslash), node);
}

function macroName($) {
  return rawControl($, $.macro_name);
}

function columnCharacter($) {
  return choice(
    $.letter,
    rawDigit($),
    alias(/[!"$&'’()*+,\-./:;<=>?@^_`|~]/, $.symbol),
  );
}

function rawCharacter($, node) {
  return alias(
    choice(/[!-$&-Z\x5b\]-z|~’]/, $._special_symbol, $._argument_percent),
    node,
  );
}

function rawAtom($) {
  return choice(
    rawControl($, $.control_sequence),
    columnCharacter($),
    alias(choice("[", $._special_symbol), $.symbol),
  );
}

function atoms($) {
  return [
    $.letter,
    symbol($),
    builtin($),
    $.control_sequence,
    $.group,
    ...constructs($),
  ];
}

function constructs($) {
  return [
    $.delimited_expression,
    $.sized_delimiter,
    $.fraction,
    $.radical,
    $.indexed_root,
    $.relation,
    $.command,
    $.text_command,
    alias($.paragraph_command, $.dimension_command),
    $.verbatim,
    $.reference,
    $.chemical_expression,
    $.attribute_command,
    $.toggle,
    $.dimension_command,
    $.character_command,
  ];
}

function blocks($) {
  return [
    alias($.operator_command, $.command),
    alias($.raise_command, $.dimension_command),
    $.matrix_command,
    $.environment,
    $.unknown_environment,
  ];
}

function definitions($) {
  return [
    $.macro_definition,
    $.alias_definition,
    $.environment_definition,
    $.column_definition,
    $.arrow_definition,
    alias($.tag_command, $.text_command),
    alias($.color_definition, $.attribute_command),
    alias($.width_command, $.dimension_command),
    $.require_command,
  ];
}

function measuredInfixes($) {
  return [
    seq(name($, "above"), $._length),
    seq(name($, "overwithdelims"), $._delimiter, $._delimiter),
    seq(name($, "abovewithdelims"), $._delimiter, $._delimiter, $._length),
  ];
}

function symbolWords($) {
  return [
    $.control_symbol,
    $.control_textSymbol,
    $.control_delimiter,
    $.control_textDelimiter,
  ];
}

function builtin($) {
  return alias(
    choice(
      ...symbolWords($),
      $.spacing_symbol,
      $.math_symbol,
      $._shared_escape,
      $._brace_escape,
      $._final_backslash,
    ),
    $.builtin,
  );
}

function bareBuiltins($) {
  return [
    $.control_operator,
    $.control_scriptless,
    $.control_style,
    $.control_notag,
    $.control_fCenter,
    $.control_textFont,
    $.control_textSize,
    $.control_nonscript,
  ];
}

function bareArguments($) {
  return [
    $.letter,
    digit($),
    symbol($),
    builtin($),
    alias(choice(...bareBuiltins($)), $.builtin),
    $.control_sequence,
    alias($.percent, $.comment),
    alias($.bare_primes, $.scripted_expression),
    alias($.bare_infix, $.infix),
  ];
}

function textBuiltin($) {
  return alias(
    choice(
      $.control_textSymbol,
      $.control_textDelimiter,
      $.text_font,
      $.control_textSize,
      $.spacing_symbol,
      $._shared_escape,
      $._brace_escape,
      $._final_backslash,
    ),
    $.text_builtin,
  );
}

function textControl($) {
  return alias($.text_control, $.control_sequence);
}

function leadingScripts($) {
  return alias($._scripts, $.scripted_expression);
}

function run($) {
  return prec.left(
    choice(repeat1($._element), seq(leadingScripts($), repeat($._element))),
  );
}

function nextLine($) {
  return seq($._line_end, optional($._elements));
}

function body($, first = $._run) {
  return seq(optional(first), repeat(nextLine($)), optional($._infix_part));
}

function wordArgument($, key, start) {
  return seq(
    name($, key),
    start,
    optional($._ignored_space),
    body($),
    field("separator", alias($.separator_control, $.command_name)),
  );
}

function option($) {
  return optional(field("option", $.value_option));
}

function value($, role) {
  return field(role, $._value_argument);
}

function enclosed(opening, content, closing) {
  return seq(field("opening", opening), content, field("closing", closing));
}

function range($, open, opening, content, closing) {
  return enclosed(
    alias(open, opening),
    content,
    alias($._range_close, closing),
  );
}

function braces($, open, content) {
  return enclosed(alias(open, "{"), content, alias($._group_close, "}"));
}

function optionOpening() {
  return alias(token(prec(1, "[")), "[");
}

function brackets($, opening, content) {
  return choice(
    enclosed(opening, content, alias($._bracket_close, "]")),
    enclosed(opening, blank(), adjacent("]")),
  );
}

function innerGroup($, content) {
  return seq(
    field("opening", alias($._group_open, "{")),
    content,
    choice(field("closing", alias($._group_close, "}")), $._implicit_close),
  );
}

function comment($) {
  return choice(
    alias($._empty_comment, "%"),
    seq(alias($._comment_open, "%"), $.comment_text),
  );
}

function scripted($, base) {
  return seq(field("base", base), choice($._scripts, $._limited_scripts));
}

function script($, head) {
  return seq(
    head,
    choice(
      field("argument", $._script_argument),
      seq($._script_prefix, field("argument", $._detached_argument)),
    ),
  );
}

function replacement($) {
  return repeat(
    choice(
      $._replacement,
      alias(choice($._bracket_close, $._literal_close), $.symbol),
    ),
  );
}

function textContent($) {
  return repeat(choice($._text_element, alias($._row_break, $.text_builtin)));
}

function labelledArrow($, open, mark) {
  const label = seq(optional($._ignored_space), optional($.arrow_label));
  const next = alias($._range_close, mark);
  return seq(alias(open, mark), label, next, label, next);
}

function row($, separator) {
  const next = seq(separator, optional($.cell));
  return choice($.cell, seq(optional($.cell), repeat1(next)));
}

function rows($, row) {
  const next = seq($._row_end, optional(row));
  return choice(row, seq(optional(row), repeat1(next)));
}

export default grammar({
  name: "mathjax",
  extras: ($) => [new RegExp(`${characterClass(spaces)}+`, "u"), $.comment],
  externals: ($) => [
    $._special_symbol,
    ...Object.keys(starts)
      .filter((key) => key !== "_backslash")
      .map((token) => $[token]),
    $._raw_symbol,
    $._unknown_symbol,
    $._text_symbol,
    $._spacing_symbol,
    $._math_symbol,
    $._accent_symbol,
    $._symbol_name,
    $._double_bar,
    $._shared_escape,
    $._brace_escape,
    $._special_name,
    $._target_name,
    $._final_backslash,
    $._template_backslash,
    $._end_of_input,
    $._ignored_space,
    $._empty_comment,
    $._comment_open,
    $.comment_text,
    $._argument_percent,
    $._group_open,
    $._argument_open,
    $._dollar_open,
    $._option_open,
    $._parenthesis_open,
    $._root_start,
    $._relation_start,
    $._cell_start,
    $._left_open,
    $._right_open,
    $._up_open,
    $._down_open,
    $._sequent_open,
    $._cell_word,
    $._group_close,
    $._implicit_close,
    $._range_close,
    $._literal_open,
    $._literal_close,
    $._arrow_start,
    $._placement_open,
    $._digit,
    $._prime,
    $._leading_dot,
    $._trailing_dot,
    $._thousands_open,
    $.value_text,
    $._option_text,
    $.text,
    $._cell_text,
    $._verb_open,
    $.verbatim_text,
    $._verb_close,
    $.character,
    $.letter,
    $._text_word,
    $._word,
    ...wordStarts.map(([key]) => $[`_word_${key}`]),
    $._unexpected,
  ],
  rules: {
    formula: ($) => body($, run($)),
    group: ($) => braces($, $._group_open, body($)),
    letter: () => /[A-Za-z]/,
    symbol: () => /[!"$()*+,\-./:;<=>?@\x5b`~]/,
    _bracket_close: () => /\]/,
    _bar: () => /\|/,
    _backslash: () => /\\/,
    _row_break: () => /\\\\/,
    control_sequence: ($) =>
      choice(
        control($, $._command_start, $._word),
        control($, $._unknown_symbol, $._symbol_name),
      ),
    text_font: ($) => control($, $._command_start, $._word_textFont),
    text_control: ($) =>
      choice(
        control($, $._command_start, $._text_word),
        control($, $._text_symbol, $._symbol_name),
      ),
    raw_control: ($) =>
      choice(
        control($, $._backslash, adjacent(/[A-Za-z]+/)),
        control($, $._raw_symbol, $._symbol_name),
      ),
    spacing_symbol: ($) => control($, $._spacing_symbol, $._symbol_name),
    math_symbol: ($) => control($, $._math_symbol, $._symbol_name),
    accent_symbol: ($) => control($, $._accent_symbol, $._symbol_name),
    separator_control: ($) =>
      control(
        $,
        $._range_close,
        token.immediate(prec(-1, choice("of", "over", "fCenter"))),
      ),
    digits: () => /[0-9]+/,
    _item: ($) =>
      choice(
        ...atoms($),
        $.number,
        alias($.control_operator, $.builtin),
        ...blocks($),
      ),
    _style_declaration: ($) =>
      choice(
        alias(choice($.control_style, $.control_textSize), $.builtin),
        alias($.color_command, $.attribute_command),
      ),
    _plain_declaration: ($) =>
      choice(
        $._annotation,
        alias($.control_textFont, $.builtin),
        alias($.fill_command, $.alignment_command),
        ...definitions($),
      ),
    _annotation: ($) =>
      choice(
        alias($.control_notag, $.builtin),
        alias($.control_fCenter, $.builtin),
        alias($.label_command, $.reference),
        alias($.arrow_length_command, $.dimension_command),
      ),
    _element: ($) =>
      choice(
        $._item,
        $.scripted_expression,
        seq(
          choice(
            $._style_declaration,
            $.proof_command,
            alias(choice($.control_scriptless, $.control_nonscript), $.builtin),
            alias($.open_command, $.command),
            alias($.open_raise_command, $.dimension_command),
          ),
          optional(leadingScripts($)),
        ),
        seq(
          $._plain_declaration,
          optional(
            choice(
              leadingScripts($),
              alias($._limited_scripts, $.scripted_expression),
            ),
          ),
        ),
      ),
    _elements: ($) => prec.left(repeat1($._element)),
    _run: ($) => run($),
    _infix_part: ($) => prec.left(seq($.infix, optional($._run))),
    _line_end: ($) =>
      seq(
        optional($._infix_part),
        choice($.line_break, alias($.scripted_break, $.scripted_expression)),
      ),
    _argument: ($) =>
      choice(
        alias($.argument_group, $.group),
        ...bareArguments($),
        alias($.bare_line_break, $.line_break),
      ),
    argument_group: ($) => braces($, $._argument_open, body($)),
    percent: ($) => alias($._argument_percent, "%"),
    bare_primes: ($) => alias($._prime, $.primes),
    bare_infix: ($) => choice(name($, "over"), name($, "atop")),
    bare_line_break: ($) =>
      alias(choice($._row_break, $.control_newline), $.row_separator),
    optional_argument: ($) => range($, $._option_open, "[", body($), "]"),
    _lower_script: ($) => seq($.subscript, repeat($.limit_modifier)),
    _upper_script: ($) =>
      choice(
        repeat1($._primes),
        seq(repeat($._primes), $.superscript, repeat($.limit_modifier)),
      ),
    _primes: ($) => seq($.primes, optional($._ignored_space)),
    _scripts: ($) =>
      choice(
        seq($._lower_script, optional($._upper_script)),
        seq($._upper_script, optional($._lower_script)),
      ),
    scripted_expression: ($) => scripted($, $._item),
    scripted_break: ($) => scripted($, $.line_break),
    leading_script: ($) =>
      prec.right(
        choice(
          repeat1($._primes),
          seq(repeat($._primes), choice($.subscript, $.superscript)),
        ),
      ),
    _limited_scripts: ($) =>
      seq(repeat1($.limit_modifier), optional($._scripts)),
    subscript: ($) => script($, $._subscript_head),
    superscript: ($) => script($, $._superscript_head),
    _subscript_head: ($) => seq("_", optional($._ignored_space)),
    _superscript_head: ($) => seq("^", optional($._ignored_space)),
    _script_prefix: ($) =>
      repeat1(
        choice(
          $._annotation,
          $.limit_modifier,
          alias($.leading_comment, $.comment),
        ),
      ),
    _script_argument: ($) =>
      choice(...atoms($), digit($), alias($._leading_decimal, $.number)),
    _detached_argument: ($) => choice(...atoms($), $.number),
    primes: () => /['’]+/,
    limit_modifier: ($) => name($, "limits"),
    infix: ($) =>
      choice(name($, "over"), name($, "atop"), ...measuredInfixes($)),
    measured_infix: ($) => choice(...measuredInfixes($)),
    fraction: ($) =>
      seq(
        $._fraction_head,
        field("numerator", $._argument),
        field("denominator", $._argument),
      ),
    _fraction_head: ($) =>
      choice(
        name($, "frac"),
        name($, "fraction"),
        seq(name($, "cfrac"), option($)),
        seq(
          name($, "genfrac"),
          field("left", $._delimiter_argument),
          field("right", $._delimiter_argument),
          value($, "thickness"),
          value($, "style"),
        ),
      ),
    radical: ($) =>
      seq(
        name($, "sqrt"),
        optional(field("index", $.optional_argument)),
        field(
          "radicand",
          choice($._argument, alias($.radicand_fraction, $.fraction)),
        ),
      ),
    radicand_fraction: ($) =>
      seq(
        name($, "frac"),
        field("numerator", $._argument),
        field("denominator", $._argument),
      ),
    indexed_root: ($) => seq($._root_head, field("radicand", $._argument)),
    _root_head: ($) => wordArgument($, "root", $._root_start),
    relation: ($) => seq($._relation_head, field("base", $._argument)),
    _relation_head: ($) => wordArgument($, "buildrel", $._relation_start),
    command: ($) =>
      choice(
        seq($._command_head, field("argument", $._argument)),
        seq(name($, "mod"), field("argument", $._modulus)),
      ),
    _modulus: ($) =>
      choice(
        $._argument,
        ...constructs($),
        ...blocks($),
        ...definitions($),
        alias($.color_command, $.attribute_command),
        alias($.label_command, $.reference),
        alias($.arrow_length_command, $.dimension_command),
        alias($.fill_command, $.alignment_command),
        alias($.open_command, $.command),
        alias($.open_raise_command, $.dimension_command),
        alias($.measured_infix, $.infix),
        $.proof_command,
      ),
    _command_head: ($) => {
      const argument = field("argument", $._argument);
      return choice(
        name($, "unary"),
        name($, "textUnary"),
        seq(choice(name($, "smash"), name($, "cancel")), option($)),
        seq(name($, "cancelto"), option($), argument),
        seq(name($, "arrow"), optional(field("option", $.optional_argument))),
        seq(
          name($, "skew"),
          argument,
          field("accent", $._replacement_argument),
        ),
        seq(choice(name($, "binary"), name($, "ketbra")), argument),
        seq(name($, "ternary"), argument, argument),
        seq(name($, "mathchoice"), argument, argument, argument),
      );
    },
    operator_command: ($) =>
      choice(
        seq(
          choice(
            name($, "mathop"),
            seq(name($, "operatorname"), optional("*")),
          ),
          field("argument", $._argument),
        ),
        seq($._braket_head, $._following_item),
        seq(
          name($, "autoBraket"),
          optional($._ignored_space),
          field("argument", alias($.braket_group, $.group)),
        ),
        seq(
          name($, "autoSet"),
          optional($._ignored_space),
          field("argument", alias($.set_group, $.group)),
        ),
      ),
    _braket_head: ($) =>
      prec(
        -1,
        seq(
          choice(name($, "braket"), name($, "autoBraket"), name($, "autoSet")),
          optional($._ignored_space),
        ),
      ),
    open_command: ($) => seq($._braket_head, $._open_item),
    braket_group: ($) =>
      seq($._braket_group_head, field("closing", alias($._group_close, "}"))),
    _braket_group_head: ($) =>
      seq(
        field("opening", alias($._group_open, "{")),
        body($),
        repeat(seq($._separator, body($))),
      ),
    set_group: ($) =>
      seq($._set_group_head, field("closing", alias($._group_close, "}"))),
    _set_group_head: ($) =>
      seq(
        field("opening", alias($._group_open, "{")),
        body($),
        optional(seq($._separator, body($))),
      ),
    _separator: ($) =>
      prec(1, choice(alias($._bar, $.symbol), alias($._double_bar, $.builtin))),
    _following_item: ($) =>
      choice(
        field(
          "argument",
          choice(
            $._item,
            alias($.control_scriptless, $.builtin),
            alias($.leading_script, $.scripted_expression),
            $.line_break,
          ),
        ),
        seq($._passing_declaration, $._following_item),
      ),
    _open_item: ($) =>
      choice(
        field(
          "argument",
          choice(
            $.infix,
            $._style_declaration,
            alias($.open_command, $.command),
            alias($.open_raise_command, $.dimension_command),
          ),
        ),
        seq($._passing_declaration, $._open_item),
      ),
    _passing_declaration: ($) =>
      choice(
        $._plain_declaration,
        $.proof_command,
        alias($.control_nonscript, $.builtin),
      ),
    delimited_expression: ($) =>
      seq($._delimited_head, field("closing", $.right_delimiter)),
    _delimited_head: ($) =>
      seq(
        field("opening", $.left_delimiter),
        body($),
        repeat(seq($.middle_delimiter, body($))),
      ),
    left_delimiter: ($) => seq(name($, "left"), $._delimiter),
    middle_delimiter: ($) => seq(name($, "middle"), $._delimiter),
    right_delimiter: ($) => seq(name($, "right"), $._delimiter),
    sized_delimiter: ($) =>
      seq(name($, "big"), choice($._delimiter, $.delimiter_group)),
    _delimiter: ($) =>
      choice(
        alias(
          choice(
            /[().<>/|\x5b\]]/,
            $._double_bar,
            $._brace_escape,
            $.control_delimiter,
            $.control_textDelimiter,
          ),
          $.delimiter,
        ),
        $.control_sequence,
      ),
    delimiter_group: ($) => enclosed("{", $._delimiter, "}"),
    empty_delimiter_group: () => enclosed("{", blank(), "}"),
    _delimiter_argument: ($) =>
      choice(
        $._delimiter,
        $.delimiter_group,
        alias($.empty_delimiter_group, $.delimiter_group),
      ),
    macro_definition: ($) =>
      choice(
        seq($._def_head, field("replacement", $.replacement_group)),
        seq(
          $._command_definition_head,
          field("replacement", $._replacement_argument),
        ),
      ),
    _def_head: ($) =>
      seq(name($, "def"), field("target", macroName($)), repeat($._template)),
    _command_definition_head: ($) =>
      choice(
        seq(
          name($, "newcommand"),
          field("target", $._macro_target),
          optional($._arity),
        ),
        seq(
          name($, "DeclareMathOperator"),
          optional("*"),
          field("target", $._macro_target),
        ),
      ),
    _template: ($) =>
      choice(
        $.parameter,
        $.letter,
        rawDigit($),
        alias($.raw_control, $.control_sequence),
        alias(
          choice(
            /[!"$&'’()*+,\-./:;<=>?@^_`|~]/,
            $._template_backslash,
            "[",
            $._bracket_close,
            $._literal_close,
            $._special_symbol,
            $._argument_percent,
          ),
          $.symbol,
        ),
      ),
    alias_definition: ($) =>
      seq(
        $._alias_definition_head,
        choice(field("value", $._alias_value), $._end_of_input),
      ),
    _alias_definition_head: ($) =>
      seq(name($, "let"), field("target", macroName($)), optional("=")),
    _alias_value: ($) =>
      choice(
        rawAtom($),
        alias(
          choice(
            $._literal_open,
            $._literal_close,
            $._bracket_close,
            "#",
            $._argument_percent,
          ),
          $.symbol,
        ),
      ),
    environment_definition: ($) =>
      seq(
        $._environment_definition_head,
        field("end", $._replacement_argument),
      ),
    _environment_definition_head: ($) =>
      seq(
        name($, "newenvironment"),
        field(
          "target",
          choice(
            alias($.target_name, $.environment_name),
            $._bare_environment_name,
            rawControl($, $.identifier),
          ),
        ),
        optional($._arity),
        field("begin", $._replacement_argument),
      ),
    column_definition: ($) =>
      seq(
        $._column_definition_head,
        field("replacement", $._replacement_argument),
      ),
    _column_definition_head: ($) =>
      seq(
        name($, "newcolumntype"),
        value($, "target"),
        optional(field("count", $.argument_count)),
      ),
    arrow_definition: ($) =>
      seq(
        $._arrow_definition_head,
        choice(
          field("code", alias($._digit_code, $.character_code)),
          seq(
            "{",
            field("code", alias($._arrow_code, $.character_code)),
            adjacent("}"),
          ),
        ),
      ),
    _arrow_definition_head: ($) =>
      seq(
        name($, "Newextarrow"),
        field(
          "target",
          choice(macroName($), alias($.control_group, $.name_group)),
        ),
        field("padding", $.padding_group),
      ),
    padding_group: ($) =>
      enclosed(
        "{",
        seq($._immediate_digits, adjacent(","), $._immediate_digits),
        adjacent("}"),
      ),
    _arrow_code: ($) =>
      choice(
        $._immediate_digits,
        seq(
          choice(token.immediate("0x"), token.immediate("0X")),
          alias(adjacent(/[0-9a-fA-F]+/), $.digits),
        ),
      ),
    _macro_target: ($) =>
      choice($.name_group, macroName($), rawCharacter($, $.macro_name)),
    name_group: ($) =>
      enclosed(
        "{",
        choice(
          macroName($),
          alias(
            choice(
              /[a-zA-Z]+|[!-$&-@\x5b\]-`|~’]/,
              $._special_symbol,
              $._argument_percent,
            ),
            $.macro_name,
          ),
        ),
        "}",
      ),
    control_group: ($) => enclosed("{", macroName($), "}"),
    _arity: ($) =>
      seq(
        field("count", $.argument_count),
        optional(field("default", $.default_argument)),
      ),
    argument_count: ($) => brackets($, optionOpening(), $.digits),
    default_argument: ($) => range($, $._option_open, "[", replacement($), "]"),
    parameter: ($) => seq("#", alias(token.immediate(/[1-9]/), $.digits)),
    parameter_reference: ($) =>
      seq("#", alias(token.immediate(/[1-9]/), $.digits)),
    replacement_group: ($) => braces($, $._argument_open, replacement($)),
    inner_replacement: ($) => innerGroup($, replacement($)),
    _replacement: ($) =>
      choice(
        $.parameter_reference,
        alias($.inner_replacement, $.replacement_group),
        rawAtom($),
        alias("#", $.symbol),
      ),
    _replacement_argument: ($) =>
      choice(
        $.replacement_group,
        rawAtom($),
        alias(choice($._bracket_close, "#"), $.symbol),
        alias($.percent, $.comment),
      ),
    text_command: ($) =>
      seq($._text_command_head, field("argument", $._text_argument)),
    _text_command_head: ($) =>
      choice(
        name($, "text"),
        name($, "textBox"),
        name($, "textStyle"),
        seq(
          name($, "makebox"),
          optional(seq(field("option", $.value_option), option($))),
        ),
      ),
    tag_command: ($) => seq($._tag_head, field("argument", $._text_argument)),
    _tag_head: ($) => seq(name($, "tag"), optional("*")),
    _text_argument: ($) =>
      choice(
        $.text_group,
        alias(
          choice(/[!"'’()*+,\-./0-9:;<=>?@A-Z\x5b\]`a-z|~]/, $._special_symbol),
          $.text,
        ),
        textBuiltin($),
        alias($._row_break, $.text_builtin),
        textControl($),
        alias($.percent, $.comment),
      ),
    text_group: ($) => braces($, $._argument_open, textContent($)),
    inner_text: ($) => innerGroup($, textContent($)),
    _text_content: ($) =>
      choice(
        $.text,
        alias($.inner_text, $.text_group),
        $.inline_math,
        $.text_style,
        $.text_attribute,
        $.reference,
        $.character_command,
        $.dimension_command,
        textBuiltin($),
        textControl($),
      ),
    _text_element: ($) => seq(optional($._cell_word), $._text_content),
    text_style: ($) =>
      seq($._text_style_head, field("argument", $._text_argument)),
    _text_style_head: ($) =>
      choice(
        name($, "textStyle"),
        name($, "textUnary"),
        field(
          "name",
          alias(choice($.control_textOnly, $.accent_symbol), $.command_name),
        ),
        seq(name($, "smash"), option($)),
        seq(name($, "ketbra"), field("argument", $._text_argument)),
      ),
    inline_math: ($) =>
      choice(
        range($, $._dollar_open, "$", body($), "$"),
        range($, $._parenthesis_open, "\\(", body($), "\\)"),
      ),
    verbatim: ($) =>
      seq(
        $._verbatim_head,
        field("closing", alias($._verb_close, $.verb_delimiter)),
      ),
    _verbatim_head: ($) =>
      seq(
        name($, "verb"),
        field("opening", alias($._verb_open, $.verb_delimiter)),
        optional($.verbatim_text),
      ),
    environment: ($) =>
      seq(
        field("begin", alias($.control_begin, $.command_name)),
        "{",
        $._environment_pair,
        adjacent("}"),
      ),
    _environment_pair: ($) =>
      choice(
        ...Object.entries(environments).flatMap(([kind, names]) =>
          names
            .trim()
            .split(/\s+/)
            .map((environment) => {
              const identifier = alias(
                token.immediate(environment),
                $.environment_identifier,
              );
              return seq(
                field("opening", identifier),
                $[`_${kind}_environment`],
                field("closing", identifier),
              );
            }),
        ),
      ),
    ...Object.fromEntries(
      Object.entries(environmentContents).map(([kind, content]) => [
        `_${kind}_environment`,
        ($) =>
          seq(
            "}",
            content($),
            field("end", alias($.control_end, $.command_name)),
            "{",
          ),
      ]),
    ),
    _column_argument: ($) =>
      choice(alias($.column_group, $.group), columnCharacter($)),
    column_group: ($) =>
      enclosed(
        "{",
        repeat(choice(columnCharacter($), $.replacement_group)),
        "}",
      ),
    _count_argument: ($) => choice(alias($.count_group, $.group), rawDigit($)),
    count_group: ($) =>
      enclosed("{", optional($._immediate_digits), adjacent("}")),
    alignment_group: ($) =>
      enclosed(
        "{",
        upToThree(alias(adjacent(/[lcr]/), $.letter)),
        adjacent("}"),
      ),
    unknown_environment: ($) =>
      seq(
        $._unknown_environment_head,
        field("closing", $._environment_argument),
      ),
    _unknown_environment_head: ($) =>
      seq(
        field("begin", alias($.control_begin, $.command_name)),
        field("opening", $._environment_argument),
        optional($._cell_content),
        repeat(seq(choice("&", $._row_end), optional($._cell_content))),
        field("end", alias($.control_end, $.command_name)),
      ),
    _environment_argument: ($) =>
      choice($.environment_name, $._bare_environment_name),
    _bare_environment_name: ($) => rawCharacter($, $.identifier),
    environment_name: ($) => enclosed("{", optional($.identifier), "}"),
    target_name: ($) =>
      enclosed("{", optional(alias($._target_name, $.identifier)), "}"),
    identifier: ($) =>
      choice(token.immediate(/[ -\x5b\]-z|~]+/), $._special_name),
    matrix_command: ($) =>
      choice(
        seq(name($, "matrix"), braces($, $._group_open, optional($._rows))),
        seq(
          name($, "cases"),
          braces($, $._group_open, optional(rows($, $._cases_row))),
        ),
        seq(
          choice(name($, "matrix"), name($, "cases")),
          alias($.bare_row, $.row),
        ),
        seq(
          name($, "substack"),
          choice(
            braces($, $._argument_open, optional($._rows)),
            alias($.bare_argument_row, $.row),
            alias(choice($.bare_line_break, $._carriage_return), $.line_break),
          ),
        ),
      ),
    _rows: ($) => rows($, $.row),
    _row_end: ($) =>
      choice($.line_break, alias($._carriage_return, $.line_break)),
    _carriage_return: ($) => alias($.control_cr, $.row_separator),
    _cell_prefix: ($) => {
      const declaration = choice($.alignment_command, $._plain_declaration);
      return prec.right(1, seq(declaration, repeat(declaration)));
    },
    _cell_content: ($) =>
      prec.left(
        choice(
          seq($._run, optional($._infix_part)),
          $._infix_part,
          seq($._cell_prefix, optional($._run), optional($._infix_part)),
        ),
      ),
    row: ($) => row($, choice("&", $.arrow)),
    cell: ($) => $._cell_content,
    alignment_command: ($) =>
      choice(
        name($, "hline"),
        seq(name($, "breakAlign"), value($, "type"), value($, "value")),
      ),
    fill_command: ($) => name($, "hfil"),
    _cases_row: ($) =>
      choice(
        alias($._diagram_cells, $.row),
        alias($.label_row, $.row),
        // Recovery can supply only one of two missing closers.
        seq(alias($.text_row, $.row), optional($._range_close)),
      ),
    label_row: ($) =>
      seq(optional($._diagram_cells), "&", alias($.label_cell, $.cell)),
    text_row: ($) =>
      seq(
        optional($._diagram_cells),
        "&",
        $._cell_start,
        optional(alias($.text_cell, $.cell)),
      ),
    _diagram_cells: ($) => row($, $.arrow),
    text_cell: ($) =>
      seq(
        choice(alias($._cell_text, $.text), $._text_element),
        repeat($._text_element),
      ),
    label_cell: ($) =>
      seq(
        choice(
          alias($.text_label, $.text_command),
          alias($.scripted_label, $.scripted_expression),
        ),
        repeat($._element),
        optional($._infix_part),
      ),
    label_name: ($) => control($, $._backslash, $._word_text),
    text_label: ($) =>
      seq(
        field("name", alias($.label_name, $.command_name)),
        field("argument", $._text_argument),
      ),
    scripted_label: ($) => scripted($, alias($.text_label, $.text_command)),
    bare_row: ($) => choice("&", alias($.bare_cell, $.cell)),
    bare_cell: ($) =>
      choice(
        $.letter,
        digit($),
        symbol($),
        alias($.percent, $.comment),
        alias($.bare_primes, $.scripted_expression),
      ),
    bare_argument_row: ($) => choice("&", alias($.bare_argument_cell, $.cell)),
    bare_argument_cell: ($) =>
      choice(...bareArguments($), alias($.bare_alignment, $.alignment_command)),
    bare_alignment: ($) => choice(name($, "hline"), name($, "hfil")),
    arrow: ($) =>
      seq(
        $._arrow_head,
        choice(
          labelledArrow($, $._left_open, "<"),
          labelledArrow($, $._right_open, ">"),
          labelledArrow($, $._up_open, "A"),
          labelledArrow($, $._down_open, "V"),
          "=",
          alias($._bar, "|"),
          ".",
          alias($._leading_dot, "."),
        ),
      ),
    _arrow_head: ($) =>
      prec(1, seq(alias($._arrow_start, "@"), optional($._ignored_space))),
    arrow_label: ($) =>
      choice(
        seq($._run, repeat(nextLine($)), optional($._infix_part)),
        seq(repeat1(nextLine($)), optional($._infix_part)),
        $._infix_part,
      ),
    line_break: ($) =>
      choice(
        alias($.control_newline, $.row_separator),
        seq(
          alias($._row_break, $.row_separator),
          optional(token.immediate("*")),
          optional(field("option", alias($.break_option, $.optional_argument))),
        ),
      ),
    break_option: ($) => brackets($, token.immediate("["), $.dimension),
    dimension_option: ($) => brackets($, optionOpening(), $.dimension),
    toggle: ($) =>
      seq(
        $._toggle_head,
        field("end", alias($.control_endtoggle, $.command_name)),
      ),
    _toggle_head: ($) =>
      seq(name($, "toggle"), repeat(field("argument", $._argument))),
    reference: ($) => seq(name($, "ref"), value($, "argument")),
    label_command: ($) => seq(name($, "label"), value($, "argument")),
    require_command: ($) => seq(name($, "require"), value($, "argument")),
    chemical_expression: ($) => seq(name($, "ce"), value($, "argument")),
    value_group: ($) =>
      enclosed(
        "{",
        repeat(
          choice(
            $.value_text,
            rawControl($, $.control_sequence),
            $.value_group,
          ),
        ),
        "}",
      ),
    placement: ($) =>
      enclosed(
        alias($._placement_open, "["),
        optional(alias(adjacent(/[tcb]/), $.value_text)),
        adjacent("]"),
      ),
    value_option: ($) =>
      enclosed(
        optionOpening(),
        repeat(
          choice(
            alias($._option_text, $.value_text),
            rawControl($, $.control_sequence),
            $.value_group,
          ),
        ),
        alias($._bracket_close, "]"),
      ),
    _value_argument: ($) =>
      choice(
        $.value_group,
        rawCharacter($, $.value_text),
        rawControl($, $.control_sequence),
      ),
    attribute_command: ($) =>
      choice(
        seq($._decoration_head, field("argument", $._argument)),
        seq($._color_box_head, field("argument", $._text_argument)),
        seq(
          name($, "texttip"),
          field("argument", $._argument),
          field("tip", $._text_argument),
        ),
        seq($._token_head, value($, "value")),
      ),
    _decoration_head: ($) =>
      choice(
        seq(name($, "bbox"), option($)),
        seq(name($, "enclose"), value($, "notation"), option($)),
        $._attribute_head,
      ),
    _attribute_head: ($) =>
      choice(
        seq(name($, "textcolor"), option($), value($, "value")),
        seq(name($, "attribute"), value($, "value")),
      ),
    _color_box_head: ($) =>
      choice(
        seq(name($, "colorbox"), option($), value($, "color")),
        seq(
          name($, "fcolorbox"),
          option($),
          value($, "frame"),
          option($),
          value($, "color"),
        ),
      ),
    _token_head: ($) => seq(name($, "mmlToken"), value($, "type"), option($)),
    color_command: ($) => seq($._color_head, value($, "value")),
    _color_head: ($) => seq(name($, "color"), option($)),
    color_definition: ($) =>
      seq(
        name($, "definecolor"),
        value($, "target"),
        value($, "model"),
        value($, "value"),
      ),
    text_attribute: ($) =>
      choice(
        seq(choice($._color_head, $._token_head), value($, "value")),
        seq(
          choice($._attribute_head, $._color_box_head),
          field("argument", $._text_argument),
        ),
      ),
    proof_command: ($) =>
      choice(
        name($, "proofStyle"),
        seq(name($, "proofText"), field("argument", $._text_argument)),
        seq(
          name($, "proofSequent"),
          field("argument", alias($.sequent, $.inline_math)),
        ),
      ),
    sequent: ($) =>
      seq($._sequent_head, field("closing", alias($._range_close, "$"))),
    _sequent_head: ($) =>
      seq(
        field("opening", alias($._sequent_open, "$")),
        body($),
        field("separator", alias($.separator_control, $.command_name)),
        body($),
      ),
    dimension: ($) => seq($._dimension_number, $.unit),
    _dimension_number: ($) =>
      choice(
        alias($._magnitude, $.number),
        seq(choice("+", "-"), alias($._signed_magnitude, $.number)),
      ),
    _magnitude: ($) =>
      choice(
        seq($.digits, optional($._decimals)),
        seq(choice(".", ","), $._immediate_digits),
      ),
    _signed_magnitude: ($) =>
      choice(
        seq($._immediate_digits, optional($._decimals)),
        seq($._immediate_point, $._immediate_digits),
      ),
    _decimals: ($) => seq($._immediate_point, optional($._immediate_digits)),
    _immediate_point: () => choice(adjacent("."), adjacent(",")),
    _immediate_digits: ($) => alias(token.immediate(/[0-9]+/), $.digits),
    unit: () => /em|ex|pt|pc|in|cm|mm|mu|px/,
    _length: ($) =>
      choice(
        field("length", $.dimension),
        seq("{", field("length", $.dimension), "}"),
      ),
    dimension_command: ($) => seq($._dimension_head, $._length),
    _dimension_head: ($) =>
      choice(
        name($, "spacing"),
        seq(name($, "rule"), option($), $._length),
        seq(name($, "ruleWithDepth"), $._length, $._length),
      ),
    width_command: ($) => seq($._width_head, $._length),
    _width_head: ($) => seq(name($, "hsize"), optional("=")),
    arrow_length_command: ($) => seq(name($, "arrowLength"), $._length),
    paragraph_command: ($) =>
      seq($._paragraph_head, field("argument", $._text_argument)),
    _paragraph_head: ($) => seq(name($, "parbox"), option($), $._length),
    raise_command: ($) => seq($._raise_head, $._following_item),
    open_raise_command: ($) => seq($._raise_head, $._open_item),
    _raise_head: ($) => seq(name($, "raise"), $._length),
    character_command: ($) =>
      choice(
        seq(name($, "char"), field("code", $.character_code)),
        seq(
          $._unicode_head,
          field("code", alias($._digit_code, $.character_code)),
        ),
        seq(
          name($, "U"),
          field("code", alias($._scalar_digit_code, $.character_code)),
        ),
        seq($._braced_code_head, "}"),
      ),
    _unicode_head: ($) =>
      seq(
        name($, "unicode"),
        optional(seq(field("option", $.value_option), option($))),
      ),
    _braced_code_head: ($) =>
      choice(
        seq(
          $._unicode_head,
          "{",
          field("code", alias($._unicode_code, $.character_code)),
        ),
        seq(
          name($, "U"),
          "{",
          field("code", alias($._scalar_code, $.character_code)),
        ),
      ),
    character_code: ($) =>
      choice(
        $.digits,
        seq('"', alias(adjacent(/[0-9A-F]+/), $.digits)),
        seq("'", alias(adjacent(/[0-7]+/), $.digits)),
        seq("`", choice($.character, alias($._row_break, $.character))),
      ),
    _digit_code: ($) => rawDigit($),
    _scalar_digit_code: ($) => alias(/[0-9A-F]/, $.digits),
    _scalar_code: ($) => alias(/[0-9A-F]{1,6}/, $.digits),
    _unicode_code: ($) =>
      choice(
        $.digits,
        seq(
          choice(alias(/x/, "x"), "0x"),
          alias(adjacent(/[0-9a-fA-F]+/), $.digits),
        ),
      ),
    ...wordRules,
    number: ($) =>
      choice(
        $._integer,
        seq(
          $._integer,
          alias($._trailing_dot, "."),
          optional($._immediate_digits),
        ),
        $._leading_decimal,
      ),
    _integer: ($) => choice($.digits, seq($._integer, $._thousands)),
    _leading_decimal: ($) =>
      seq(alias($._leading_dot, "."), $._immediate_digits),
    _thousands: ($) =>
      seq(
        alias($._thousands_open, "{"),
        ",",
        "}",
        alias(adjacent(/[0-9]{3}/), $.digits),
      ),
    comment: ($) => comment($),
    leading_comment: ($) => comment($),
  },
});
