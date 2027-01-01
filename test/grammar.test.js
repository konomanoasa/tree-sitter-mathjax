import assert from "node:assert/strict";
import { test } from "node:test";
import { walk } from "./support/cst.js";
import { checkHistory, createParser } from "./support/parser.js";

test("Outer fields keep the whole control sequence and its name starts after the backslash", () => {
  const parser = createParser();
  for (const { source, owner, field, type, start, end } of [
    {
      source: "\\frac12",
      owner: "fraction",
      field: "name",
      type: "command_name",
      start: 0,
      end: 5,
    },
    {
      source: "\\def\\?{x}\\?",
      owner: "macro_definition",
      field: "target",
      type: "macro_name",
      start: 4,
      end: 6,
    },
    {
      source: "\\hat\\?",
      owner: "command",
      field: "argument",
      type: "control_sequence",
      start: 4,
      end: 6,
    },
    {
      source: "\\root a\\of b",
      owner: "indexed_root",
      field: "separator",
      type: "command_name",
      start: 7,
      end: 10,
    },
  ]) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    const node = root.descendantsOfType(owner)[0]?.childForFieldName(field);
    assert.ok(node, source);
    assert.deepEqual(
      [node.type, node.startIndex, node.endIndex],
      [type, start, end],
      source,
    );
    assert.deepEqual(
      node.children.map((child, index) => [
        child.type,
        child.isNamed,
        child.childCount,
        node.fieldNameForChild(index),
        child.startIndex,
        child.endIndex,
      ]),
      [
        ["\\", false, 0, undefined, start, start + 1],
        ["control_name", true, 0, "name", start + 1, end],
      ],
      source,
    );
    assert.equal(
      node.childForFieldName("name")?.text,
      source.slice(start + 1, end),
      source,
    );
  }
});

test("The role of each spelling determines whether it contains a control name", () => {
  const parser = createParser();
  for (const { source, expected } of [
    { source: "\\def\\?{x}\\?", expected: ["def", "?", "?"] },
    { source: "\\def\\\\{x}\\\\", expected: ["def", "\\"] },
    { source: "\\newcommand{?}{x}", expected: ["newcommand"] },
    { source: "\\newenvironment\\?{}{}", expected: ["newenvironment", "?"] },
    { source: "\\let\\?=\\%", expected: ["let", "?", "%"] },
    { source: "\\label{\\%\\😀}", expected: ["label", "%", "😀"] },
    {
      source: "\\left\\|\\right\\|\\|\\*",
      expected: ["left", "right", "|", "*"],
    },
    { source: "\\Braket{a\\|b}\\Set{a\\|b}", expected: ["Braket", "Set"] },
    {
      source: "\\left\\langle x\\right\\rangle",
      expected: ["left", "langle", "right", "rangle"],
    },
    {
      source: "\\text{\\'e\\,\\(x\\)\\%}\\(",
      expected: ["text", "'", ",", "("],
    },
    { source: "\\char`\\?\\verb|\\?|% \\?\n\\", expected: ["char", "verb"] },
  ]) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, false, source);
    assert.deepEqual(
      root.descendantsOfType("control_name").map((node) => node.text),
      expected,
      source,
    );
  }
});

test("An incomplete command always leaves a visible error or missing node", () => {
  const parser = createParser();
  for (const source of [
    "x^\\big",
    "x^\\char",
    "\\let'",
    "\\def(x)",
    "x^\\label",
  ]) {
    const root = parser.parse(source).rootNode;
    assert.equal(root.hasError, true, source);
    assert.ok(
      [...walk(root)].some((node) => node.isError || node.isMissing),
      source,
    );
  }
});

test("Extra ECMAScript spaces are symbols between letters and skipped after a caret", () => {
  const parser = createParser();
  const layout = " \t\r\n\u00a0";
  const extra = "\v\f\u1680\u2000\u200a\u2028\u2029\u202f\u205f\u3000\ufeff";
  const root = parser.parse(`x${layout}${extra}y^${extra}${layout}z`).rootNode;
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.descendantsOfType("symbol").map((node) => node.text),
    [...extra],
  );
  const superscript = root.descendantsOfType("superscript")[0];
  assert.equal(superscript.childForFieldName("argument")?.text, "z");
});

