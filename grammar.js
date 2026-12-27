const sharedSymbols =
  "AA Bbb bf cal dagger ddagger enspace footnotesize frak huge Huge HUGE it large Large LARGE ldots mit negthinspace normalsize oldstyle qquad quad rm S scriptsize sf small Small SMALL thinspace tiny Tiny tt vdots";

const symbols = `
mhchemBondDTD mhchemBondTD mhchemBondTDD mhchemleftarrow mhchemleftrightarrow
mhchemlongleftarrow mhchemlongleftrightarrow mhchemlongleftrightarrows
mhchemlongLeftrightharpoons mhchemlongrightarrow mhchemlongrightleftharpoons
mhchemlongRightleftharpoons mhchemrightarrow tripledash And Arrowvert Bbbk Box
Bumpeq Cap Cup Delta Diamond Doteq Downarrow Finv Game Gamma Im Join LaTeX
Lambda Leftarrow Leftrightarrow Lleftarrow Longleftarrow Longleftrightarrow
Longrightarrow Lsh Omega Phi Pi Pr Psi Re Rightarrow Rrightarrow Rsh Sigma
Subset Supset TeX Theta Uparrow Updownarrow Upsilon Vdash Vert Vvdash Xi aleph
allowbreak alpha amalg angle approx approxeq arccos arcsin arctan arg arrowvert
ast asymp backepsilon backprime backsim backsimeq backslash badbreak barwedge
because beta beth between bigcap bigcirc bigcup bigodot bigoplus bigotimes
bigsqcup bigstar bigtriangledown bigtriangleup biguplus bigvee bigwedge
blacklozenge blacksquare blacktriangle blacktriangledown blacktriangleleft
blacktriangleright bmod bot bowtie boxdot boxminus boxplus boxtimes bracevert
break bullet bumpeq cap cdot cdotp cdots centerdot checkmark chi circ circeq
circlearrowleft circlearrowright circledR circledS circledast circledcirc
circleddash clubsuit colon complement cong coprod cos cosh cot coth csc cup
curlyeqprec curlyeqsucc curlyvee curlywedge curvearrowleft curvearrowright
daleth dashleftarrow dashrightarrow dashv ddots deg delta det diagdown diagup
diamond diamondsuit digamma dim displaystyle div divideontimes doteq doteqdot
dotplus dots dotsb dotsc dotsi dotsm dotso doublebarwedge doublecap doublecup
downarrow downdownarrows downharpoonleft downharpoonright ell emptyset epsilon
eqcirc eqsim eqslantgtr eqslantless equiv eta eth exists exp fallingdotseq flat
forall frown gamma gcd ge geq geqq geqslant gets gg ggg gggtr gimel gnapprox
gneq gneqq gnsim goodbreak gt gtrapprox gtrdot gtreqless gtreqqless gtrless
gtrsim gvertneqq hbar heartsuit hom hookleftarrow hookrightarrow hslash iddots
idotsint iff iiiint iiint iint imath impliedby implies in inf infty injlim int
intercal intop iota jmath kappa ker lVert lambda land langle lbrace lbrack lceil
ldotp le leadsto leftarrow leftarrowtail leftharpoondown leftharpoonup
leftleftarrows leftrightarrow leftrightarrows leftrightharpoons
leftrightsquigarrow leftthreetimes leq leqq leqslant lessapprox lessdot
lesseqgtr lesseqqgtr lessgtr lesssim lfloor lg lgroup lhd lim liminf limsup ll
llcorner lll llless lmoustache ln lnapprox lneq lneqq lnot lnsim log
longleftarrow longleftrightarrow longmapsto longrightarrow looparrowleft
looparrowright lor lozenge lrcorner lt ltimes lvert lvertneqq maltese mapsto
mathstrut max measuredangle mho mid min models mp mu multimap nLeftarrow
nLeftrightarrow nRightarrow nVDash nVdash nabla natural ncong ne nearrow neg
negmedspace negthickspace neq newline nexists ngeq ngeqq ngeqslant ngtr ni
nleftarrow nleftrightarrow nleq nleqq nleqslant nless nmid nobreak nobreakspace
nonscript nonumber not notChar notag notin nparallel nprec npreceq nrightarrow
nshortmid nshortparallel nsim nsubseteq nsubseteqq nsucc nsucceq nsupseteq
nsupseteqq ntriangleleft ntrianglelefteq ntriangleright ntrianglerighteq nu
nvDash nvdash nwarrow odot oiiint oiint oint ointop omega omicron ominus oplus
oslash otimes owns parallel partial perp phi pi pitchfork pm prec precapprox
preccurlyeq preceq precnapprox precneqq precnsim precsim prime prod projlim
propto psi rVert rangle rbrace rbrack rceil restriction rfloor rgroup rhd rho
rightarrow rightarrowtail rightharpoondown rightharpoonup rightleftarrows
rightleftharpoons rightrightarrows rightsquigarrow rightthreetimes risingdotseq
rmoustache rtimes rvert scriptscriptstyle scriptstyle searrow sec setminus sharp
shortmid shortparallel sigma sim simeq sin sinh smallfrown smallint
smallsetminus smallsmile smile space spadesuit sphericalangle sqcap sqcup
sqsubset sqsubseteq sqsupset sqsupseteq square star strut subset subseteq
subseteqq subsetneq subsetneqq succ succapprox succcurlyeq succeq succnapprox
succneqq succnsim succsim sum sup supset supseteq supseteqq supsetneq supsetneqq
surd swarrow tan tanh tau textstyle therefore theta thickapprox thicksim times
to top triangle triangledown triangleleft trianglelefteq triangleq triangleright
trianglerighteq twoheadleftarrow twoheadrightarrow ulcorner unlhd unrhd uparrow
updownarrow upharpoonleft upharpoonright uplus upsilon upuparrows urcorner vDash
varDelta varGamma varLambda varOmega varPhi varPi varPsi varSigma varTheta
varUpsilon varXi varepsilon varinjlim varkappa varliminf varlimsup varnothing
varphi varpi varprojlim varpropto varrho varsigma varsubsetneq varsubsetneqq
varsupsetneq varsupsetneqq vartheta vartriangle vartriangleleft vartriangleright
vdash vee veebar vert wedge wp wr xi yen zeta
`;

