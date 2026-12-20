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
  /** "Mehl", "Grieß": names the cereal only where no food is named before it. */
  form?: true;
  /** "Vollkorn", "Speise", "Type": names no food. */
  qualifier?: true;
}

type Found = { start: number; end: number; entry: Entry };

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

  // Fewest pieces wins; every split with that count is kept, so an ambiguous split declares rather
  // than hides.
  function split(word: string): Found[][] | undefined {
    const best: ({ count: number; splits: Found[][] } | undefined)[] = [];
    best[word.length] = { count: 0, splits: [[]] };
    for (let start = word.length - 1; start >= 0; start--) {
      for (let end = start + 1; end <= word.length; end++) {
        const entry = entries.get(word.slice(start, end));
        const rest = best[end];
        if (!entry || !rest) continue;
        const count = rest.count + 1;
        const splits = rest.splits.map((pieces) => [{ start, end, entry }, ...pieces]);
        const current = best[start];
        if (!current || count < current.count) best[start] = { count, splits };
        else if (count === current.count) current.splits.push(...splits);
      }
    }
    return best[0]?.splits;
  }

  // "Kokosgrieß" is coconut, "Vollkornmehl" is cereal: a form adds its cereal only when the split
  // names no food (Leitsätze für Brot und Kleingebäck 1.1.9).
  function named(pieces: Found[]): Found[] {
    const food = pieces.some(({ entry }) => !entry.form && !entry.qualifier);
    return food ? pieces.filter(({ entry }) => !entry.form) : pieces;
  }

  return function detect(name: string): AllergenMatch {
    const { text, origin } = normalizeWithOrigin(name.normalize("NFC"));
    const pieces: AllergenPiece[] = [];
    const seen = new Set<string>();
    const unknown: string[] = [];
    for (const match of text.matchAll(/[^\s-]+/g)) {
      const word = match[0];
      if (/^\d+$/.test(word)) continue;
      const splits = split(word);
      if (!splits) {
        unknown.push(word);
        continue;
      }
      for (const { start, end, entry } of splits.flatMap(named)) {
        for (const allergen of entry.allergens) {
          const at = {
            allergen,
            start: origin[match.index + start],
            end: origin[match.index + end],
          };
          const key = `${allergen} ${at.start} ${at.end}`;
          if (seen.has(key)) continue;
          seen.add(key);
          if (entry.adds !== undefined) pieces.push({ ...at, adds: entry.adds });
          else pieces.push({ ...at, kind: entry.kind });
        }
      }
    }
    const ids = new Set(pieces.map((piece) => piece.allergen));
    return { allergens: ALLERGEN_IDS.filter((id) => ids.has(id)), unknown, pieces };
  };
}