test("Next line and zero width space remain symbols after a caret", () => {
  const parser = createParser();
  for (const character of ["\u0085", "\u200b"]) {
    const root = parser.parse(`x^${character}y`).rootNode;
    assert.equal(root.hasError, false);
    const superscript = root.descendantsOfType("superscript")[0];
    assert.equal(superscript.childForFieldName("argument")?.text, character);
  }
});

const conditions = [
  {
    name: "An unbraced command argument must be complete in one token",
    accepted: [
      "\\hat\\of",
      "\\hat~",
      "\\hat%",
      "\\sqrt\\frac12",
      "\\hat{\\frac12}",
    ],
    rejected: [
      "\\hat",
      "\\hat\\frac12",
      "\\sqrt\\dfrac12",
      "\\hat\\cr",
      "\\hat\\hline",
      "\\hat\\hfil",
      "\\hat\\above",
      "\\hat&",
    ],
  },
  {
    name: "The argument of the modulus word may be any element without scripts",
    accepted: [
      "\\mod\\mathfrak{p}",
      "\\mod\\operatorname{a}(b)",
      "\\mod\\raise1em a",
      "\\mod\\matrix{a}",
      "\\mod\\begin{matrix}a\\end{matrix}",
      "\\mod\\label{a}b",
      "\\mod\\def\\x{}b",
      "a\\mod\\above1em b",
      "\\mod\\braket\\over a",
      "x^\\mod\\hat a",
    ],
    rejected: ["\\mod", "\\mod^2", "\\matrix{\\mod&a}", "\\pmod\\hat a"],
  },
  {
    name: "A space that comes before an argument cannot stand for it",
    accepted: [
      "\\text\u3000a",
      "\\newcommand\\f\u3000a",
      "\\color\u3000a",
      "\\raise1em\u3000",
    ],
    rejected: [
      "\\hat\u3000",
      "\\text\u3000",
      "\\matrix{\\text\u3000&a}",
      "\\newcommand\\f\u3000",
      "\\color\u3000",
    ],
  },
  {
    name: "Each part of a body takes at most one infix",
    accepted: [
      "{a\\over b}\\over c",
      "\\hat{a\\over b\\newline c\\over d}",
      "\\matrix{a\\over b&c\\over d}",
      "\\sqrt[a\\over b]{c}\\over d",
      "\\Set{a\\over b|c\\over d}",
      "\\over",
    ],
    rejected: [
      "a\\over b\\atop c",
      "a\\over{b\\\\c}\\over d",
      "\\left(a\\over b\\over c\\right)",
      "\\Set{a|b\\over c|d\\over e}",
      "\\text{$a\\over b\\over c$}",
    ],
  },
  {
    name: "Primes come before a superscript and each script occurs once",
    accepted: ["x'^2", "x_a'^2", "'^2", "x' '", "x’’", "{x^2}'", "x^a_b"],
    rejected: ["x^2'", "x'_a'", "x_a_b", "x^", "x^_2", "x^'"],
  },
  {
    name: "Annotations and limit modifiers may precede a script argument",
    accepted: [
      "x^\\nonumber2",
      "x_\\label{a}{b}",
      "x^\\fCenter2",
      "\\sum^\\limits\\nolimits2",
    ],
    rejected: ["x^\\bf2", "\\sum^\\limits", "x^\\label{a}", "x^\\large2"],
  },
  {
    name: "A delimiter is a known delimiter or an undefined control sequence",
    accepted: [
      "\\left<x\\right\\rangle",
      "\\left.x\\right\\foo",
      "\\big\\foo",
      "\\big{\\lbrace}",
    ],
    rejected: [
      "\\left\\alpha x\\right)",
      "\\left\\gtrdot x\\right)",
      "\\left+x\\right)",
      "\\left\\surd x\\right)",
      "\\left\\\\x\\right)",
      "\\big{}",
      "\\big{{(}}",
      "\\left%\n(x\\right)",
    ],
  },
  {
    name: "An option bracket must close",
    accepted: [
      "\\sqrt[]{x}",
      "\\sqrt{[}",
      "\\sqrt[{]}]{x}",
      "\\begin{aligned}[x\\end{aligned}",
    ],
    rejected: [
      "\\sqrt[",
      "\\sqrt[3",
      "\\sqrt[3}",
      "\\begin{array}[x\\end{array}",
      "\\begin{matrix}x\\\\[\\end{matrix}",
    ],
  },
  {
    name: "Raw values take a group, one token or a percent sign",
    accepted: [
      "\\label\\alpha",
      "\\label%a",
      "\\color\\foo x",
      "\\ref{a{b}c}",
      "\\ref{a%b}",
      "\\cancel[red]{x}",
    ],
    rejected: ["\\label", "\\label}", "\\label{a", "\\ref{a}b}", "\\color{red"],
  },
  {
    name: "Text rejects the operators and commands of math",
    accepted: [
      "\\text{a\\_b~c}",
      "\\text%a",
      "\\text{\\foo}",
      "\\text{\\'{}}",
      "\\cases{a&b\\\u00a0}",
      "\\hbox{$a_b$}",
    ],
    rejected: [
      "\\text{a_b}",
      "\\text{a^b}",
      "\\text{a&b}",
      "\\text{#}",
      "\\text{\\frac12}",
      "\\text{a\\newline b}",
      "\\text{\\'}",
      "\\text{\\emph}",
      "\\text{$a}",
    ],
  },
  {
    name: "A root and a stacked relation need their middle command",
    accepted: [
      "\\root{a\\of b}\\of c",
      "\\root\\of x",
      "\\buildrel\\over x",
      "\\buildrel a\\over ''",
      "\\buildrel a% \\overline \\over b",
    ],
    rejected: [
      "\\root a",
      "\\root a\\of",
      "\\root \\left(a% \\of b\n\\right) \\of c",
      "\\buildrel a",
      "\\buildrel a\\over",
    ],
  },
  {
    name: "Braces in comments and literal tokens pair to find the end of a range",
    accepted: [
      "\\hat{%{\n{%}\n}}",
      "\\frac{\\verb|{|%}\n}{b}",
      "\\sqrt[a%{\nb%}\n]{c}",
      "\\text{\\(%{\n\\)%}\n\\)}",
      "\\text{{%}\n%{\n}}",
      "\\begin{CD}A@>%{\n>%}\n>b>B\\end{CD}",
      "\\cases{a&%{\n%}\n}",
      "\\root \\char`{a% \\of} \\of b",
      "\\root \\let\\x={a% \\of} \\of b",
      "\\root a%{\n\\def\\x}{} % \\of b",
      "\\root a%{\n\\def\\x\\{y} % \\of b",
      "\\root {\\verb!}!%{\n} % \\of b",
    ],
    rejected: [
      "\\hat{%{\n}",
      "\\frac{\\verb|}|}{b}",
      "\\sqrt[a%{\nb]{c}",
      "\\text{$%{\n$}",
      "\\text{a{\\char`}}b}",
      "\\newcommand\\x[1][}]{a}",
      "\\root \\char`\\{a% \\of} \\of b",
      "\\root \\let\\x={a% \\of b",
      "\\root \\verb!}! \\of b",
    ],
  },
  {
    name: "Backslashes pair from the start of the enclosing argument even across a verbatim delimiter",
    accepted: [
      String.raw`{\verb\a\}`,
      String.raw`\hat{\verb\\}`,
      String.raw`\hat{\verb\a\\{x\verb!}!}`,
      String.raw`\hat{\verb\a\{x\verb!{!}}`,
      String.raw`\hat{\verb!{!\verb\a\\}x}`,
      String.raw`\text{$\verb\a\$x$}`,
      String.raw`\text{\(\verb\a\\)x\)}`,
      String.raw`\root\verb\a\\\of b`,
      String.raw`\root\verb\a\\\often\of b`,
    ],
    rejected: [
      String.raw`{\verb\a\\}`,
      String.raw`\hat{\verb\a\}`,
      String.raw`\hat{\verb\\\}`,
      String.raw`\hat{\verb|a|\}`,
      String.raw`\hat{\verb\a\\{x}`,
      String.raw`\hat{\verb\a\\alpha\}`,
      String.raw`\root\verb\a\\of b`,
      String.raw`\sqrt[\verb\a\]x`,
    ],
  },
  {
    name: "A separator overlapping the verbatim delimiter belongs to the verbatim",
    accepted: [
      String.raw`\root\verb\a\of x\of b`,
      String.raw`\buildrel\verb\a\over x\over b`,
      String.raw`\text{\(\verb\a\)x\)}`,
    ],
    rejected: [String.raw`\root\verb\a\of x`],
  },
  {
    name: "A toggle ends at its marker and may be empty",
    accepted: ["\\toggle\\endtoggle", "\\toggle{a}b\\endtoggle", "\\endtoggle"],
    rejected: ["\\toggle{a}", "\\toggle a\\frac12\\endtoggle"],
  },
  {
    name: "Rules need a cell without preceding elements",
    accepted: [
      "\\matrix{\\hline a}",
      "\\matrix{a&\\hline b}",
      "\\matrix{\\bf\\hline a}",
      "\\matrix{\\hline\\hline}",
      "\\matrix{\\hfil a\\hfil}",
    ],
    rejected: ["\\matrix{a\\hline}", "\\matrix{\\large\\hline a}", "\\hline"],
  },
  {
    name: "Only rows accept an unspaced skip and the control word for a line break",
    accepted: [
      "a\\\\b",
      "\\matrix{a\\cr b}",
      "\\matrix{a\\\\[1em]b}",
      "\\matrix{a\\\\ [b]}",
      "\\matrix{a\\cr[b]}",
    ],
    rejected: [
      "a\\cr b",
      "{a\\cr b}",
      "\\matrix{a\\\\[b]}",
      "\\matrix{{a\\cr b}}",
    ],
  },
  {
    name: "The second cell of a case distinction is text and ends the row",
    accepted: [
      "\\cases{a&b $x^2$}",
      "\\cases{a&\\text{b}}",
      "\\cases{&}",
      "\\cases{a&b\\cr c&d\\\\}",
    ],
    rejected: [
      "\\cases{a&b^2}",
      "\\cases{a&\\alpha}",
      "\\cases{a&b&c}",
      "\\cases{a&b%c&d\n}",
    ],
  },
  {
    name: "An arrow repeats its mark three times",
    accepted: [
      "\\begin{CD}A@>>>B\\end{CD}",
      "\\begin{CD}A@ <{<}<<B\\end{CD}",
      "\\begin{CD}@.5\\end{CD}",
      "\\begin{CD}@\u3000V\u3000a V V\\end{CD}",
      "\\begin{CD}@A a%A\nA A\\end{CD}",
    ],
    rejected: [
      "\\begin{CD}A@>a>B\\end{CD}",
      "\\begin{CD}A@V{V}V\\end{CD}",
      "\\begin{CD}@>a&>>\\end{CD}",
    ],
  },
  {
    name: "An arrow label must end with a complete command",
    accepted: [
      String.raw`\begin{CD}a@A\verb\a\\limitsA xA b\end{CD}`,
      String.raw`\begin{CD}a@V\verb\a\Vx VVb\end{CD}`,
      String.raw`\begin{CD}a@>\verb\a\\>>b\end{CD}`,
    ],
    rejected: [
      String.raw`\begin{CD}a@A\verb\a\\hatA xA b\end{CD}`,
      String.raw`\begin{CD}a@V\verb\a\\verbV xV xV xV b\end{CD}`,
      String.raw`\begin{CD}a@A\verb\a\AxAAb\end{CD}`,
    ],
  },
  {
    name: "An environment name is a token or a balanced group without backslashes",
    accepted: [
      "\\begin a x\\end a",
      "\\begin{}x\\end{}",
      "\\begin{a{b}%}x\\end{a{b}%}",
      "\\newenvironment{a b}{(}{)}\\begin{a b}x\\end{a b}",
    ],
    rejected: [
      "\\begin{a\\b}x\\end{a\\b}",
      "\\begin{matrix}x\\end{pmatrix}",
      "\\begin{matrix}x\\end{matrix }",
      "\\begin{matrix}x\\end{foo}",
      "\\begin{foo}x",
    ],
  },
  {
    name: "An indentation takes up to three lengths and three alignments",
    accepted: [
      "\\begin{indentalign}{}x\\end{indentalign}",
      "\\begin{indentalign}l x\\end{indentalign}",
      "\\begin{indentalign}[1em][][2em]{lcr}x\\end{indentalign}",
    ],
    rejected: [
      "\\begin{indentalign}{lcrl}x\\end{indentalign}",
      "\\begin{indentalign}{l r}x\\end{indentalign}",
      "\\begin{indentalign}[][][][]{l}x\\end{indentalign}",
    ],
  },
  {
    name: "A definition needs a name, integer counts and a replacement",
    accepted: [
      "\\newcommand*\\f{x}",
      "\\newcommand{f}{x}",
      "\\newcommand\\f[2][a]{#1#2}",
      "\\def\\f#1.#2{x}",
      "\\let\\f= a",
      "\\let\\f=",
      "\\let\\f}",
      "\\hat{\\let\\f}",
      "\\sqrt[\\let\\f=]{x}",
      "\\text{$\\let\\f$}",
      "\\root\\let\\f\\of x",
      "\\newenvironment{e}[1][a]{#1}{}",
      "\\newcolumntype{d}[1][{x}",
      "\\DeclareMathOperator*\\f{a}",
    ],
    rejected: [
      "\\newcommand\\f",
      "\\newcommand\\f[a]{x}",
      "\\newcommand\\f[2",
      "\\def\\f",
      "\\matrix{\\let\\f}",
      "\\def f{x}",
      "\\def\\f#a{x}",
      "\\def\\f#\u30001{x}",
      "\\newenvironment{e}{(}",
      "\\newcommand{\\f\\g}{x}",
    ],
  },
  {
    name: "An arrow definition needs two paddings and a code",
    accepted: [
      "\\Newextarrow\\a{5,10}{0x21D4}",
      "\\Newextarrow{\\a}{5,10}{8660}",
      "\\Newextarrow{\\a}{5,10}8",
    ],
    rejected: [
      "\\Newextarrow{\\a}{5}{8660}",
      "\\Newextarrow{\\a}{5,10}{x21D4}",
      "\\Newextarrow{\\a}{5, 10}{8660}",
      "\\Newextarrow{\\a}{5,10}",
    ],
  },
  {
    name: "A dimension is a decimal number with a known unit",
    accepted: [
      "\\kern1em",
      "\\kern+.5em",
      "\\kern-,5em",
      "\\kern 1.em",
      "\\kern{ 1 em }",
      "\\kern1mux",
      "\\kern1 em",
      "\\kern\u30001\u3000em",
    ],
    rejected: [
      "\\kern1",
      "\\kern1foo",
      "\\kern--1em",
      "\\kern.em",
      "\\kern{1em",
      "\\kern\\foo",
      "\\kern+ 1em",
      "\\kern+\u30001em",
      "\\kern1. 5em",
      "\\kern%\n1em",
    ],
  },
  {
    name: "A character code follows its base",
    accepted: [
      "\\char65",
      "\\char'101",
      '\\char"41',
      "\\char`a",
      "\\char`\\ ",
      "\\char`\\\\",
      "\\unicode{x41}",
      "\\unicode{0x41}",
      "\\unicode[.5,0.1]{65}",
      "\\unicode3",
      "\\U{1F600}",
    ],
    rejected: [
      "\\char",
      '\\char"g',
      "\\char'8",
      '\\char"\u300041',
      "\\char`",
      "\\char`\n",
      "\\char`\\ab",
      "\\unicode{g}",
      "\\unicode{x}",
      "\\unicode{ x41 y}",
      "\\U{41g}",
      "\\U{1234567}",
    ],
  },
  {
    name: "A sequent keeps its center mark between dollar signs",
    accepted: [
      "\\UnaryInf$\\fCenter$",
      "\\Axiom$a\\\\\\fCenter b$",
      "\\Axiom$a%\\\\fCenter b$",
      "\\Axiom$\\char`\\\\fCenter b$",
    ],
    rejected: [
      "\\Axiom$a$",
      "\\Axiom{a\\fCenter b}",
      "\\Axiom$a\\fCenter b",
      "\\Axiom\x24{a\\\\fCenter b}$",
    ],
  },
  {
    name: "A box takes the next item",
    accepted: [
      "\\raise1em x",
      "\\raise1em\\bf x",
      "\\raise1em^2",
      "\\raise1em\\displaystyle",
      "\\braket x",
      "\\braket\\bf\\over x",
      "\\braket{a|b}",
      "\\Braket{a|b|c}",
    ],
    rejected: [
      "\\raise1em",
      "\\raise x",
      "\\raise1em}",
      "\\braket",
      "\\braket\\bf",
    ],
  },
];

