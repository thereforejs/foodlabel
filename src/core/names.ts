// SPEC 4.5: flour is named without its type number ("Type 550" never appears on the label). Only
// after a flour word, so "Zucker Type 1" keeps what tells it apart.
const FLOUR = /(?:mehl|schrot|dunst|grieß|griess)$/iu;
const TYPE = /^typ(?:e)?$/iu;
const NUMBER = /^\d+(?:\/\d+)?$/u;

// One pass over words and their separators keeps it linear for any input.
export function labelName(name: string): string {
  const parts = name.trim().split(/([\s-]+)/u);
  const words = parts.filter((_, index) => index % 2 === 0);
  const separators = parts.filter((_, index) => index % 2 === 1);
  const kept: number[] = [];
  for (let index = 0; index < words.length; index++) {
    kept.push(index);
    if (!FLOUR.test(words[index]) || !TYPE.test(words[index + 1] ?? "")) continue;
    let end = index + 2;
    if (!NUMBER.test(words[end] ?? "")) continue;
    if (words[end + 1] === "/" && NUMBER.test(words[end + 2] ?? "")) end += 2;
    else if (/^\/\d+$/u.test(words[end + 1] ?? "")) end += 1;
    index = end;
  }
  return kept
    .map((index, at) => (at === 0 ? words[index] : `${separators[kept[at - 1]]}${words[index]}`))
    .join("");
}
