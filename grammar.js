import { spaces } from "./unicode/characters.js";
import { characterClass } from "./unicode/ranges.js";

const textSymbols =
  "AA bmod dagger ddagger enspace ldots mathstrut negthinspace qquad quad S thinspace vdots";

const textDelimiters = `
arrowvert Arrowvert bracevert downarrow Downarrow langle lbrace lbrack lceil
lfloor lgroup llcorner lmoustache lrcorner lvert lVert rangle rbrace rbrack
rceil rfloor rgroup rmoustache rvert rVert ulcorner uparrow Uparrow updownarrow
Updownarrow urcorner vert Vert
`;

const textSizes =
  "footnotesize huge Huge HUGE large Large LARGE normalsize scriptsize small Small SMALL tiny Tiny";

const operators = `
arccos arcsin arctan arg cos cosh cot coth csc deg dim exp hom ker lg ln log
sec sin sinh tan tanh varinjlim varliminf varlimsup varprojlim
`;

const symbols = `
aleph allowbreak alpha amalg And angle approx approxeq ast asymp backepsilon
backprime backsim backsimeq barwedge Bbbk because beta beth between bigcap
bigcirc bigcup bigodot bigoplus bigotimes bigsqcup bigstar bigtriangledown
bigtriangleup biguplus bigvee bigwedge blacklozenge blacksquare blacktriangle
blacktriangledown blacktriangleleft blacktriangleright bot bowtie Box boxdot
boxminus boxplus boxtimes break bullet Bumpeq bumpeq Cap cap cdot cdotp cdots
centerdot checkmark chi circ circeq circlearrowleft circlearrowright circledast
circledcirc circleddash circledR circledS clubsuit colon complement cong coprod
Cup cup curlyeqprec curlyeqsucc curlyvee curlywedge curvearrowleft
curvearrowright daleth dashleftarrow dashrightarrow dashv ddots Delta delta det
diagdown diagup Diamond diamond diamondsuit digamma div divideontimes Doteq
doteq doteqdot dotplus dotsb dotsc dotsi dotsm dotso doublebarwedge doublecap
doublecup downdownarrows downharpoonleft downharpoonright ell emptyset epsilon
eqcirc eqsim eqslantgtr eqslantless equiv eta eth exists fallingdotseq Finv flat
forall frown Game Gamma gamma gcd ge geq geqq geqslant gets gg ggg gggtr gimel
gnapprox gneq gneqq gnsim gtrapprox gtrdot gtreqless gtreqqless gtrless gtrsim
gvertneqq hbar heartsuit hookleftarrow hookrightarrow hslash iddots idotsint iff
iiiint iiint iint Im imath impliedby implies in inf infty injlim int intercal
intop iota jmath Join kappa Lambda lambda land LaTeX ldotp le leadsto Leftarrow
leftarrow leftarrowtail leftharpoondown leftharpoonup leftleftarrows
Leftrightarrow leftrightarrow leftrightarrows leftrightharpoons
leftrightsquigarrow leftthreetimes leq leqq leqslant lessapprox lessdot
lesseqgtr lesseqqgtr lessgtr lesssim lhd lim liminf limsup ll Lleftarrow lll
llless lnapprox lneq lneqq lnot lnsim Longleftarrow longleftarrow
Longleftrightarrow longleftrightarrow longmapsto Longrightarrow longrightarrow
looparrowleft looparrowright lor lozenge Lsh ltimes lvertneqq maltese mapsto max
measuredangle mhchemBondDTD mhchemBondTD mhchemBondTDD mhchemleftarrow
mhchemleftrightarrow mhchemlongleftarrow mhchemlongleftrightarrow
mhchemlongleftrightarrows mhchemlongLeftrightharpoons mhchemlongrightarrow
mhchemlongRightleftharpoons mhchemlongrightleftharpoons mhchemrightarrow mho mid
min models mp mu multimap nabla natural ncong ne nearrow neg negmedspace
negthickspace neq nexists ngeq ngeqq ngeqslant ngtr ni nLeftarrow nleftarrow
nLeftrightarrow nleftrightarrow nleq nleqq nleqslant nless nmid nobreakspace
notChar notin nparallel nprec npreceq nRightarrow nrightarrow nshortmid
nshortparallel nsim nsubseteq nsubseteqq nsucc nsucceq nsupseteq nsupseteqq
ntriangleleft ntrianglelefteq ntriangleright ntrianglerighteq nu nVDash nVdash
nvDash nvdash nwarrow odot oiiint oiint oint ointop Omega omega omicron ominus
oplus oslash otimes owns parallel partial perp Phi phi Pi pi pitchfork pm Pr
prec precapprox preccurlyeq preceq precnapprox precneqq precnsim precsim prime
prod projlim propto Psi psi Re restriction rhd rho Rightarrow rightarrow
rightarrowtail rightharpoondown rightharpoonup rightleftarrows rightleftharpoons
rightrightarrows rightsquigarrow rightthreetimes risingdotseq Rrightarrow Rsh
rtimes searrow setminus sharp shortmid shortparallel Sigma sigma sim simeq
smallfrown smallint smallsetminus smallsmile smile space spadesuit
sphericalangle sqcap sqcup sqsubset sqsubseteq sqsupset sqsupseteq square star
strut Subset subset subseteq subseteqq subsetneq subsetneqq succ succapprox
succcurlyeq succeq succnapprox succneqq succnsim succsim sum sup Supset supset
supseteq supseteqq supsetneq supsetneqq surd swarrow tau TeX therefore Theta
theta thickapprox thicksim times to top triangle triangledown triangleleft
trianglelefteq triangleq triangleright trianglerighteq tripledash
twoheadleftarrow twoheadrightarrow unlhd unrhd upharpoonleft upharpoonright
uplus Upsilon upsilon upuparrows varDelta varepsilon varGamma varkappa varLambda
varnothing varOmega varPhi varphi varPi varpi varpropto varPsi varrho varSigma
varsigma varsubsetneq varsubsetneqq varsupsetneq varsupsetneqq varTheta vartheta
vartriangle vartriangleleft vartriangleright varUpsilon varXi Vdash vDash vdash
vee veebar Vvdash wedge wp wr Xi xi yen zeta
`;

