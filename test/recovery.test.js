import assert from "node:assert/strict";
import { test } from "node:test";
import { buildParser, createTreeSitter } from "../scripts/tree-sitter.js";

const cases = [
  {
    name: "An unmatched close leaves the surrounding math tokens outside the error",
    prefix: "p+x",
    insert: "}",
    suffix: " x+y=\\alpha z",
    errorBounds: [3, 4],
    retained: [
      ["letter", 2, 3],
      ["letter", 5, 6],
      ["symbol", 6, 7],
      ["letter", 7, 8],
      ["builtin", 9, 15],
    ],
  },
  {
    name: "A stray parameter marker leaves the group closed and the following sum intact",
    prefix: "{a",
    insert: "#",
    suffix: "}b+c",
    errorBounds: [2, 3],
    retained: [
      ["group", 0, 4],
      ["letter", 4, 5],
      ["symbol", 5, 6],
      ["letter", 6, 7],
    ],
  },
  {
    name: "An unclosed group retains its contents and supplies the missing close at EOF",
    prefix: "{x+y",
    remove: "}",
    errorBounds: [4, 4],
    retained: [
      ["group", 0, 4],
      ["letter", 3, 4],
      ['MISSING: "}"', 4, 4],
    ],
  },
  {
    name: "Removing an exponent argument confines the damage to the script marker",
    prefix: "\\hat{x^",
    remove: "2",
    suffix: "}z",
    errorBounds: [6, 7],
    retained: [
      ["group", 4, 8],
      ["letter", 5, 6],
      ["letter", 8, 9],
    ],
  },
  {
    name: "A stray marker before a matrix row break preserves both rows and cells",
    prefix: "\\matrix{a",
    insert: "#",
    suffix: "\\\\d}",
    errorBounds: [9, 10],
    retained: [
      ["row", 8, 9],
      ["cell", 8, 9],
      ["row_separator", 10, 12],
      ["row", 12, 13],
      ["cell", 12, 13],
    ],
  },
  {
    name: "A stray marker after inline math preserves the text argument boundary",
    prefix: "\\text{a $x$",
    insert: "#",
    suffix: "}z",
    errorBounds: [11, 12],
    retained: [
      ["text_group", 5, 13],
      ["text", 6, 8],
      ["inline_math", 8, 11],
      ["letter", 13, 14],
    ],
  },
  {
    name: "Five unclosed groups leave the preceding sum outside the error",
    prefix: "p+q {{{{{x",
    remove: "}}}}}",
    errorBounds: [4, 10],
    retained: [
      ["letter", 0, 1],
      ["symbol", 1, 2],
      ["letter", 2, 3],
    ],
  },
  {
    name: "A truncated delimiter pair preserves its prefix and recognizes the inner sum",
    prefix: "p+\\left(x+y",
    remove: "\\right)",
    errorBounds: [2, 11],
    retained: [
      ["letter", 0, 1],
      ["left_delimiter", 2, 8],
      ["letter", 8, 9],
      ["symbol", 9, 10],
      ["letter", 10, 11],
    ],
  },
  {
    name: "A truncated environment preserves the prefix and recognizes its cells",
    prefix: "p+\\begin{matrix}a&b x+y",
    remove: "\\end{matrix}",
    errorBounds: [2, 23],
    retained: [
      ["letter", 0, 1],
      ["cell", 16, 17],
      ["cell", 18, 23],
      ["letter", 22, 23],
    ],
  },
];

test("UTF-8 recovery limits damage and repair restores the fresh CST", async (t) => {
  using runner = createTreeSitter();
  const library = buildParser(runner);
  function parse(input, status, edits = []) {
    const result = runner.run(
      [
        "parse",
        "--lib-path",
        library,
        "--lang-name",
        "mathjax",
        "--encoding",
        "utf8",
        "--cst",
        ...edits,
      ],
      { input },
    );
    assert.ifError(result.error);
    assert.equal(result.status, status, result.stderr || result.stdout);
    return result.stdout.split(/\r?\nstdin\t/)[0];
  }

  for (const {
    name,
    prefix,
    remove = "",
    insert = "",
    suffix = "",
    errorBounds,
    retained,
  } of cases) {
    await t.test(name, () => {
      const source = prefix + remove + suffix;
      const fresh = parse(source, 0);
      const damaged = parse(prefix + insert + suffix, 1);
      const nodes = Array.from(
        damaged.matchAll(
          /^0:(\d+) +- 0:(\d+) +(?:[a-z_]+: )?•?(MISSING: (?:"[^"]+"|\w+)|\w+)/gm,
        ),
        ([, start, end, type]) => ({
          type,
          start: Number(start),
          end: Number(end),
        }),
      );
      const artifacts = nodes.filter(
        ({ type }) => type === "ERROR" || type.startsWith("MISSING:"),
      );
      assert.ok(artifacts.length, damaged);
      for (const { start, end } of artifacts) {
        assert.ok(start >= errorBounds[0] && end <= errorBounds[1], damaged);
      }
      for (const [type, start, end] of retained) {
        assert.ok(
          nodes.some(
            (node) =>
              node.type === type && node.start === start && node.end === end,
          ),
          `missing ${type} [${start}, ${end}]\n${damaged}`,
        );
      }

      const byte = Buffer.byteLength(prefix);
      const damage = `${byte} ${Buffer.byteLength(remove)} ${insert}`;
      const repair = `${byte} ${Buffer.byteLength(insert)} ${remove}`;
      assert.equal(parse(source, 0, ["--edits", damage, repair]), fresh);
    });
  }
});
