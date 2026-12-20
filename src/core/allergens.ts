import { ALLERGEN_IDS } from "../allergens/ids.ts";
import type {
  AllergenId,
  AllergenMatch,
  AllergenPiece,
  AllergenVocabulary,
} from "../types/index.ts";

const normalizeChar = (char: string) => char.toLocaleLowerCase("de-DE").replaceAll("ß", "ss");

export function normalizeTerm(term: string): string {
  return normalizeChar(term.normalize("NFC")).trim();
}

// Normalizing changes lengths ("ß" -> "ss"), so every normalized position remembers its origin.
function normalizeWithOrigin(name: string) {
  let text = "";
  const origin: number[] = [];
  let index = 0;
  for (const char of name) {
    const normalized = normalizeChar(char);
    text += normalized;
    for (let i = 0; i < normalized.length; i++) origin.push(index);
    index += char.length;
  }
  origin.push(index);
  return { text, origin };
}

interface Entry {
  allergens: AllergenId[];
  adds?: string | null;
  kind?: string;
  /** "Mehl", "Grieß": names a cereal unless the name names what it is made of. */
  form?: true;
  /** A form only a cereal or pseudo-cereal is made into: "Vollkorn". */
  grainForm?: true;
  /** What a form can be made of: "Kokos" (Kokosgrieß), "Mais"; a grain also for grain forms. */
  base?: "base" | "grain";
  /** "Protein", "Eiweiß": right after such a base in the same word, that base's protein. */
  protein?: "base" | "proteinBase";
  /** A base whose protein is sold as "…eiweiß": grains, legumes, potato, soy. */
  proteinBase?: true;
  /** A class name that can hide an allergen ("Ölsaaten"): known only to be refused. */
  refused?: true;
}

type Found = { start: number; end: number; entry: Entry };

// Level 0: what cancels a form; level 1: what cancels a grain form.
const LEVELS = [0, 1] as const;
type Level = (typeof LEVELS)[number];
const levelOf = (entry: Entry): Level => (entry.grainForm ? 1 : 0);
const cancels = (entry: Entry, level: Level) =>
  entry.base === "grain" || (level === 0 && entry.base === "base");

/** What a word's splits with the fewest pieces name. */
interface Split {
  /** Pieces of every such split, forms left out. */
  pieces: Found[];
  /** Forms of the splits that do not name what they are made of. */
  bare: Found[];
  /** Per level: every such split names what a form is made of. */
  based: [boolean, boolean];
}