const unary = `
acute bar boldsymbol boxed Bra breve check ddddot dddot ddot dot grave hat Ket
leftroot mathbb mathbf mathbfcal mathbffrak mathbfit mathbfscr mathbfsf mathbfsfit
mathbfsfup mathbfup mathbin mathcal mathclose mathfrak mathinner mathit
mathnormal mathopen mathord mathpunct mathrel mathring mathrm mathscr mathsf
mathsfit mathsfup mathtt mathup mod overbrace overleftarrow overleftrightarrow
overline overparen overrightarrow pmod pod symbb symbf symbfcal symbffrak
symbfit symbfscr symbfsf symbfsfit symbfsfup symbfup symcal symfrak symit
symnormal symrm symscr symsf symsfit symsfup symtt symup tilde underbrace
underleftarrow underleftrightarrow underparen underrightarrow uproot vbox vcenter vec
vtop widehat widetilde
`;

const commandWords = {
  textSymbol: textSymbols,
  textDelimiter: textDelimiters,
  textFont: "bf cal it mit oldstyle rm sf tt",
  textSize: textSizes,
  delimiter: "backslash gt lt",
  style: "displaystyle not scriptscriptstyle scriptstyle textstyle",
  nonscript: "nonscript",
  notag: "nonumber notag",
  scriptless: "badbreak dots goodbreak nobreak",
  operator: operators,
  symbol: symbols,
  genfrac: "genfrac",
  frac: "frac",
  fraction: "binom dbinom dfrac tbinom tfrac",
  cfrac: "cfrac",
  sqrt: "sqrt",
  over: "over",
  atop: "atop brace brack choose",
  above: "above",
  overwithdelims: "atopwithdelims overwithdelims",
  abovewithdelims: "abovewithdelims",
  unary,
  textUnary: `
Bbb bra frak hphantom ket llap phantom pmb rlap underline vphantom
`,
  smash: "smash",
  cancel: "bcancel cancel xcancel",
  cancelto: "cancelto",
  arrow: `
mhchemxleftarrow mhchemxleftrightarrow mhchemxleftrightarrows
mhchemxLeftrightharpoons mhchemxrightarrow mhchemxrightleftharpoons
mhchemxRightleftharpoons xleftarrow xlongequal xmapsto xrightarrow xtofrom
xtwoheadleftarrow xtwoheadrightarrow
`,
  skew: "skew",
  binary: "Ketbra mathtip overset stackbin stackrel underset",
  ketbra: "ketbra",
  ternary: "overunderset sideset",
  mathchoice: "mathchoice",
  mathop: "mathop",
  operatorname: "operatorname",
  braket: "braket set",
  Braket: "Braket",
  Set: "Set",
  left: "left",
  right: "right",
  middle: "middle",
  big: `
big Big bigg Bigg biggl Biggl biggm Biggm biggr Biggr bigl Bigl bigm Bigm bigr
Bigr
`,
  def: "def",
  newcommand: "newcommand renewcommand",
  DeclareMathOperator: "DeclareMathOperator",
  let: "let",
  newenvironment: "newenvironment renewenvironment",
  newcolumntype: "newcolumntype",
  Newextarrow: "Newextarrow",
  text: "text",
  textBox: "fbox hbox mbox",
  textStyle: "textbf textit textnormal textrm textsf texttt textup",
  tag: "tag",
  makebox: "framebox makebox",
  parbox: "parbox",
  verb: "verb",
  matrix: "array displaylines eqalign eqalignno leqalignno matrix pmatrix",
  cases: "cases",
  substack: "substack",
  hline: "hdashline hline shoveleft shoveright",
  breakAlign: "breakAlign",
  hfil: "hfil hfill hfilll",
  limits: "limits nolimits",
  root: "root",
  buildrel: "buildrel",
  ref: "eqref ref",
  label: "label",
  require: "require",
  ce: "ce pu",
  bbox: "bbox",
  enclose: "enclose",
  color: "color",
  textcolor: "textcolor",
  attribute: "class cssId data href style",
  definecolor: "definecolor",
  colorbox: "colorbox",
  fcolorbox: "fcolorbox",
  texttip: "texttip",
  mmlToken: "mmlToken",
  toggle: "toggle",
  proofStyle: `
alwaysDashedLine alwaysNoLine alwaysRootAtBottom alwaysRootAtTop
alwaysSingleLine alwaysSolidLine dashedLine noLine rootAtBottom rootAtTop
singleLine solidLine
`,
  proofText: `
AXC AxiomC BIC BinaryInfC LeftLabel LL QuaternaryInfC QuinaryInfC RightLabel
RL TIC TrinaryInfC UIC UnaryInfC
`,
  proofSequent: "Axiom BinaryInf QuaternaryInf QuinaryInf TrinaryInf UnaryInf",
  spacing: "hskip hspace kern mkern mskip mspace",
  arrowLength: "minCDarrowheight minCDarrowwidth",
  hsize: "hsize",
  raise: "lower moveleft moveright raise",
  rule: "rule",
  Rule: "Rule Space",
  char: "char",
  unicode: "unicode",
  U: "U",
};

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
    const length = field(
      "option",
      alias($.dimension_option, $.optional_argument),
    );
    return seq(
      optional(seq(length, optional(seq(length, optional(length))))),
      field("argument", $._alignment_argument),
      body($),
    );
  },
};

