// Checks every citation of src/allergens/de.json and lists the BLS 4.0 food each word names (so an
// application can link the same raw material to its nutrition values). A word is confirmed when the
// cited text has it as a whole word or as the first or last part of a compound (rules at `occurs`); a "variant" when it is another cited word with a plural ending or umlaut changed.
// "curated-trap" is no source and is not checked here. Prints what it cannot confirm; a human decides.
//
//   BLS foods: https://github.com/thereforejs/foods, data/foods/*.json (BLS 4.0, CC BY 4.0)
//   Texts: pdftotext -layout of
//     CELEX_02011R1169-<date>_DE_TXT.pdf (EUR-Lex), LeitsaetzeBrot.pdf, LeitsaetzeFeineBackwaren.pdf (BMLEH)
//   node scripts/vocabulary-sources.ts <foods dir> <1169.txt> <brot.txt> <fein.txt>

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const [foodsDir, regulation, brot, fein] = process.argv.slice(2);
if (!foodsDir || !regulation || !brot || !fein) {
  throw new Error(
    "usage: node scripts/vocabulary-sources.ts <foods dir> <1169.txt> <brot.txt> <fein.txt>",
  );
}

const normalize = (text: string) =>
  text
    .normalize("NFC")
    .toLocaleLowerCase("de-DE")
    .replaceAll("ß", "ss")
    // Words broken by the PDF layout: "Kau\u00ad\n   masse".
    .replace(/[\u00ad-]\s*\n\s*/g, "")
    .replace(/\s+/g, " ");

interface Food {
  code: string;
  name: { de: string };
}
const foods: Food[] = readdirSync(foodsDir)
  .filter((file) => file.endsWith(".json"))
  .map((file) => JSON.parse(readFileSync(join(foodsDir, file), "utf8")));
const blsText = normalize(foods.map((food) => food.name.de).join("\n"));
const texts: Record<string, string> = {
  "annex-ii": normalize(readFileSync(regulation, "utf8")),
  "annex-vii": normalize(readFileSync(regulation, "utf8")),
  "ls-brot": normalize(readFileSync(brot, "utf8")),
  "ls-fein": normalize(readFileSync(fein, "utf8")),
  bls: blsText,
};

const vocabulary = JSON.parse(
  readFileSync(new URL("../src/allergens/de.json", import.meta.url), "utf8"),
);
const cited: Record<string, string[]> = vocabulary.wordSources;
const vocabularyWords = new Set(Object.keys(cited).map(normalize));

const tokens = (text: string) => new Set(text.split(/[^\p{L}]+/u).filter(Boolean));
const words: Record<string, Set<string>> = Object.fromEntries(
  Object.entries(texts).map(([key, text]) => [key, tokens(text)]),
);
// A compound part needs a rest that is a word itself ("Hanf" in "Hanföl"), or, for words of 5 letters
// and more, a rest of 3 letters ("Kürbis" in "Kürbiskern"). "Rum" is not found in "Fagopyrum".
const occurs = (needle: string, inText: Set<string>) =>
  inText.has(needle) ||
  [...inText].some((token) => {
    const rest = token.startsWith(needle)
      ? token.slice(needle.length)
      : token.endsWith(needle)
        ? token.slice(0, -needle.length)
        : undefined;
    return (
      rest !== undefined && ((needle.length >= 5 && rest.length >= 3) || vocabularyWords.has(rest))
    );
  });

const stem = (word: string) =>
  normalize(word)
    .replace(/[äöü]/g, (char) => ({ ä: "a", ö: "o", ü: "u" })[char] ?? char)
    .replace(/[ens]+$/, "");
const stems = new Set(
  Object.entries(cited)
    .filter(([, keys]) => !keys.includes("variant"))
    .map(([word]) => stem(word)),
);

const unconfirmed: string[] = [];
const links: string[] = [];
for (const [word, keys] of Object.entries(cited)) {
  const needle = normalize(word);
  for (const key of keys) {
    const inText = words[key];
    if (inText && !occurs(needle, inText)) unconfirmed.push(`${word}: not in ${key}`);
    if (key === "variant" && !stems.has(stem(word))) unconfirmed.push(`${word}: no variant`);
  }
  // A food named by the word itself: "Mohn", "Mohn gemahlen", "Rosine/Sultanine (...)".
  const named = foods.filter((food) =>
    normalize(food.name.de)
      .split(/[,(]/)[0]!
      .split("/")
      .some((part) => part.trim() === needle || part.trim().startsWith(`${needle} `)),
  );
  named.sort((a, b) => a.name.de.length - b.name.de.length);
  const best = named.find((food) => / roh\b/.test(food.name.de)) ?? named[0];
  if (best) links.push(`${word}\t${best.code}\t${best.name.de}`);
}

console.log(`${unconfirmed.length} citations not confirmed by their text:`);
console.log(unconfirmed.join("\n"));
console.log(`\n${links.length} words name a BLS food:`);
console.log(links.join("\n"));
