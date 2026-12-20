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
  /** "Mehl", "Grieß": names the cereal only when the name names no food anywhere. */
  form?: true;
  /** "Vollkorn", "Speise", "Type": names no food. */
  qualifier?: true;
}

type Found = { start: number; end: number; entry: Entry };

/** What a word's splits with the fewest pieces name. */
interface Split {
  /** Pieces of every such split, forms left out. */
  pieces: Found[];
  /** Forms of the splits that name no food. */
  bare: Found[];
  /** Some such split names no food (only forms and qualifiers). */
  foodless: boolean;
}

const isFood = (entry: Entry) => !entry.form && !entry.qualifier;

export function createAllergenDetector(vocabulary: AllergenVocabulary) {
  const entries = new Map<string, Entry>();
  for (const term of vocabulary.neutral) entries.set(normalizeTerm(term), { allergens: [] });
  for (const term of vocabulary.qualifiers ?? []) {
    entries.set(normalizeTerm(term), { allergens: [], qualifier: true });
  }
  for (const id of ALLERGEN_IDS) {
    const words = vocabulary.allergens[id];
    for (const term of words.terms) {
      const kind = normalizeTerm(words.kinds?.[term] ?? term);
      entries.set(normalizeTerm(term), { allergens: [id], kind });
    }
    for (const [term, adds] of Object.entries(words.indirect ?? {})) {
      entries.set(normalizeTerm(term), { allergens: [id], adds });
    }
    for (const [term, adds] of Object.entries(words.forms ?? {})) {
      entries.set(normalizeTerm(term), { allergens: [id], adds, form: true });
    }
  }

  const longest = Math.max(...[...entries.keys()].map((term) => term.length));

  // Fewest pieces wins; all splits with that count are kept, so an ambiguous split declares rather
  // than hides. The splits are kept as a graph of steps, so the work stays linear in the word.
  function split(word: string): Split | undefined {
    const count: (number | undefined)[] = [];
    const steps: Found[][] = [];
    const foodless: boolean[] = [];
    count[word.length] = 0;
    foodless[word.length] = true;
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
          foodless[start] = false;
        }
        steps[start]?.push({ start, end, entry });
        if (!isFood(entry) && foodless[end]) foodless[start] = true;
      }
    }
    if (count[0] === undefined) return undefined;

    // Forward over the steps: which positions a split reaches, and which it reaches naming no food.
    const reached: boolean[] = [true];
    const plain: boolean[] = [true];
    const pieces: Found[] = [];
    const bare: Found[] = [];
    for (let start = 0; start < word.length; start++) {
      if (!reached[start]) continue;
      for (const found of steps[start] ?? []) {
        reached[found.end] = true;
        if (plain[start] && !isFood(found.entry)) plain[found.end] = true;
        if (isFood(found.entry)) pieces.push(found);
        else if (found.entry.form && plain[start] && foodless[found.end]) bare.push(found);
      }
    }
    return { pieces, bare, foodless: foodless[0] ?? false };
  }

  return function detect(name: string): AllergenMatch {
    const { text, origin } = normalizeWithOrigin(name.normalize("NFC"));
    const parts: { at: number; best: Split }[] = [];
    const unknown: string[] = [];
    for (const match of text.matchAll(/[^\s-]+/g)) {
      const word = match[0];
      if (/^\d+$/.test(word)) continue;
      const best = split(word);
      if (best) parts.push({ at: match.index, best });
      else unknown.push(word);
    }
    // "Kokos-Grieß" is coconut, "Dinkel Vollkornmehl" spelt, "Vollkornmehl" a cereal not named: a
    // form names its cereal only when no part of the name names a food (Leitsätze für Brot und
    // Kleingebäck 1.1.9).
    const food = parts.some(({ best }) => !best.foodless);
    const pieces: AllergenPiece[] = parts
      .flatMap(({ at, best }) =>
        [...best.pieces, ...(food ? [] : best.bare)].map((found) => ({
          at,
          found,
        })),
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