function commands(names) {
  if (!/\s/.test(names)) return token(`\\${names}`);
  return token(
    choice(
      ...names
        .trim()
        .split(/\s+/)
        .map((name) => `\\${name}`),
    ),
  );
}

function commandWord($, key) {
  return key === commandWords[key] ? `\\${key}` : $[`_name_${key}`];
}

function name($, key) {
  return field("name", alias(commandWord($, key), $.command_name));
}

const unary = `
acute bar Bbb bcancel boldsymbol boxed bra Bra braket Braket breve cancel check
ddddot dddot ddot dot frak grave hat ket Ket mathbb mathbf mathbfcal mathbffrak
mathbfit mathbfscr mathbfsf mathbfsfit mathbfsfup mathbfup mathbin mathcal
mathclose mathfrak mathinner mathit mathnormal mathop mathopen mathord mathpunct
mathrel mathring mathrm mathscr mathsf mathsfit mathsfup mathtt mathup mod
overbrace overleftarrow overleftrightarrow overline overparen overrightarrow pmb
pmod pod set Set symbb symbf symbfcal symbffrak symbfit symbfscr symbfsf
symbfsfit symbfsfup symbfup symcal symfrak symit symnormal symrm symscr symsf
symsfit symsfup symtt symup tilde underbrace underleftarrow underleftrightarrow
underparen underrightarrow vcenter vec widehat widetilde xcancel
`;

const environments = `
align align* alignat alignat* aligned alignedat array bmatrix Bmatrix cases
CD darray displaymath eqnarray eqnarray* equation equation* flalign flalign*
gather gather* gathered indentalign math matrix multline multline* pmatrix
prooftree smallmatrix split subarray vmatrix Vmatrix xalignat xalignat* xxalignat
`
  .trim()
  .split(/\s+/);