for (const { name, accepted, rejected } of conditions) {
  test(name, () => {
    const parser = createParser();
    for (const source of accepted)
      assert.equal(parser.parse(source).rootNode.hasError, false, source);
    for (const source of rejected)
      assert.equal(parser.parse(source).rootNode.hasError, true, source);
  });
}

test("Editing the fraction name changes argument ownership and a missing argument can be restored", () => {
  const root = checkHistory("\\frac{a}{b}", [
    { startIndex: 5, insert: "x" },
    { startIndex: 5, remove: "x" },
    { startIndex: 8, remove: "{b}" },
    { startIndex: 8, insert: "2" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(
    root.firstNamedChild?.childForFieldName("denominator")?.text,
    "2",
  );
});

test("Inserting a definition preserves the relative ranges of the next control sequence and groups", () => {
  const prefix = "\\def\\foo{\\frac}";
  const source = "\\foo{a}{b}";
  const root = checkHistory(source, [{ startIndex: 0, insert: prefix }]);
  assert.deepEqual(
    root.namedChildren
      .slice(1)
      .map((n) => [
        n.type,
        n.startIndex - prefix.length,
        n.endIndex - prefix.length,
      ]),
    [
      ["control_sequence", 0, 4],
      ["group", 4, 7],
      ["group", 7, 10],
    ],
  );
  assert.equal(
    checkHistory(prefix + source, [
      { startIndex: 0, remove: prefix },
    ]).toString(),
    "(formula (control_sequence name: (control_name)) (group (letter)) (group (letter)))",
  );
});

test("Verbatim delimiter replacement and deletion restore ordinary math", () => {
  const root = checkHistory("\\verb+{x}+y", [
    { startIndex: 5, remove: "+", insert: "|" },
    { startIndex: 9, remove: "+", insert: "|" },
    { startIndex: 9, remove: "|" },
    { startIndex: 9, insert: "|" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("verbatim_text")[0]?.text, "{x}");
  assert.equal(root.lastNamedChild?.text, "y");
});

test("Replacing a nested column separator with a row break leaves the outer alignment intact", () => {
  const root = checkHistory("\\begin{aligned}x&\\matrix{a&b}\\end{aligned}", [
    { startIndex: 26, remove: "&", insert: "\\\\" },
    { startIndex: 26, remove: "\\\\" },
    { startIndex: 26, insert: "&" },
    { startIndex: 16, remove: "&" },
    { startIndex: 16, insert: "&" },
  ]);
  assert.equal(root.hasError, false);
  assert.equal(root.descendantsOfType("row").length, 2);
  assert.equal(root.descendantsOfType("cell").length, 4);
});

test("Neither requiring physics nor using an autoloaded extension changes later command syntax", () => {
  const prefix = "\\require{physics}\\ce{H2O}";
  const source = "\\qty(x)\\pu{2 kg}";
  const root = checkHistory(source, [
    { startIndex: 0, insert: prefix },
    { startIndex: 0, remove: prefix },
  ]);
  assert.equal(root.hasError, false);
  assert.deepEqual(
    root.namedChildren.map((n) => n.type),
    ["control_sequence", "symbol", "letter", "symbol", "chemical_expression"],
  );
});