export function createAllergenDetector(vocabulary: AllergenVocabulary) {
  const entries = new Map<string, Entry>();
  const grainForms = new Set((vocabulary.grainForms ?? []).map(normalizeTerm));
  const proteins = new Set((vocabulary.proteins ?? []).map(normalizeTerm));
  const eggWhite = new Set((vocabulary.eggWhite ?? []).map(normalizeTerm));
  const add = (term: string, entry: Entry) => {
    const key = normalizeTerm(term);
    const base = vocabulary.bases?.[term];
    entries.set(key, {
      ...entry,
      ...(base && { base: base.grain ? "grain" : "base" }),
      ...((base?.grain || base?.protein) && { proteinBase: true }),
      ...(entry.form && grainForms.has(key) && { grainForm: true }),
      ...(proteins.has(key) && { protein: eggWhite.has(key) ? "proteinBase" : "base" }),
    });
  };
  for (const term of vocabulary.neutral) add(term, { allergens: [] });
  for (const term of vocabulary.qualifiers ?? []) add(term, { allergens: [] });
  for (const term of vocabulary.refused ?? []) add(term, { allergens: [], refused: true });
  for (const id of ALLERGEN_IDS) {
    const words = vocabulary.allergens[id];
    for (const term of words.terms) {
      add(term, { allergens: [id], kind: normalizeTerm(words.kinds?.[term] ?? term) });
    }
    for (const [term, adds] of Object.entries(words.indirect ?? {})) {
      add(term, { allergens: [id], adds });
    }
    for (const [term, adds] of Object.entries(words.forms ?? {})) {
      add(term, { allergens: [id], adds, form: true });
    }
  }

  const longest = Math.max(...[...entries.keys()].map((term) => term.length));

  // Fewest pieces wins; all splits with that count are kept, so an ambiguous split declares rather
  // than hides. The splits are kept as a graph of steps, so the work stays linear in the word.
  function split(word: string): Split | undefined {
    const count: (number | undefined)[] = [];
    const steps: Found[][] = [];
    // Per level: some split from here on names nothing that cancels it.
    const open: [boolean[], boolean[]] = [[], []];
    count[word.length] = 0;
    for (const level of LEVELS) open[level][word.length] = true;
    for (let start = word.length - 1; start >= 0; start--) {
      for (let end = start + 1; end <= Math.min(word.length, start + longest); end++) {
        const entry = entries.get(word.slice(start, end));
        const rest = count[end];
        if (!entry || rest === undefined) continue;
        const current = count[start];
        if (current !== undefined && rest + 1 > current) continue;
        if (current === undefined || rest + 1 < current) {
          count[start] = rest + 1;
          steps[start] = [];
          for (const level of LEVELS) open[level][start] = false;
        }
        steps[start]?.push({ start, end, entry });
        for (const level of LEVELS) {
          if (!cancels(entry, level) && open[level][end]) open[level][start] = true;
        }
      }
    }
    if (count[0] === undefined) return undefined;

    // Forward over the steps: which positions a split reaches, and reaches without a base.
    const reached: boolean[] = [true];
    const plain: [boolean[], boolean[]] = [[true], [true]];
    // Every split reaching a position got there by a base: "Linsen" before "eiweiß".
    const afterBase: (boolean | undefined)[] = [false];
    const afterProteinBase: (boolean | undefined)[] = [false];
    const pieces: Found[] = [];
    const bare: Found[] = [];
    for (let start = 0; start < word.length; start++) {
      if (!reached[start]) continue;
      for (const found of steps[start] ?? []) {
        const { entry, end } = found;
        reached[end] = true;
        afterBase[end] = (afterBase[end] ?? true) && entry.base !== undefined;
        afterProteinBase[end] = (afterProteinBase[end] ?? true) && entry.proteinBase === true;
        for (const level of LEVELS) {
          if (plain[level][start] && !cancels(entry, level)) plain[level][end] = true;
        }
        const level = levelOf(entry);
        // "Linseneiweiß" is protein, "Kokoseiweiß" may be egg white (macaroons): in doubt, egg.
        const after = entry.protein === "proteinBase" ? afterProteinBase : afterBase;
        if (entry.protein && after[start]) continue;
        if (entry.refused) return undefined;
        if (!entry.form) pieces.push(found);
        else if (plain[level][start] && open[level][end]) bare.push(found);
      }
    }
    return { pieces, bare, based: [!open[0][0], !open[1][0]] };
  }

  return function detect(name: string): AllergenMatch {
    const { text, origin } = normalizeWithOrigin(name.normalize("NFC"));
    const parts: { at: number; best: Split; before?: Split }[] = [];
    const unknown: string[] = [];
    let before: Split | undefined;
    for (const match of text.matchAll(/[^\s-]+/g)) {
      const word = match[0];
      const best = /^\d+$/.test(word) ? undefined : split(word);
      if (best) parts.push({ at: match.index, best, before });
      else if (!/^\d+$/.test(word)) unknown.push(word);
      before = best;
    }
    // A form names a cereal unless its own word or the part right before it names what it is made
    // of: "Kokosgrieß", "Kokos-Grieß" and "Dinkel Vollkornmehl" are coconut and spelt, but
    // "Vanillegrieß", "Grieß Kokos" and "Hefe Vollkornmehl" are still cereal (Leitsätze für Brot und
    // Kleingebäck 1.1.9, 1.1.10; Feine Backwaren 1.1.8).
    const pieces: AllergenPiece[] = parts
      .flatMap(({ at, best, before }) =>
        [...best.pieces, ...best.bare.filter((found) => !before?.based[levelOf(found.entry)])].map(
          (found) => ({
            at,
            found,
          }),
        ),
      )
      .flatMap(({ at, found: { start, end, entry } }) =>
        entry.allergens.map((allergen) => {
          const piece = { allergen, start: origin[at + start], end: origin[at + end] };
          return entry.adds !== undefined
            ? { ...piece, adds: entry.adds }
            : { ...piece, kind: entry.kind };
        }),
      )
      .sort((a, b) => a.start - b.start || a.end - b.end);
    const ids = new Set(pieces.map((piece) => piece.allergen));
    return { allergens: ALLERGEN_IDS.filter((id) => ids.has(id)), unknown, pieces };
  };
}