function commandWord($, key) {
  return /\s/.test(commandWords[key]) ? $[`_name_${key}`] : `\\${key}`;
}

function name($, key) {
  return field("name", alias(commandWord($, key), $.command_name));
}

const wordRules = Object.fromEntries(
  Object.entries(commandWords)
    .filter(([, words]) => /\s/.test(words))
    .map(([key, words]) => [
      `_name_${key}`,
      () =>
        token(
          choice(
            ...words
              .trim()
              .split(/\s+/)
              .map((word) => `\\${word}`),
          ),
        ),
    ]),
);

function reservedWords($) {
  return [
    ...Object.keys(commandWords).map((key) => commandWord($, key)),
    "\\begin",
    "\\end",
    "\\cr",
    "\\newline",
    $._fCenter,
  ];
}

// Ordinary tokens win during error recovery, where every token is valid.
function adjacent(rule) {
  return token.immediate(prec(-1, rule));
}

function digit($) {
  return alias($._digit, $.digits);
}

function rawDigit($) {
  return alias(/[0-9]/, $.digits);
}

function letter($) {
  return choice($.letter, alias($.direction_letter, $.letter));
}

function symbol($) {
  return choice($.symbol, alias($.special_symbol, $.symbol));
}

function controlSequence($) {
  return choice(
    $.control_sequence,
    alias($.special_control_sequence, $.control_sequence),
  );
}

function strayToggleEnd($) {
  return alias($.stray_toggle_end, $.control_sequence);
}

