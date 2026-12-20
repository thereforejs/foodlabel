// Checks that every word of src/allergens/de.json occurs in the sources it cites, and lists the
// BLS 4.0 foods named by each word (so an application can link the same raw material to its
// nutrition values). Prints what it cannot confirm; a human decides.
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

const known = new Set(
  Object.entries(cited)
    .filter(([, keys]) => !keys.includes("compound"))
    .map(([word]) => normalize(word)),
);
const isCompound = (word: string) =>
  Array.from({ length: word.length }, (_, index) => index).some(
    (index) => known.has(word.slice(0, index)) && known.has(word.slice(index)),
  );

const unconfirmed: string[] = [];
const links: string[] = [];
for (const [word, keys] of Object.entries(cited)) {
  const needle = normalize(word);
  for (const key of keys) {
    const text = texts[key];
    if (text !== undefined && !text.includes(needle)) unconfirmed.push(`${word}: not in ${key}`);
    if (key === "compound" && !isCompound(needle)) unconfirmed.push(`${word}: no compound`);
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