const commandWords = {
  genfrac: "genfrac",
  frac: "frac tfrac dfrac binom tbinom dbinom",
  cfrac: "cfrac",
  sqrt: "sqrt",
  over: "over atop brace brack choose",
  above: "above",
  overwithdelims: "overwithdelims atopwithdelims",
  abovewithdelims: "abovewithdelims",
  unary,
  uproot: "uproot leftroot",
  skew: "skew",
  optionalUnary: `
mhchemxleftarrow mhchemxleftrightarrow mhchemxleftrightarrows
mhchemxLeftrightharpoons mhchemxrightarrow mhchemxrightleftharpoons
mhchemxRightleftharpoons smash xleftarrow xlongequal xmapsto xrightarrow
xtofrom xtwoheadleftarrow xtwoheadrightarrow
`,
  binary: "cancelto ketbra Ketbra mathtip overset stackbin stackrel underset",
  ternary: "overunderset sideset",
  mathchoice: "mathchoice",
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
  text: `
text mbox hbox vbox vtop fbox
`,
  sharedText: "textbf textit textnormal textrm textsf texttt textup",
  sharedUnary: "underline hphantom phantom vphantom llap rlap",
  operatorname: "operatorname tag",
  makebox: "makebox framebox",
  verb: "verb",
  matrix: `
matrix pmatrix array cases eqalign eqalignno leqalignno displaylines substack
`,
  hline: "hline hdashline hfil hfill hfilll breakAlign shoveleft shoveright",
  limits: "limits nolimits",
  root: "root",
  buildrel: "buildrel",
  label: "label ref eqref",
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
  textAttribute: "class cssId data href style colorbox",
  toggle: "toggle",
  newcolumntype: "newcolumntype",
  Newextarrow: "Newextarrow",
  proofStyle: `
alwaysDashedLine alwaysNoLine alwaysRootAtBottom alwaysRootAtTop
alwaysSingleLine alwaysSolidLine dashedLine fCenter noLine rootAtBottom
rootAtTop singleLine solidLine
`,
  proofText: `
AXC AxiomC BIC BinaryInfC LeftLabel LL QuaternaryInfC QuinaryInfC RightLabel
RL TIC TrinaryInfC UIC UnaryInfC
`,
  proofMath: "Axiom BinaryInf QuaternaryInf QuinaryInf TrinaryInf UnaryInf",
  spacing:
    "hskip hspace kern mkern mskip mspace minCDarrowheight minCDarrowwidth",
  hsize: "hsize",
  raise: "raise lower moveleft moveright",
  parbox: "parbox",
  rule: "rule",
  Rule: "Rule Space",
  char: "char",
  unicode: "unicode",
  U: "U",
};

const wordRules = Object.fromEntries(
  Object.entries(commandWords)
    .filter(([key, words]) => key !== words)
    .map(([key, words]) => [`_name_${key}`, () => commands(words)]),
);

function mathList($, element) {
  const part = choice(
    repeat1(element),
    seq(alias($._scripts, $.scripted_expression), repeat(element)),
  );
  const second = seq($.infix, optional(part));
  return choice(second, seq(part, optional(second)));
}