function rawControl($, node) {
  return choice(
    alias(reserved("raw", $.control_sequence), node),
    alias(
      choice(
        /\\[ -@\x5b-`{-~\n\r\u00a0‘’]/,
        $._special_escape,
        $._final_backslash,
      ),
      node,
    ),
  );
}

function macroName($) {
  return rawControl($, $.macro_name);
}

function columnCharacter($) {
  return choice(
    letter($),
    rawDigit($),
    alias(/[!"$&'’()*+,\-./:;<=>?@^_`|~]/, $.symbol),
  );
}

function rawAtom($) {
  return choice(
    rawControl($, $.control_sequence),
    columnCharacter($),
    alias(choice($._bracket_open, $._special_symbol), $.symbol),
  );
}

function atoms($) {
  return [
    letter($),
    symbol($),
    $.builtin,
    controlSequence($),
    strayToggleEnd($),
    $.group,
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

function bareArguments($) {
  return [
    letter($),
    digit($),
    symbol($),
    $.builtin,
    alias(
      choice(
        $._name_operator,
        $._name_scriptless,
        $._name_style,
        $._name_notag,
        $._fCenter,
        $._name_textFont,
        $._name_textSize,
        "\\nonscript",
      ),
      $.builtin,
    ),
    controlSequence($),
    alias($.percent, $.comment),
    alias($.bare_primes, $.scripted_expression),
    alias($.bare_infix, $.infix),
  ];
}

function textControl($) {
  return choice(
    reserved("text", $.control_sequence),
    alias(choice(/\\[+\-0-9?@]/, $._special_escape), $.control_sequence),
  );
}

function leadingScripts($) {
  return alias($.leading_scripts, $.scripted_expression);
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

function wordArgument($, key, separator) {
  return seq(
    name($, key),
    $._word_argument_start,
    optional($._ignored_space),
    body($),
    field("separator", alias(separator, $.command_name)),
  );
}

function option($) {
  return optional(field("option", $.value_option));
}

function value($, role) {
  return field(role, $._value_argument);
}

function braceOpening(external) {
  return field("opening", choice("{", alias(external, "{")));
}

function braceClosing(external) {
  return field("closing", choice("}", alias(external, "}")));
}

function optionOpening() {
  return field("opening", alias(token(prec(1, "[")), "["));
}

function optionClosing($) {
  return field("closing", alias($._option_close, "]"));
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
  word: ($) => $.control_sequence,
  reserved: {
    global: ($) => reservedWords($),
    text: ($) => [...reservedWords($), $._name_textOnly],
    raw: () => [],
  },
  extras: ($) => [new RegExp(`${characterClass(spaces)}+`, "u"), $.comment],
  externals: ($) => [
    $._special_symbol,
    $._special_escape,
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
    $._argument_open,
    $._argument_close,
    $._option_close,
    $._dollar_close,
    $._parenthesis_close,
    $._word_argument_start,
    $._root_separator,
    $._relation_separator,
    $._group_open,
    $._group_close,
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
    $._unexpected,
  ],
  rules: {
    // `group` comes next so that the generator merges list states, and the basic
    // tokens follow because error recovery prefers the token defined first.
    // A hidden head holds a command up to its last child, which leaves one final
    // state per rule. Plain groups have none, because it would slow down nesting
    // and keep recovery from inserting their braces.
    formula: ($) => body($, run($)),
    group: ($) =>
      seq(braceOpening($._group_open), body($), braceClosing($._group_close)),
    letter: () => /[B-UW-Za-z]/,
    direction_letter: ($) => prec(-1, choice($._letter_a, $._letter_v)),
    symbol: () => /[!"()*+,\-./:;=?@`~]/,
    special_symbol: ($) =>
      prec(
        -1,
        choice(
          $._bracket_open,
          $._bracket_close,
          $._dollar,
          $._less,
          $._greater,
          $._bar,
          $._arrow_start,
          $._special_symbol,
        ),
      ),
    _letter_a: () => /A/,
    _letter_v: () => /V/,
    _bracket_open: () => /\x5b/,
    _bracket_close: () => /\]/,
    _dollar: () => /\$/,
    _less: () => /</,
    _greater: () => />/,
    _bar: () => /\|/,
    _double_bar: () => /\\\|/,
    _double_backslash: () => /\\\\/,
    _endtoggle: () => /\\endtoggle/,
    _fCenter: () => /\\fCenter/,
    _shared_escape: () => /\\[ !#$%&,:;>_\n\r]/,
    _brace_escape: () => /\\[{}]/,
    builtin: ($) =>
      choice(
        $._name_symbol,
        $._name_textSymbol,
        $._name_delimiter,
        $._name_textDelimiter,
        $._shared_escape,
        $._brace_escape,
        $._double_bar,
        /\\[*\u00a0]/,
        $._final_backslash,
      ),
    special_control_sequence: ($) =>
      prec(-1, choice(/\\["'‘’()+\-./0-9<=?@\x5b\]^`~]/, $._special_escape)),
    stray_toggle_end: ($) => $._endtoggle,
    stray_center: ($) => prec(-1, $._fCenter),
    digits: () => /[0-9]+/,
    _item: ($) =>
      choice(
        ...atoms($),
        $.number,
        alias($._name_operator, $.builtin),
        alias($.operator_command, $.command),
        alias($.raise_command, $.dimension_command),
        $.matrix_command,
        $.environment,
        $.unknown_environment,
      ),
    _style_declaration: ($) =>
      choice(
        alias(choice($._name_style, $._name_textSize), $.builtin),
        alias($.color_command, $.attribute_command),
      ),
    _plain_declaration: ($) =>
      choice(
        $._annotation,
        alias($._name_textFont, $.builtin),
        alias($.fill_command, $.alignment_command),
        $.macro_definition,
        $.alias_definition,
        $.environment_definition,
        $.column_definition,
        $.arrow_definition,
        alias($.tag_command, $.text_command),
        alias($.color_definition, $.attribute_command),
        alias($.width_command, $.dimension_command),
        $.require_command,
      ),
    _annotation: ($) =>
      choice(
        alias($._name_notag, $.builtin),
        alias($.stray_center, $.builtin),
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
            alias(choice($._name_scriptless, "\\nonscript"), $.builtin),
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
              alias($.leading_limits, $.scripted_expression),
            ),
          ),
        ),
      ),
    _elements: ($) => prec.left(repeat1($._element)),
    _run: ($) => run($),
    _infix_part: ($) => prec.left(seq($.infix, optional($._run))),
    _line_end: ($) => seq(optional($._infix_part), $._break),
    _argument: ($) => choice($._toggle_argument, strayToggleEnd($)),
    _toggle_argument: ($) =>
      choice(
        alias($.argument_group, $.group),
        ...bareArguments($),
        alias($.bare_line_break, $.line_break),
      ),
    argument_group: ($) =>
      seq(
        braceOpening($._argument_open),
        body($),
        braceClosing($._argument_close),
      ),
    percent: ($) => alias($._argument_percent, "%"),
    bare_primes: ($) => alias($._prime, $.primes),
    bare_infix: ($) => choice(name($, "over"), name($, "atop")),
    bare_line_break: ($) =>
      alias(choice($._double_backslash, "\\newline"), $.row_separator),
    optional_argument: ($) => seq(optionOpening(), body($), optionClosing($)),
    _lower_script: ($) =>
      prec.right(seq($.subscript, repeat($.limit_modifier))),
    _upper_script: ($) =>
      prec.right(
        choice(
          repeat1($._primes),
          seq(repeat($._primes), $.superscript, repeat($.limit_modifier)),
        ),
      ),
    _primes: ($) => seq($.primes, optional($._ignored_space)),
    _scripts: ($) =>
      prec.right(
        choice(
          seq($._lower_script, optional($._upper_script)),
          seq($._upper_script, optional($._lower_script)),
        ),
      ),
    scripted_expression: ($) => scripted($, $._item),
    scripted_break: ($) => scripted($, $.line_break),
    _break: ($) =>
      prec.right(
        choice($.line_break, alias($.scripted_break, $.scripted_expression)),
      ),
    leading_script: ($) =>
      prec.right(
        choice(
          repeat1($._primes),
          seq(repeat($._primes), choice($.subscript, $.superscript)),
        ),
      ),
    leading_scripts: ($) => $._scripts,
    leading_limits: ($) => $._limited_scripts,
    _limited_scripts: ($) =>
      prec.right(seq(repeat1($.limit_modifier), optional($._scripts))),
    subscript: ($) => script($, $._subscript_head),
    superscript: ($) => script($, $._superscript_head),
    _subscript_head: ($) => seq("_", optional($._ignored_space)),
    _superscript_head: ($) => seq("^", optional($._ignored_space)),
    _script_prefix: ($) =>
      repeat1(choice($._annotation, alias($.leading_comment, $.comment))),
    _script_argument: ($) =>
      choice(...atoms($), digit($), alias($.leading_decimal, $.number)),
    _detached_argument: ($) => choice(...atoms($), $.number),
    primes: () => /['’]+/,
    limit_modifier: ($) => name($, "limits"),
    infix: ($) =>
      choice(
        name($, "over"),
        name($, "atop"),
        seq(name($, "above"), $._length),
        seq(name($, "overwithdelims"), $._delimiter, $._delimiter),
        seq(name($, "abovewithdelims"), $._delimiter, $._delimiter, $._length),
      ),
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
        $._radical_head,
        field(
          "radicand",
          choice($._argument, alias($.radicand_fraction, $.fraction)),
        ),
      ),
    _radical_head: ($) =>
      seq(name($, "sqrt"), optional(field("index", $.optional_argument))),
    radicand_fraction: ($) =>
      seq(
        name($, "frac"),
        field("numerator", $._argument),
        field("denominator", $._argument),
      ),
    indexed_root: ($) => seq($._root_head, field("radicand", $._argument)),
    _root_head: ($) => wordArgument($, "root", $._root_separator),
    relation: ($) => seq($._relation_head, field("base", $._argument)),
    _relation_head: ($) => wordArgument($, "buildrel", $._relation_separator),
    command: ($) => seq($._command_head, field("argument", $._argument)),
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
          name($, "Braket"),
          optional($._ignored_space),
          field("argument", alias($.braket_group, $.group)),
        ),
        seq(
          name($, "Set"),
          optional($._ignored_space),
          field("argument", alias($.set_group, $.group)),
        ),
      ),
    _braket_head: ($) =>
      prec(
        -1,
        seq(
          choice(name($, "braket"), name($, "Braket"), name($, "Set")),
          optional($._ignored_space),
        ),
      ),
    open_command: ($) => seq($._braket_head, $._open_item),
    braket_group: ($) =>
      seq($._braket_group_head, braceClosing($._group_close)),
    _braket_group_head: ($) =>
      prec(
        1,
        seq(
          braceOpening($._group_open),
          body($),
          repeat(seq($._separator, body($))),
        ),
      ),
    set_group: ($) => seq($._set_group_head, braceClosing($._group_close)),
    _set_group_head: ($) =>
      prec(
        1,
        seq(
          braceOpening($._group_open),
          body($),
          optional(seq($._separator, body($))),
        ),
      ),
    _separator: ($) =>
      prec(1, choice(alias($._bar, $.symbol), alias($._double_bar, $.builtin))),
    _following_item: ($) =>
      choice(
        field(
          "argument",
          choice(
            $._item,
            alias($._name_scriptless, $.builtin),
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
        alias("\\nonscript", $.builtin),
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
      choice($.delimiter, controlSequence($), strayToggleEnd($)),
    delimiter_group: ($) =>
      seq(field("opening", "{"), $._delimiter, field("closing", "}")),
    empty_delimiter_group: () =>
      seq(field("opening", "{"), field("closing", "}")),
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
        letter($),
        rawDigit($),
        reserved("raw", $.control_sequence),
        alias(
          choice(/\\[ -"$-@\x5b-`|-~\n\r\u00a0‘’]/, $._special_escape),
          $.control_sequence,
        ),
        alias(
          choice(
            /[!"$&'’()*+,\-./:;<=>?@^_`|~]/,
            $._template_backslash,
            $._bracket_open,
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
      seq(name($, "newcolumntype"), value($, "target"), optional($._arity)),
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
      seq(
        field("opening", "{"),
        $._immediate_digits,
        adjacent(","),
        $._immediate_digits,
        field("closing", adjacent("}")),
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
      choice(
        $.name_group,
        macroName($),
        alias(
          choice(/[!-$&-Z\x5b\]-z|~’]/, $._special_symbol, $._argument_percent),
          $.macro_name,
        ),
      ),
    name_group: ($) =>
      seq(
        field("opening", "{"),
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
        field("closing", "}"),
      ),
    control_group: ($) =>
      seq(field("opening", "{"), macroName($), field("closing", "}")),
    _arity: ($) =>
      seq(
        field("count", $.argument_count),
        optional(field("default", $.default_argument)),
      ),
    argument_count: ($) =>
      seq(
        optionOpening(),
        choice(
          seq($.digits, field("closing", alias($._bracket_close, "]"))),
          field("closing", adjacent("]")),
        ),
      ),
    default_argument: ($) =>
      seq(optionOpening(), repeat($._replacement), optionClosing($)),
    parameter: ($) => seq("#", alias(token.immediate(/[1-9]/), $.digits)),
    parameter_reference: ($) =>
      seq("#", alias(token.immediate(/[1-9]/), $.digits)),
    replacement_group: ($) =>
      seq(
        braceOpening($._argument_open),
        repeat(choice($._replacement, alias($._bracket_close, $.symbol))),
        braceClosing($._argument_close),
      ),
    _replacement: ($) =>
      choice(
        $.parameter_reference,
        $.replacement_group,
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
        $.text_builtin,
        alias($.text_line_break, $.text_builtin),
        textControl($),
        alias($.percent, $.comment),
      ),
    text_group: ($) =>
      seq(
        braceOpening($._argument_open),
        repeat(
          choice($._text_element, alias($.text_line_break, $.text_builtin)),
        ),
        braceClosing($._argument_close),
      ),
    _text_element: ($) =>
      choice(
        $.text,
        $.text_group,
        $.inline_math,
        $.text_style,
        $.text_attribute,
        $.reference,
        $.character_command,
        $.dimension_command,
        $.text_builtin,
        textControl($),
      ),
    text_style: ($) =>
      seq($._text_style_head, field("argument", $._text_argument)),
    _text_style_head: ($) =>
      choice(
        name($, "textStyle"),
        name($, "textUnary"),
        field(
          "name",
          alias(choice($._name_textOnly, /\\[.'‘’"`^=~]/), $.command_name),
        ),
        seq(name($, "smash"), option($)),
        seq(name($, "ketbra"), field("argument", $._text_argument)),
      ),
    _name_textOnly: () => token(choice("\\emph", "\\u", "\\v")),
    inline_math: ($) =>
      choice(
        seq(
          field("opening", alias($._dollar, "$")),
          body($),
          field("closing", alias($._dollar_close, "$")),
        ),
        seq(
          field("opening", "\\("),
          body($),
          field("closing", alias($._parenthesis_close, "\\)")),
        ),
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
        field("begin", alias("\\begin", $.command_name)),
        "{",
        $._environment_pair,
        "}",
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
            field("end", alias("\\end", $.command_name)),
            "{",
          ),
      ]),
    ),
    _column_argument: ($) =>
      choice(alias($.column_group, $.group), columnCharacter($)),
    column_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(choice(columnCharacter($), $.replacement_group)),
        field("closing", "}"),
      ),
    _count_argument: ($) => choice(alias($.count_group, $.group), rawDigit($)),
    count_group: ($) =>
      seq(
        field("opening", "{"),
        optional($._immediate_digits),
        field("closing", adjacent("}")),
      ),
    _alignment_argument: ($) =>
      choice(alias($.alignment_group, $.group), alias(/[lcr]/, $.letter)),
    alignment_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(alias(adjacent(/[lcr]/), $.letter)),
        field("closing", adjacent("}")),
      ),
    unknown_environment: ($) =>
      seq(
        $._unknown_environment_head,
        field("closing", $._environment_argument),
      ),
    _unknown_environment_head: ($) =>
      seq(
        field("begin", alias("\\begin", $.command_name)),
        field("opening", $._environment_argument),
        optional($._cell_content),
        repeat(seq(choice("&", $._row_end), optional($._cell_content))),
        field("end", alias("\\end", $.command_name)),
      ),
    _environment_argument: ($) =>
      choice($.environment_name, $._bare_environment_name),
    _bare_environment_name: ($) =>
      alias(
        choice(/[!-$&-Z\x5b\]-z|~’]/, $._special_symbol, $._argument_percent),
        $.identifier,
      ),
    environment_name: ($) =>
      seq(field("opening", "{"), optional($.identifier), field("closing", "}")),
    target_name: ($) =>
      seq(
        field("opening", "{"),
        optional(alias($._target_name, $.identifier)),
        field("closing", "}"),
      ),
    identifier: ($) =>
      choice(token.immediate(/[ -\x5b\]-z|~\t\r\n]+/), $._special_name),
    matrix_command: ($) =>
      choice(
        seq($._matrix_head, braceClosing($._group_close)),
        seq(
          choice(name($, "matrix"), name($, "cases")),
          alias($.bare_row, $.row),
        ),
        seq($._substack_head, braceClosing($._argument_close)),
        seq(
          name($, "substack"),
          choice(
            alias($.bare_argument_row, $.row),
            alias(choice($.bare_line_break, $._carriage_return), $.line_break),
          ),
        ),
      ),
    _matrix_head: ($) =>
      choice(
        seq(name($, "matrix"), braceOpening($._group_open), optional($._rows)),
        seq(
          name($, "cases"),
          braceOpening($._group_open),
          optional($._cases_rows),
        ),
      ),
    _substack_head: ($) =>
      seq(
        name($, "substack"),
        braceOpening($._argument_open),
        optional($._rows),
      ),
    _rows: ($) => rows($, $.row),
    _row_end: ($) =>
      choice($.line_break, alias($._carriage_return, $.line_break)),
    _carriage_return: ($) => alias("\\cr", $.row_separator),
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
        seq(name($, "breakAlign"), value($, "argument")),
      ),
    fill_command: ($) => name($, "hfil"),
    _cases_rows: ($) => rows($, alias($.cases_row, $.row)),
    cases_row: ($) =>
      choice(
        $._diagram_cells,
        seq(
          optional($._diagram_cells),
          "&",
          optional(alias($.text_cell, $.cell)),
        ),
      ),
    _diagram_cells: ($) => row($, $.arrow),
    text_cell: ($) =>
      prec.left(
        choice(
          seq(
            choice(alias($._cell_text, $.text), $._text_element),
            repeat($._text_element),
          ),
          seq(
            choice(
              alias($.text_label, $.text_command),
              alias($.scripted_label, $.scripted_expression),
            ),
            repeat($._element),
            optional($._infix_part),
          ),
        ),
      ),
    text_label: ($) =>
      seq(name($, "text"), field("argument", $._text_argument)),
    scripted_label: ($) => scripted($, alias($.text_label, $.text_command)),
    bare_row: ($) => choice("&", alias($.bare_cell, $.cell)),
    bare_cell: ($) =>
      choice(
        letter($),
        digit($),
        symbol($),
        alias($.percent, $.comment),
        alias($.bare_primes, $.scripted_expression),
      ),
    bare_argument_row: ($) => choice("&", alias($.bare_argument_cell, $.cell)),
    bare_argument_cell: ($) =>
      choice(
        ...bareArguments($),
        strayToggleEnd($),
        alias($.bare_alignment, $.alignment_command),
      ),
    bare_alignment: ($) => choice(name($, "hline"), name($, "hfil")),
    arrow: ($) =>
      prec(
        1,
        seq(
          $._arrow_head,
          choice(
            ...[
              [$._leftward, alias($._less, "<")],
              [$._rightward, alias($._greater, ">")],
              [$._upward, alias($._letter_a, "A")],
              [$._downward, alias($._letter_v, "V")],
            ].map(([start, end]) =>
              seq(
                start,
                optional($.arrow_label),
                start,
                optional($.arrow_label),
                end,
              ),
            ),
            "=",
            alias($._bar, "|"),
            ".",
            alias($._leading_dot, "."),
          ),
        ),
      ),
    _arrow_head: ($) =>
      prec(1, seq(alias($._arrow_start, "@"), optional($._ignored_space))),
    _leftward: ($) => seq(alias($._less, "<"), optional($._ignored_space)),
    _rightward: ($) => seq(alias($._greater, ">"), optional($._ignored_space)),
    _upward: ($) => seq(alias($._letter_a, "A"), optional($._ignored_space)),
    _downward: ($) => seq(alias($._letter_v, "V"), optional($._ignored_space)),
    arrow_label: ($) =>
      choice(
        seq($._run, repeat(nextLine($)), optional($._infix_part)),
        seq(repeat1(nextLine($)), optional($._infix_part)),
        $._infix_part,
      ),
    line_break: ($) =>
      choice(
        alias("\\newline", $.row_separator),
        seq(
          alias($._double_backslash, $.row_separator),
          optional(token.immediate("*")),
          optional(field("option", alias($.break_option, $.optional_argument))),
        ),
      ),
    break_option: ($) =>
      seq(
        field("opening", token.immediate("[")),
        choice(
          seq($.dimension, field("closing", alias($._bracket_close, "]"))),
          field("closing", adjacent("]")),
        ),
      ),
    dimension_option: ($) =>
      seq(
        optionOpening(),
        choice(
          seq($.dimension, field("closing", alias($._bracket_close, "]"))),
          field("closing", adjacent("]")),
        ),
      ),
    toggle: ($) =>
      seq($._toggle_head, field("end", alias($._endtoggle, $.command_name))),
    _toggle_head: ($) =>
      seq(name($, "toggle"), repeat(field("argument", $._toggle_argument))),
    reference: ($) => seq(name($, "ref"), value($, "argument")),
    label_command: ($) => seq(name($, "label"), value($, "argument")),
    require_command: ($) => seq(name($, "require"), value($, "argument")),
    chemical_expression: ($) => seq(name($, "ce"), value($, "argument")),
    value_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(
          choice(
            $.value_text,
            rawControl($, $.control_sequence),
            $.value_group,
          ),
        ),
        field("closing", "}"),
      ),
    placement: ($) =>
      seq(
        field("opening", alias($._placement_open, "[")),
        optional(alias(adjacent(/[tcb]/), $.value_text)),
        field("closing", adjacent("]")),
      ),
    value_option: ($) =>
      seq(
        optionOpening(),
        repeat(
          choice(
            alias($._option_text, $.value_text),
            rawControl($, $.control_sequence),
            $.value_group,
          ),
        ),
        field("closing", alias($._bracket_close, "]")),
      ),
    _value_argument: ($) =>
      choice(
        $.value_group,
        alias(
          choice(/[!-$&-Z\x5b\]-z|~’]/, $._special_symbol, $._argument_percent),
          $.value_text,
        ),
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
      seq($._sequent_head, field("closing", alias($._dollar_close, "$"))),
    _sequent_head: ($) =>
      seq(
        field("opening", alias($._dollar, "$")),
        body($),
        field("separator", alias($._fCenter, $.command_name)),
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
        seq(name($, "Rule"), $._length, $._length),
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
        seq("`", $.character),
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
    delimiter: ($) =>
      choice(
        /[().<>/|\x5b\]]/,
        $._double_bar,
        $._brace_escape,
        $._name_delimiter,
        $._name_textDelimiter,
      ),
    text_builtin: ($) =>
      choice(
        $._name_textSymbol,
        $._name_textDelimiter,
        $._name_textFont,
        $._name_textSize,
        $._shared_escape,
        $._brace_escape,
        $._final_backslash,
      ),
    text_line_break: ($) => $._double_backslash,
    ...wordRules,
    control_sequence: () => /\\[a-zA-Z]+/,
    number: ($) =>
      prec.right(
        choice(
          $._integer,
          seq(
            $._integer,
            alias($._trailing_dot, "."),
            optional($._immediate_digits),
          ),
          $._leading_decimal,
        ),
      ),
    _integer: ($) => choice($.digits, seq($._integer, $._thousands)),
    leading_decimal: ($) => $._leading_decimal,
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
    // An extra cannot be an ordinary element, so this repeats `comment`.
    leading_comment: ($) => comment($),
  },
});
