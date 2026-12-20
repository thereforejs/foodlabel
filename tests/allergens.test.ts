import fc from "fast-check";
import { describe, expect, test } from "vite-plus/test";
import de from "../src/allergens/de.json" with { type: "json" };
import { ALLERGEN_IDS } from "../src/allergens/ids.ts";
import { createAllergenDetector, normalizeTerm } from "../src/core/allergens.ts";
import type { AllergenVocabulary } from "../src/types/index.ts";

const vocabulary: AllergenVocabulary = de;
const detector = createAllergenDetector(vocabulary);
const detect = (name: string) => {
  const { allergens, unknown } = detector(name);
  return { allergens, unknown };
};

describe("vocabulary de", () => {
  test("every term lives in exactly one list", () => {
    const lists = [
      ...ALLERGEN_IDS.map((id) => de.allergens[id].terms),
      ...ALLERGEN_IDS.map((id) => Object.keys(vocabulary.allergens[id].indirect ?? {})),
      de.neutral,
    ];
    const seen = new Map<string, number>();
    for (const term of lists.flat())
      seen.set(normalizeTerm(term), (seen.get(normalizeTerm(term)) ?? 0) + 1);
    expect([...seen].filter(([, count]) => count > 1)).toEqual([]);
  });
});

describe("vocabulary kinds", () => {
  test("every variant and every base form is a term of its allergen", () => {
    for (const id of ALLERGEN_IDS) {
      const { terms, kinds = {} } = vocabulary.allergens[id];
      for (const [variant, base] of Object.entries(kinds)) {
        expect(terms).toContain(variant);
        expect(terms).toContain(base);
      }
    }
  });
});

describe("detect", () => {
  test("real recipe", () => {
    expect(detect("Roggenmehl")).toEqual({ allergens: ["gluten"], unknown: [] });
    expect(detect("Weizenmehl")).toEqual({ allergens: ["gluten"], unknown: [] });
    expect(detect("Weizenerzeugnisse")).toEqual({ allergens: ["gluten"], unknown: [] });
    expect(detect("Malze")).toEqual({ allergens: ["gluten"], unknown: [] });
    expect(detect("Glukose-Fructose-Sirup")).toEqual({ allergens: [], unknown: [] });
    expect(detect("Salz")).toEqual({ allergens: [], unknown: [] });
    expect(detect("Wasser")).toEqual({ allergens: [], unknown: [] });
  });

  test("typos are unknown, never guessed", () => {
    expect(detect("Roggenmmehl")).toEqual({ allergens: [], unknown: ["roggenmmehl"] });
    expect(detect("Glukose-Fructose-Sirpu")).toEqual({ allergens: [], unknown: ["sirpu"] });
  });

  test.each([
    ["Milchsäure", []],
    ["Kokosmilch", []],
    ["Kakaobutter", []],
    ["Muskatnuss", []],
    ["Erdmandel", []],
    ["Erdnussbutter", ["peanuts"]],
    ["Mandelmilch", ["nuts"]],
    ["Tintenfisch", ["molluscs"]],
    ["Weizeneiweiß", ["gluten"]],
    ["Lupineneiweiß", ["lupin"]],
    ["Maisgrieß", []],
    ["Grieß", ["gluten"]],
    ["Buttermilch", ["milk"]],
    ["Sojalecithin", ["soybeans"]],
  ])("trap %s", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });

  test("Buchweizen is not wheat", () => {
    expect(detect("Buchweizen").allergens).toEqual([]);
  });

  test("allergens come in Annex II order", () => {
    expect(detect("Senf Sesam Milch Weizen")).toEqual({
      allergens: ["gluten", "milk", "mustard", "sesame"],
      unknown: [],
    });
  });

  test("case, ß and whitespace do not matter", () => {
    expect(detect("  WEIZENEIWEISS ")).toEqual(detect("Weizeneiweiß"));
    expect(detect("Weizenmehl Type 550")).toEqual({ allergens: ["gluten"], unknown: [] });
  });
});

describe("pieces", () => {
  test("positions point into the original name, also after ß became ss", () => {
    const name = "Süßmolke-Weizenmehl";
    const { pieces } = detector(name);
    expect(pieces.map((piece) => [name.slice(piece.start, piece.end), piece.adds])).toEqual([
      ["molke", "Milch"],
      ["Weizen", undefined],
    ]);
  });

  test("an open source is marked with null", () => {
    expect(detector("Gerstenmalz").pieces.map((piece) => piece.adds)).toEqual([undefined, null]);
  });
});

describe("properties", () => {
  const terms = ALLERGEN_IDS.flatMap((id) =>
    de.allergens[id].terms.map((term) => [id, term] as const),
  );

  test("an unknown prefix never yields a match (Buchweizen class)", () => {
    const prefix = fc.string({ minLength: 1, unit: fc.constantFrom("q", "x", "j") });
    fc.assert(
      fc.property(prefix, fc.constantFrom(...terms), (p, [, term]) => {
        const result = detect(p + term);
        expect(result.allergens).toEqual([]);
        expect(result.unknown).toHaveLength(1);
      }),
    );
  });

  test("an allergen term followed by a neutral piece keeps its allergen", () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...terms),
        fc.constantFrom("mehl", "pulver", "extrakt"),
        ([id, term], tail) => {
          expect(detect(term + tail).allergens).toContain(id);
        },
      ),
    );
  });
});