export default grammar({
  name: "mathjax",
  word: ($) => $._word,
  reserved: {
    global: ($) => [
      ...Object.keys(commandWords).map((key) => commandWord($, key)),
      "\\begin",
      "\\end",
      "\\cr",
      "\\of",
      "\\endtoggle",
    ],
    text: ($) => [
      $._math_symbols,
      ...Object.keys(commandWords)
        .filter(
          (key) =>
            ![
              "sharedText",
              "sharedUnary",
              "textAttribute",
              "attribute",
              "colorbox",
            ].includes(key),
        )
        .map((key) => commandWord($, key)),
    ],
  },
  extras: ($) => [/[ \t\r\n\u00a0]+/, $.comment],
  externals: ($) => [
    $._special_symbol,
    $._special_escape,
    $.comment_text,
    $._leading_dot,
    $._thousands_open,
    $._empty_comment,
    $._trailing_dot,
    $._argument_percent,
    $._bounded_percent,
    $._bounded_text,
    $.value_text,
    $._option_text,
    $.text,
    $._verb_open,
    $.verbatim_text,
    $._verb_close,
  ],
  rules: {
    formula: ($) => optional($._body),
    _body: ($) => mathList($, $._element),
    ...wordRules,
    _element: ($) => choice($._cell_element, $.line_break),
    _cell_element: ($) =>
      choice(
        $._atom,
        $.scripted_expression,
        alias($._bracket_script, $.scripted_expression),
        alias("[", $.symbol),
        alias("]", $.symbol),
      ),
    _core: ($) =>
      choice(
        $.letter,
        $.symbol,
        $.builtin,
        $.control_sequence,
        $.group,
        $.delimited_expression,
        $.sized_delimiter,
        $.text_command,
        $.verbatim,
        $.macro_definition,
        $.environment_definition,
        $.alias_definition,
        $.environment,
        $.unknown_environment,
        $.matrix_command,
        $.indexed_root,
        $.relation,
        $.reference,
        $.require_command,
        $.chemical_expression,
        $.attribute_command,
        $.toggle,
        $.column_definition,
        $.arrow_definition,
        $.dimension_command,
        $.character_command,
        $.fraction,
        $.radical,
        $.command,
      ),
    _atom: ($) => choice($._core, $.number),
    _script_argument: ($) =>
      choice(
        $._core,
        alias(/[0-9]/, $.digits),
        alias("[", $.symbol),
        alias("]", $.symbol),
      ),
    _argument: ($) =>
      choice(
        $.letter,
        $.symbol,
        $.builtin,
        $.control_sequence,
        alias($._argument_group, $.group),
        alias($._argument_comment, $.comment),
        alias(/[0-9]/, $.digits),
        alias("[", $.symbol),
        alias("]", $.symbol),
      ),
    _argument_group: ($) =>
      seq(
        field("opening", "{"),
        optional(
          mathList($, choice($._element, alias($._bounded_comment, $.comment))),
        ),
        field("closing", "}"),
      ),
    _argument_comment: ($) => alias($._argument_percent, "%"),
    optional_argument: ($) =>
      prec(
        1,
        seq(
          field("opening", "["),
          optional(
            mathList(
              $,
              choice($._atom, $.scripted_expression, alias("[", $.symbol)),
            ),
          ),
          field("closing", "]"),
        ),
      ),
    _bracket_script: ($) =>
      seq(field("base", alias(choice("[", "]"), $.symbol)), $._scripts),
    scripted_expression: ($) =>
      prec.right(
        seq(
          field("base", $._atom),
          choice($._scripts, seq($.limit_modifier, optional($._scripts))),
        ),
      ),
    _scripts: ($) =>
      prec.right(
        2,
        choice(
          seq($.subscript, optional(choice($.superscript, $.primes))),
          seq(choice($.superscript, $.primes), optional($.subscript)),
        ),
      ),
    subscript: ($) => seq("_", field("argument", $._script_argument)),
    superscript: ($) => seq("^", field("argument", $._script_argument)),
    primes: () => /['’]+/,
    fraction: ($) =>
      seq(
        choice(
          seq(
            name($, "genfrac"),
            field("left", $._value_argument),
            field("right", $._value_argument),
            field("thickness", $._value_argument),
            field("style", $._value_argument),
          ),
          name($, "frac"),
          seq(name($, "cfrac"), optional(field("option", $.optional_argument))),
        ),
        field("numerator", $._argument),
        field("denominator", $._argument),
      ),
    radical: ($) =>
      seq(
        name($, "sqrt"),
        optional(field("index", $.optional_argument)),
        field("radicand", choice($.fraction, $._argument)),
      ),
    infix: ($) =>
      choice(
        name($, "over"),
        seq(name($, "above"), $._length),
        seq(name($, "overwithdelims"), $.delimiter, $.delimiter),
        seq(name($, "abovewithdelims"), $.delimiter, $.delimiter, $._length),
      ),
    command: ($) => {
      const arg = field("argument", $._argument);
      const opt = optional(field("option", $.optional_argument));
      return choice(
        seq(choice(name($, "unary"), name($, "sharedUnary")), arg),
        seq(name($, "uproot"), arg),
        seq(
          name($, "skew"),
          arg,
          field(
            "accent",
            choice(
              $.replacement_group,
              alias($._raw_control, $.control_sequence),
            ),
          ),
          arg,
        ),
        seq(name($, "optionalUnary"), opt, arg),
        seq(name($, "binary"), arg, arg),
        seq(name($, "ternary"), arg, arg, arg),
        seq(name($, "mathchoice"), arg, arg, arg, arg),
      );
    },
    delimited_expression: ($) =>
      seq(
        field("opening", $.left_delimiter),
        optional(mathList($, choice($._element, $.middle_delimiter))),
        field("closing", $.right_delimiter),
      ),
    left_delimiter: ($) => seq(name($, "left"), $.delimiter),
    right_delimiter: ($) => seq(name($, "right"), $.delimiter),
    middle_delimiter: ($) => seq(name($, "middle"), $.delimiter),
    sized_delimiter: ($) => seq(name($, "big"), $.delimiter),
    delimiter: () =>
      choice(
        /[().<>/|\x5b\]]/,
        /\\[{}|\\]/,
        commands(
          "backslash lbrace rbrace langle rangle lbrack rbrack lceil rceil lfloor rfloor lgroup rgroup lmoustache rmoustache ulcorner urcorner llcorner lrcorner vert Vert lvert rvert lVert rVert uparrow Uparrow downarrow Downarrow updownarrow Updownarrow arrowvert Arrowvert bracevert lt gt surd",
        ),
      ),
    macro_definition: ($) =>
      choice(
        seq(
          name($, "def"),
          field("target", $.macro_name),
          repeat(choice($.parameter, $._raw_atom)),
          field("replacement", $.replacement_group),
        ),
        seq(
          name($, "newcommand"),
          field("target", choice($.name_group, $.macro_name)),
          optional($._arity),
          field("replacement", $.replacement_group),
        ),
        seq(
          name($, "DeclareMathOperator"),
          optional("*"),
          field("target", choice($.name_group, $.macro_name)),
          field("replacement", $.replacement_group),
        ),
      ),
    alias_definition: ($) =>
      prec.right(
        seq(
          name($, "let"),
          field("target", $.macro_name),
          optional("="),
          field("value", $._raw_atom),
        ),
      ),
    environment_definition: ($) =>
      seq(
        name($, "newenvironment"),
        field("target", $.environment_name),
        optional($._arity),
        field("begin", $.replacement_group),
        field("end", $.replacement_group),
      ),
    environment_name: ($) =>
      seq(field("opening", "{"), $.identifier, field("closing", "}")),
    identifier: () => /[a-zA-Z][a-zA-Z0-9*@:_-]*/,
    name_group: ($) =>
      seq(
        field("opening", "{"),
        choice($.macro_name, alias($.identifier, $.macro_name)),
        field("closing", "}"),
      ),
    macro_name: ($) => $._raw_control,
    _raw_control: ($) =>
      choice(
        token(prec(1, /\\(?:[a-zA-Z]+|[ -@\x5b-`{-~])/)),
        $._special_escape,
      ),
    _arity: ($) =>
      seq(
        field("count", $.argument_count),
        optional(field("default", $.default_argument)),
      ),
    argument_count: ($) =>
      seq(field("opening", "["), $.digits, field("closing", "]")),
    default_argument: ($) =>
      seq(field("opening", "["), repeat($._replacement), field("closing", "]")),
    parameter: ($) => seq("#", alias(token.immediate(/[1-9]/), $.digits)),
    parameter_reference: ($) =>
      prec(2, seq("#", alias(token.immediate(/[1-9]/), $.digits))),
    replacement_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(choice($._replacement, alias("]", $.symbol))),
        field("closing", "}"),
      ),
    _replacement: ($) =>
      choice(
        $.parameter_reference,
        alias($._bounded_comment, $.comment),
        alias("#", $.symbol),
        $._raw_atom,
        $.replacement_group,
      ),
    _raw_atom: ($) =>
      choice(
        alias($._raw_control, $.control_sequence),
        $.letter,
        alias(/[0-9]/, $.digits),
        alias(/[!"$&'()*+,\-./:;<=>?@\x5b^_`|~]/, $.symbol),
        alias($._special_symbol, $.symbol),
      ),
    text_command: ($) =>
      seq(
        choice(
          name($, "text"),
          name($, "sharedText"),
          seq(name($, "operatorname"), optional("*")),
          seq(
            name($, "makebox"),
            optional(seq($.value_option, optional($.value_option))),
          ),
        ),
        field("argument", $._text_argument),
      ),
    _text_argument: ($) =>
      choice(
        $.text_group,
        alias(/[!-~]/, $.text),
        alias($._special_symbol, $.text),
        $.control_sequence,
      ),
    text_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(
          choice(
            alias($._bounded_comment, $.comment),
            $.text,
            $.text_group,
            $.inline_math,
            $.text_style,
            $.text_attribute,
            $.reference,
            $.character_command,
            $.dimension_command,
            $.text_builtin,
            alias($._text_control, $.control_sequence),
          ),
        ),
        field("closing", "}"),
      ),
    _text_control: ($) =>
      choice(reserved("text", $._word), /\\[ -@\x5b-`{-~]/, $._special_escape),
    _bounded_comment: ($) =>
      seq(
        alias($._bounded_percent, "%"),
        optional(alias($._bounded_text, $.comment_text)),
      ),
    text_style: ($) =>
      seq(
        field(
          "name",
          alias(
            choice(
              commands("emph u v"),
              commandWord($, "sharedText"),
              commandWord($, "sharedUnary"),
              token(prec(1, /\\[.'‘’"`^=~]/)),
            ),
            $.command_name,
          ),
        ),
        field("argument", $._text_argument),
      ),
    text_builtin: ($) =>
      choice($._shared_symbols, token(prec(1, /\\[ _,;:!{}\\&#%>$]/))),
    inline_math: ($) =>
      choice(
        seq(field("opening", "$"), optional($._body), field("closing", "$")),
        seq(
          field("opening", "\\("),
          optional($._body),
          field("closing", "\\)"),
        ),
      ),
    verbatim: ($) =>
      seq(
        name($, "verb"),
        field("opening", alias($._verb_open, $.verb_delimiter)),
        optional($.verbatim_text),
        field("closing", alias($._verb_close, $.verb_delimiter)),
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
        ...environments.map((env) => {
          const opening = seq(
            field("opening", alias(env, $.environment_identifier)),
            "}",
          );
          const closing = seq(
            field("end", alias("\\end", $.command_name)),
            "{",
            field("closing", alias(env, $.environment_identifier)),
          );
          const options = [];
          if (
            ["array", "darray", "aligned", "alignedat", "gathered"].includes(
              env,
            )
          )
            options.push(optional(field("option", $.optional_argument)));
          if (
            [
              "array",
              "darray",
              "subarray",
              "alignedat",
              "alignat",
              "alignat*",
              "xalignat",
              "xalignat*",
              "xxalignat",
            ].includes(env)
          )
            options.push(field("argument", $.group));
          const plain = [
            "displaymath",
            "math",
            "equation",
            "equation*",
          ].includes(env);
          return seq(
            opening,
            ...options,
            env === "prooftree"
              ? repeat(choice($.proof_command, $._element))
              : plain
                ? optional($._body)
                : optional($._rows),
            closing,
          );
        }),
      ),
    unknown_environment: ($) =>
      seq(
        field("begin", alias("\\begin", $.command_name)),
        field("opening", $.environment_name),
        optional($._body),
        field("end", alias("\\end", $.command_name)),
        field("closing", $.environment_name),
      ),
    matrix_command: ($) =>
      seq(
        name($, "matrix"),
        field("opening", "{"),
        optional($._rows),
        field("closing", "}"),
      ),
    _rows: ($) =>
      choice(
        $.row,
        seq(optional($.row), repeat1(seq($.line_break, optional($.row)))),
      ),
    row: ($) => {
      const next = seq("&", optional($.cell));
      return choice(seq($.cell, repeat(next)), repeat1(next));
    },
    cell: ($) => mathList($, choice($._cell_element, $.alignment_command)),
    alignment_command: ($) => name($, "hline"),
    line_break: ($) =>
      prec.right(
        3,
        seq(
          alias(choice("\\\\", "\\cr"), $.row_separator),
          optional(field("option", $.optional_argument)),
        ),
      ),
    limit_modifier: ($) => name($, "limits"),
    indexed_root: ($) =>
      seq(
        name($, "root"),
        optional($._body),
        field("separator", alias("\\of", $.command_name)),
        field("radicand", choice($.fraction, $._argument)),
      ),
    relation: ($) =>
      seq(
        name($, "buildrel"),
        field("annotation", $._argument),
        field("separator", alias("\\over", $.command_name)),
        field("base", $._argument),
      ),
    reference: ($) =>
      seq(name($, "label"), field("argument", $._value_argument)),
    require_command: ($) =>
      seq(name($, "require"), field("argument", $._value_argument)),
    chemical_expression: ($) =>
      seq(name($, "ce"), field("argument", $._value_argument)),
    value_group: ($) =>
      seq(
        field("opening", "{"),
        repeat(
          choice(
            $.value_text,
            alias($._raw_control, $.control_sequence),
            $.value_group,
          ),
        ),
        field("closing", "}"),
      ),
    value_option: ($) =>
      prec(
        1,
        seq(
          field("opening", "["),
          repeat(
            choice(
              alias($._option_text, $.value_text),
              alias($._raw_control, $.control_sequence),
              $.value_group,
            ),
          ),
          field("closing", "]"),
        ),
      ),
    _value_argument: ($) =>
      choice(
        $.value_group,
        alias(/[!-~]/, $.value_text),
        alias($._special_symbol, $.value_text),
        $.control_sequence,
      ),
    attribute_command: ($) =>
      choice(
        seq(
          name($, "bbox"),
          optional(field("option", $.value_option)),
          field("argument", $._argument),
        ),
        seq(
          name($, "enclose"),
          field("notation", $._value_argument),
          optional(field("option", $.value_option)),
          field("argument", $._argument),
        ),
        seq(
          name($, "color"),
          optional(field("option", $.value_option)),
          field("value", $._value_argument),
        ),
        seq(
          name($, "textcolor"),
          optional(field("option", $.value_option)),
          field("value", $._value_argument),
          field("argument", $._argument),
        ),
        seq(
          name($, "attribute"),
          field("value", $._value_argument),
          field("argument", $._argument),
        ),
        seq(
          name($, "definecolor"),
          field("target", $._value_argument),
          field("model", $._value_argument),
          field("value", $._value_argument),
        ),
        seq(
          name($, "colorbox"),
          field("color", $._value_argument),
          field("argument", $._text_argument),
        ),
        seq(
          name($, "fcolorbox"),
          field("frame", $._value_argument),
          field("color", $._value_argument),
          field("argument", $._text_argument),
        ),
        seq(
          name($, "texttip"),
          field("argument", $._argument),
          field("tip", $._text_argument),
        ),
        seq(
          name($, "mmlToken"),
          field("type", $._value_argument),
          optional(field("option", $.value_option)),
          field("value", $._value_argument),
        ),
      ),
    text_attribute: ($) =>
      choice(
        seq(
          name($, "color"),
          optional(field("option", $.value_option)),
          field("value", $._value_argument),
        ),
        seq(
          name($, "textcolor"),
          optional(field("option", $.value_option)),
          field("value", $._value_argument),
          field("argument", $._text_argument),
        ),
        seq(
          name($, "textAttribute"),
          field("value", $._value_argument),
          field("argument", $._text_argument),
        ),
        seq(
          name($, "fcolorbox"),
          field("frame", $._value_argument),
          field("color", $._value_argument),
          field("argument", $._text_argument),
        ),
      ),
    toggle: ($) =>
      seq(
        name($, "toggle"),
        repeat1(field("argument", $.group)),
        field("end", alias("\\endtoggle", $.command_name)),
      ),
    column_definition: ($) =>
      seq(
        name($, "newcolumntype"),
        field("target", $._value_argument),
        optional(field("count", $.argument_count)),
        field("replacement", $.replacement_group),
      ),
    arrow_definition: ($) =>
      seq(
        name($, "Newextarrow"),
        field("target", $.name_group),
        field("padding", $.value_group),
        field("code", $.value_group),
      ),
    proof_command: ($) =>
      choice(
        name($, "proofStyle"),
        seq(name($, "proofText"), field("argument", $._text_argument)),
        seq(name($, "proofMath"), field("argument", $.inline_math)),
      ),
    dimension: ($) => seq(optional(choice("+", "-")), $.number, $.unit),
    unit: () => /em|ex|pt|pc|in|cm|mm|mu|px|bp|dd|cc/,
    _length: ($) => choice($.dimension, seq("{", $.dimension, "}")),
    dimension_command: ($) => {
      const length = field("length", $._length);
      return choice(
        seq(name($, "spacing"), length),
        seq(name($, "hsize"), optional("="), length),
        seq(name($, "raise"), length, field("argument", $._argument)),
        seq(name($, "parbox"), length, field("argument", $._text_argument)),
        seq(
          name($, "rule"),
          optional(field("option", $.value_option)),
          length,
          length,
        ),
        seq(name($, "Rule"), length, length, length),
      );
    },
    character_command: ($) =>
      choice(
        seq(name($, "char"), field("code", $.character_code)),
        seq(
          name($, "unicode"),
          optional(
            seq(
              field("option", $.value_option),
              optional(field("option", $.value_option)),
            ),
          ),
          field("code", $._value_argument),
        ),
        seq(name($, "U"), field("code", $._value_argument)),
      ),
    character_code: ($) =>
      choice(
        $.digits,
        seq('"', alias(token.immediate(/[0-9A-Fa-f]+/), $.digits)),
        seq("'", alias(token.immediate(/[0-7]+/), $.digits)),
        seq("`", $._raw_atom),
      ),
    letter: () => /[a-zA-Z]/,
    symbol: ($) => choice(/[!"$()*+,\-./:;<=>?@`|~]/, $._special_symbol),
    _shared_symbols: () => commands(sharedSymbols),
    _math_symbols: () => commands(symbols),
    builtin: ($) =>
      choice(
        $._math_symbols,
        $._shared_symbols,
        token(prec(1, /\\[ _,;:!{}*&#%>|$]/)),
        "\\",
      ),
    _word: () => /\\[A-Za-z]+/,
    control_sequence: ($) =>
      choice($._word, /\\[ -@\x5b-`{-~]/, $._special_escape),
    number: ($) =>
      prec.right(
        seq(
          choice(
            seq(
              $.digits,
              repeat(
                seq(
                  alias($._thousands_open, "{"),
                  ",",
                  "}",
                  alias(token.immediate(/[0-9]{3}/), $.digits),
                ),
              ),
              optional(
                seq(
                  alias($._trailing_dot, "."),
                  optional(alias(token.immediate(/[0-9]+/), $.digits)),
                ),
              ),
            ),
            seq(
              alias($._leading_dot, "."),
              alias(token.immediate(/[0-9]+/), $.digits),
            ),
          ),
        ),
      ),
    digits: () => /[0-9]+/,
    comment: ($) =>
      choice(alias($._empty_comment, "%"), seq("%", $.comment_text)),
    group: ($) =>
      seq(field("opening", "{"), optional($._body), field("closing", "}")),
  },
});
