import data from "./properties.json" with { type: "json" };
import { mergeRanges } from "./ranges.js";

export const unicodeVersion = data.version;
export const spaces = mergeRanges([
  ...data.properties.Space_Separator,
  [0x09, 0x0d],
  [0x2028, 0x2029],
  [0xfeff, 0xfeff],
]);
export const layoutSpaces = [
  [0x09, 0x0a],
  [0x0d, 0x0d],
  [0x20, 0x20],
  [0xa0, 0xa0],
];
