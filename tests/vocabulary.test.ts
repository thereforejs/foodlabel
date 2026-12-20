import { describe, expect, test } from "vite-plus/test";
import de from "../src/allergens/de.json" with { type: "json" };
import { ALLERGEN_IDS } from "../src/allergens/ids.ts";
import { createAllergenDetector, normalizeTerm } from "../src/core/allergens.ts";
import { createDeclaration } from "../src/output/declaration.ts";
import type { AllergenId, AllergenVocabulary, Ingredient } from "../src/types/index.ts";

const vocabulary: AllergenVocabulary = de;
const detector = createAllergenDetector(vocabulary);
const detect = (name: string) => {
  const { allergens, unknown } = detector(name);
  return { allergens, unknown };
};

const none: AllergenId[] = [];

// Real bakery raw materials and ingredient names, as written on supplier specifications and labels.
const bakery: [string, AllergenId[]][] = [
  // cereals and cereal products
  ["Weizenmehl", ["gluten"]],
  ["Roggenmehl", ["gluten"]],
  ["Roggenvollkornmehl", ["gluten"]],
  ["Weizenvollkornmehl", ["gluten"]],
  ["Roggenschrot", ["gluten"]],
  ["Roggenvollkornschrot", ["gluten"]],
  ["Roggenbackschrot", ["gluten"]],
  ["Weizenvollkornschrot", ["gluten"]],
  ["Haferschrot", ["gluten"]],
  ["Gerstenschrot", ["gluten"]],
  ["Haferflocken", ["gluten"]],
  ["Weizenflocken", ["gluten"]],
  ["Roggenflocken", ["gluten"]],
  ["Dinkelflocken", ["gluten"]],
  ["Dinkelmehl", ["gluten"]],
  ["Dinkelvollkornmehl", ["gluten"]],
  ["Emmervollkornmehl", ["gluten"]],
  ["Einkornmehl", ["gluten"]],
  ["Hartweizengrieß", ["gluten"]],
  ["Weichweizengrieß", ["gluten"]],
  ["Weizendunst", ["gluten"]],
  ["Weizenkleie", ["gluten"]],
  ["Haferkleie", ["gluten"]],
  ["Weizenspeisekleie", ["gluten"]],
  ["Haferspeisekleie", ["gluten"]],
  ["Weizenkeime", ["gluten"]],
  ["Weizenstärke", ["gluten"]],
  ["Weizenkleber", ["gluten"]],
  ["Weizenprotein", ["gluten"]],
  ["Weizeneiweiß", ["gluten"]],
  ["Gerstengraupen", ["gluten"]],
  ["Weizensauerteig", ["gluten"]],
  ["Roggensauerteig", ["gluten"]],
  ["Grünkernschrot", ["gluten"]],
  // malts: the cereal named, or refused later as allergen.sourceMissing
  ["Gerstenmalz", ["gluten"]],
  ["Gerstenmalzmehl", ["gluten"]],
  ["Roggenmalzmehl", ["gluten"]],
  ["Weizenmalzmehl", ["gluten"]],
  ["Gerstenmalzextrakt", ["gluten"]],
  ["Malzmehl", ["gluten"]],
  ["Malzextrakt", ["gluten"]],
  // cereals and pseudo-cereals without gluten, starches, sugars from starch
  ["Buchweizen", none],
  ["Buchweizenmehl", none],
  ["Hirse", none],
  ["Hirseflocken", none],
  ["Braunhirse", none],
  ["Amaranth", none],
  ["Quinoa", none],
  ["Sorghum", none],
  ["Maisgrieß", none],
  ["Hirsegrieß", none],
  ["Buchweizengrieß", none],
  ["Maismehl", none],
  ["Maisflocken", none],
  ["Maisstärke", none],
  ["Reismehl", none],
  ["Reisstärke", none],
  ["Wildreis", none],
  ["Kartoffelstärke", none],
  ["Kartoffelflocken", none],
  ["Tapiokastärke", none],
  ["Speisestärke", none],
  ["Esskastanienmehl", none],
  ["Kastanienmehl", none],
  ["Glukosesirup", none],
  ["Glucosesirup", none],
  ["Maltodextrin", none],
  ["Dextrose", none],
  // seeds and kernels
  ["Sonnenblumenkerne", none],
  ["Sonnenblumenkern", none],
  ["Kürbiskerne", none],
  ["Leinsamen", none],
  ["Leinsaat", none],
  ["Mohn", none],
  ["Mohnsamen", none],
  ["Chiasamen", none],
  ["Hanfsamen", none],
  ["Pinienkerne", none],
  ["Sesam", ["sesame"]],
  ["Sesamsaat", ["sesame"]],
  ["Sesamsamen", ["sesame"]],
  ["Senfsaat", ["mustard"]],
  // nuts (Annex II No 8), peanuts, legumes
  ["Haselnusskerne", ["nuts"]],
  ["Haselnüsse", ["nuts"]],
  ["Mandeln", ["nuts"]],
  ["Mandelkerne", ["nuts"]],
  ["Mandelmehl", ["nuts"]],
  ["Haselnussgrieß", ["nuts"]],
  ["Mandelgrieß", ["nuts"]],
  ["Pistaziengrieß", ["nuts"]],
  ["Walnussgrieß", ["nuts"]],
  ["Cashewgrieß", ["nuts"]],
  ["Pekannussgrieß", ["nuts"]],
  ["Pecannussgrieß", ["nuts"]],
  ["Paranussgrieß", ["nuts"]],
  ["Macadamiagrieß", ["nuts"]],
  ["Walnusskerne", ["nuts"]],
  ["Cashewkerne", ["nuts"]],
  ["Kaschunüsse", ["nuts"]],
  ["Pecannüsse", ["nuts"]],
  ["Pekannusskerne", ["nuts"]],
  ["Pistazienkerne", ["nuts"]],
  ["Macadamianüsse", ["nuts"]],
  ["Marzipan", ["nuts"]],
  ["Schalenfrüchte", ["nuts"]],
  ["Schalenfrucht", ["nuts"]],
  ["Schalenobst", ["nuts"]],
  ["Schalenfruchtkerne", ["nuts"]],
  ["Schalenobstkerne", ["nuts"]],
  ["Erdnüsse", ["peanuts"]],
  ["Erdnusskerne", ["peanuts"]],
  ["Erdnussöl", ["peanuts"]],
  ["Sojamehl", ["soybeans"]],
  ["Sojaöl", ["soybeans"]],
  ["Süßlupinenmehl", ["lupin"]],
  ["Lupinenmehl", ["lupin"]],
  ["Kichererbsenmehl", none],
  ["Erbsenmehl", none],
  ["Linsenmehl", none],
  ["Kokosfett", none],
  ["Kokosflocken", none],
  ["Kokosraspel", none],
  ["Kokosraspeln", none],
  ["Edelkastanie", none],
  ["Maronen", none],
  // oils and fats
  ["Rapsöl", none],
  ["Sonnenblumenöl", none],
  ["Olivenöl", none],
  ["Palmfett", none],
  ["Palmöl", none],
  ["Palmkernfett", none],
  ["Kokosöl", none],
  ["Distelöl", none],
  ["Leinöl", none],
  ["Kürbiskernöl", none],
  ["Pflanzenöl", none],
  ["Pflanzenfett", none],
  ["Schweineschmalz", none],
  ["Rindergelatine", none],
  ["Gelatine", none],
  ["pflanzliche Öle", none],
  ["pflanzliche Fette", none],
  ["Palmfett ganz gehärtet", none],
  ["Kokosfett teilweise gehärtet", none],
  ["Butterschmalz", ["milk"]],
  ["Butterreinfett", ["milk"]],
  // milk
  ["Butter", ["milk"]],
  ["Süßrahmbutter", ["milk"]],
  ["Sauerrahmbutter", ["milk"]],
  ["Schlagsahne", ["milk"]],
  ["Sahne", ["milk"]],
  ["Sauerrahm", ["milk"]],
  ["Speisequark", ["milk"]],
  ["Magerquark", ["milk"]],
  ["Frischkäse", ["milk"]],
  ["Schichtkäse", ["milk"]],
  ["Mascarpone", ["milk"]],
  ["Ricotta", ["milk"]],
  ["Mozzarella", ["milk"]],
  ["Emmentaler", ["milk"]],
  ["Gouda", ["milk"]],
  ["Parmesan", ["milk"]],
  ["Feta", ["milk"]],
  ["Vollmilch", ["milk"]],
  ["Vollmilchpulver", ["milk"]],
  ["Magermilchpulver", ["milk"]],
  ["Trockenmilch", ["milk"]],
  ["Kondensmilch", ["milk"]],
  ["Dickmilch", ["milk"]],
  ["Sauermilch", ["milk"]],
  ["Buttermilch", ["milk"]],
  ["Buttermilchpulver", ["milk"]],
  ["Joghurt", ["milk"]],
  ["Joghurtpulver", ["milk"]],
  ["Magermilchjoghurtpulver", ["milk"]],
  ["Molkenpulver", ["milk"]],
  ["Süßmolkenpulver", ["milk"]],
  ["Milchzucker", ["milk"]],
  ["Lactose", ["milk"]],
  ["Milcheiweiß", ["milk"]],
  // eggs
  ["Vollei", ["eggs"]],
  ["Volleipulver", ["eggs"]],
  ["Hühnerei", ["eggs"]],
  ["Hühnereier", ["eggs"]],
  ["Eigelb", ["eggs"]],
  ["Eiklar", ["eggs"]],
  ["Eiklarpulver", ["eggs"]],
  ["Trockenei", ["eggs"]],
  // sugars, syrups, cocoa
  ["Zucker", none],
  ["Puderzucker", none],
  ["Rohzucker", none],
  ["Vanillezucker", none],
  ["Vanillinzucker", none],
  ["Traubenzucker", none],
  ["Fruchtzucker", none],
  ["Invertzuckersirup", none],
  ["Karamellzuckersirup", none],
  ["Karamell", none],
  ["Honig", none],
  ["Melasse", none],
  ["Ahornsirup", none],
  ["Agavendicksaft", none],
  ["Kakaopulver", none],
  ["Kakao", none],
  ["Kakaomasse", none],
  ["Kakaobutter", none],
  // dried and candied fruit, fruit, vegetables
  ["Rosinen", none],
  ["Sultaninen", none],
  ["Korinthen", none],
  ["Cranberries", none],
  ["Datteln", none],
  ["Feigen", none],
  ["Aprikosen", none],
  ["Pflaumen", none],
  ["Orangeat", none],
  ["Zitronat", none],
  ["Sauerkirschen", none],
  ["Kirschen", none],
  ["Weintrauben", none],
  ["Äpfel", none],
  ["Apfelsaft", none],
  ["Birnen", none],
  ["Ananas", none],
  ["Erdbeeren", none],
  ["Himbeeren", none],
  ["Heidelbeeren", none],
  ["Johannisbeerkonzentrat", none],
  ["Fruchtmark", none],
  ["Zitronenschale", none],
  ["Orangenschale", none],
  ["Trockenfrüchte", none],
  ["Zwiebeln", none],
  ["Karotten", none],
  // spices, leavening, salt, other
  ["Kümmel", none],
  ["Fenchel", none],
  ["Anis", none],
  ["Koriander", none],
  ["Zimt", none],
  ["Muskatnuss", none],
  ["Petersilie", none],
  ["Schnittlauch", none],
  ["Vanille", none],
  ["Hefe", none],
  ["Backhefe", none],
  ["Frischhefe", none],
  ["Trockenhefe", none],
  ["Hirschhornsalz", none],
  ["Pottasche", none],
  ["Natron", none],
  ["Speisesalz", none],
  ["Jodsalz", none],
  ["Meersalz", none],
  ["Rum", none],
  ["Kaffee", none],
  ["Wasser", none],
  // traps
  ["Milchsäure", none],
  // "Eiweiß" alone is egg white; a plant protein is no egg
  ["Erbseneiweiß", none],
  ["Erbsenprotein", none],
  ["Kartoffeleiweiß", none],
  ["Kartoffelprotein", none],
  ["Reiseiweiß", none],
  ["Reisprotein", none],
  ["Hafereiweiß", ["gluten"]],
  ["Weizeneiweiß", ["gluten"]],
  ["Sojaeiweiß", ["soybeans"]],
  ["Lupineneiweiß", ["lupin"]],
  ["Kokosmilch", none],
  ["Erdmandeln", none],
  ["Erdnussbutter", ["peanuts"]],
];

describe("bakery raw materials are known", () => {
  test("the table is large", () => {
    expect(bakery.length).toBeGreaterThanOrEqual(150);
  });

  test.each(bakery)("%s", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });
});

const declare = (name: string) =>
  createDeclaration([
    { name: "Wasser", quantity: 90, unit: "weight" },
    { name, quantity: 10, unit: "weight" } satisfies Ingredient,
  ]);

describe("words that leave the cereal open are refused until it is named", () => {
  test.each(["Sauerteig", "Getreide", "Graupen", "Kleber", "Dunst", "Malzmehl"])("%s", (name) => {
    expect(() => declare(name)).toThrow(name);
  });

  test.each([
    ["Roggensauerteig", "Wasser, ROGGENSAUERTEIG"],
    ["Dinkelflocken", "Wasser, DINKELFLOCKEN (WEIZEN)"],
    ["Kaschunüsse", "Wasser, KASCHUNÜSSE"],
    ["Haselnussgrieß", "Wasser, HASELNUSSGRIESS"],
    ["Pistaziengrieß", "Wasser, PISTAZIENGRIESS"],
    ["Erbseneiweiß", "Wasser, Erbseneiweiß"],
    ["Rapsöl", "Wasser, Rapsöl"],
  ])("%s -> %s", (name, text) => {
    expect(declare(name)).toBe(text);
  });
});

// A class name can hide an allergen: legumes (soy, peanut, lupin), oil seeds (sesame, mustard),
// protein (milk, egg). In doubt, declare (SPEC 4.9): refused until the specific food is named.
describe("class names are refused", () => {
  test.each(["Leguminosen", "Ölsaaten", "Ölsamen", "Protein", "Leguminoseneiweiß"])(
    "%s",
    (name) => {
      expect(detect(name).unknown).not.toEqual([]);
    },
  );
});

// "Eiweiß" and "Protein" right after a base in the same word are that base's protein, not egg.
describe("plant proteins", () => {
  test.each<[string, AllergenId[]]>([
    ["Eiweiß", ["eggs"]],
    ["Linseneiweiß", none],
    ["Hanfprotein", none],
    ["Rapsprotein", none],
    ["Kokosprotein", none],
    ["Erbseneiweiß", none],
    ["Erbsenprotein", none],
    ["Kartoffeleiweiß", none],
    ["Reisprotein", none],
    ["Kichererbsenprotein", none],
    ["Hafereiweiß", ["gluten"]],
    ["Weizenprotein", ["gluten"]],
    ["Sojaprotein", ["soybeans"]],
    ["Lupinenprotein", ["lupin"]],
    ["Mandelprotein", ["nuts"]],
    ["Molkenprotein", ["milk"]],
    ["Milchprotein", ["milk"]],
    ["Eiprotein", ["eggs"]],
    // Eiweiß after nuts, coconut or seeds may be egg white (macaroons): in doubt, egg
    ["Kokoseiweiß", ["eggs"]],
    ["Rapseiweiß", ["eggs"]],
    ["Hanfeiweiß", ["eggs"]],
    ["Mandeleiweiß", ["eggs", "nuts"]],
    ["Haselnusseiweiß", ["eggs", "nuts"]],
    ["Erdnusseiweiß", ["eggs", "peanuts"]],
    // no base before it: stays egg, in doubt
    ["Zuckereiweiß", ["eggs"]],
  ])("%s", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });
});

// Compound foods whose composition varies by product: the specification has to list their parts.
// In doubt, declare (SPEC 10): a mixture name can hide Senf, Sellerie or a cereal carrier.
describe("compound foods stay unknown", () => {
  test.each([
    "Backpulver",
    "Backmittel",
    "Margarine",
    "Schokolade",
    "Kuvertüre",
    "Fondant",
    "Nougatcreme",
    "Gewürz",
    "Gewürze",
    "Gewürzmischung",
    "Brotgewürz",
    "Kräuter",
    "Kräutermischung",
    "Aroma",
    "Aromen",
    "natürliches Aroma",
    "Enzym",
    "Enzyme",
    "Mokkabohnen",
    "Weinbrandbohnen",
  ])("%s", (name) => {
    expect(detect(name).unknown).not.toEqual([]);
  });
});

// Leitsätze für Brot und Kleingebäck 1.1.9: Mehl, Grieß, Schrot ... are forms of a cereal. Alone or
// with qualifiers they name the cereal; after a food they add nothing.
describe("forms of a cereal", () => {
  test.each([
    "Mehl",
    "Vollkornmehl",
    "Vollkornschrot",
    "Backschrot",
    "Schrot",
    "Kleie",
    "Speisekleie",
    "Flocken",
    "Keime",
    "Dunst",
    "Vollkorn",
  ])("%s alone names a cereal and is refused until it is named", (name) => {
    expect(detect(name).allergens).toEqual(["gluten"]);
    expect(() => declare(name)).toThrow(name);
  });

  test.each([
    "Dinkel-Vollkornmehl",
    "Dinkel Vollkornmehl",
    "Dinkel-Vollkornflocken",
    "Dinkel Mehl",
  ])("a cereal in another part of the name decides: %s", (name) => {
    expect(declare(name)).toBe(`Wasser, ${name.toUpperCase()} (WEIZEN)`);
  });

  test.each([
    ["Emmer-Vollkornmehl", "Wasser, EMMER-VOLLKORNMEHL (WEIZEN)"],
    ["Roggen Grieß", "Wasser, ROGGEN GRIESS"],
    ["Mais Grieß", "Wasser, Mais Grieß"],
    ["Kokos-Grieß", "Wasser, Kokos-Grieß"],
    ["Hirse Grieß", "Wasser, Hirse Grieß"],
  ])("%s -> %s", (name, text) => {
    expect(declare(name)).toBe(text);
  });

  // Leitsätze für Brot und Kleingebäck 1.1.5: a sourdough is made of cereal products; anything named
  // before it is an extra, so the cereal stays open and is refused until named.
  test.each([
    "Sauerteig",
    "Trockensauerteig",
    "Kartoffelsauerteig",
    "Apfelsauerteig",
    "Hefesauerteig",
    "Honigsauerteig",
    "Fruchtsauerteig",
    "Reissauerteig",
    "Buchweizensauerteig",
  ])("%s is refused until the cereal is named", (name) => {
    expect(detect(name).allergens).toEqual(["gluten"]);
    expect(() => declare(name)).toThrow(name);
  });

  test("ambiguous words split in linear time", () => {
    const started = performance.now();
    detect("magermilcheiweiss".repeat(2000));
    detect(`Weizenmehl${" ".repeat(200_000)}Kokosgrieß`);
    expect(performance.now() - started).toBeLessThan(1000);
  });

  test("Mehl Type 550 is refused as Mehl, its type number dropped (SPEC 4.5)", () => {
    expect(detect("Mehl Type 550").allergens).toEqual(["gluten"]);
    expect(() => declare("Mehl Type 550")).toThrow('"Mehl"');
  });

  // Only what a form can be made of cancels it; a flavour, sugar, salt, water, yeast, starch or milk
  // in the name does not.
  test.each([
    ["Vanillegrieß", "Wasser, VANILLEGRIESS (WEIZEN)"],
    ["Zimtgrieß", "Wasser, ZIMTGRIESS (WEIZEN)"],
    ["Vanille Grieß", "Wasser, VANILLE GRIESS (WEIZEN)"],
    ["Kakao Grieß", "Wasser, KAKAO GRIESS (WEIZEN)"],
    ["Kakaogrieß", "Wasser, KAKAOGRIESS (WEIZEN)"],
    ["Zucker-Grieß", "Wasser, ZUCKER-GRIESS (WEIZEN)"],
    ["Grieß Zucker", "Wasser, GRIESS ZUCKER (WEIZEN)"],
    ["Grieß Salz", "Wasser, GRIESS SALZ (WEIZEN)"],
    ["Süßmolke-Grieß", "Wasser, SÜSSMOLKE-GRIESS (WEIZEN, MILCH)"],
  ])("%s keeps its wheat", (name, text) => {
    expect(declare(name)).toBe(text);
  });

  test.each([
    "Hefe Vollkornmehl",
    "Leinsamen-Vollkornmehl",
    "Mehl Salz",
    "Wasser Mehl",
    "Speisestärke Mehl",
    "Hefeflocken",
    "Kakaoflocken",
  ])("%s still names a cereal and is refused", (name) => {
    expect(detect(name).allergens).toContain("gluten");
    expect(() => declare(name)).toThrow();
  });

  test.each([
    ["Kokosgrieß", none],
    ["Maisgrieß", none],
    ["Hirse Grieß", none],
    ["Mandelmehl", ["nuts"]],
    ["Kichererbsenmehl", none],
    ["Leinsamenmehl", none],
    ["Buchweizenvollkornmehl", none],
    ["Kokosflocken", none],
  ])("%s is made of what it names", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });

  test.each<[string, AllergenId[]]>([
    ["Sesamkörner", ["sesame"]],
    ["Sonnenblumenkörner", none],
    ["Kürbiskörner", none],
    ["Leinkörner", none],
    ["Mohnkörner", none],
    ["Hanfkörner", none],
  ])("seed grains %s are the seed", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });

  test.each(["Körner", "Korn", "Grieß Kokos", "Körner Mais", "Mehl Kokos"])(
    "%s keeps its cereal: a base only counts in the same word or right before",
    (name) => {
      expect(detect(name).allergens).toContain("gluten");
    },
  );

  test.each([
    ["Kokos-Grieß", none],
    ["Mais Grieß", none],
    ["Weizen Kokosgrieß", ["gluten"]],
  ] as [string, AllergenId[]][])("%s", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });

  test("Grieß alone is wheat semolina", () => {
    expect(declare("Grieß")).toBe("Wasser, GRIESS (WEIZEN)");
  });

  test.each<[string, AllergenId[]]>([
    ["Weizenmehl", ["gluten"]],
    ["Dinkelgrieß", ["gluten"]],
    ["Haferflocken", ["gluten"]],
    ["Weizenkeime", ["gluten"]],
    ["Roggensauerteig", ["gluten"]],
    ["Roggenvollkornschrot", ["gluten"]],
    ["Kokosgrieß", none],
    ["Kokosnussgrieß", none],
    ["Kokosraspelgrieß", none],
    ["Kokosflocken", none],
    ["Amaranthgrieß", none],
    ["Quinoagrieß", none],
    ["Sorghumgrieß", none],
    ["Tapiokagrieß", none],
    ["Kartoffelgrieß", none],
    ["Sonnenblumengrieß", none],
    ["Kürbisgrieß", none],
    ["Mohngrieß", none],
    ["Chiagrieß", none],
    ["Hanfgrieß", none],
    ["Kastaniengrieß", none],
    ["Erbsengrieß", none],
    ["Kichererbsengrieß", none],
    ["Maisdunst", none],
    ["Reisdunst", none],
    ["Hirsedunst", none],
    ["Buchweizendunst", none],
    ["Maisgrieß", none],
    ["Reisgrieß", none],
    ["Hirsegrieß", none],
    ["Buchweizengrieß", none],
    ["Mandelmehl", ["nuts"]],
    ["Haselnussgrieß", ["nuts"]],
    ["Pistaziengrieß", ["nuts"]],
    ["Sojagrieß", ["soybeans"]],
    ["Sesamgrieß", ["sesame"]],
    ["Lupinenmehl", ["lupin"]],
    ["Senfkörner", ["mustard"]],
    ["Malzmehl", ["gluten"]],
  ])("%s", (name, allergens) => {
    expect(detect(name)).toEqual({ allergens, unknown: [] });
  });

  test.each([
    ["Dinkelgrieß", "Wasser, DINKELGRIESS (WEIZEN)"],
    ["Kokosgrieß", "Wasser, Kokosgrieß"],
    ["Haselnussgrieß", "Wasser, HASELNUSSGRIESS"],
  ])("%s -> %s", (name, text) => {
    expect(declare(name)).toBe(text);
  });
});

describe("the vocabulary itself", () => {
  const allergenWords = ALLERGEN_IDS.flatMap((id) => [
    ...vocabulary.allergens[id].terms,
    ...Object.keys(vocabulary.allergens[id].indirect ?? {}),
  ]).map(normalizeTerm);

  // Whole words that contain an allergen word and are not one (Annex II is exhaustive).
  const traps = [
    "milchsäure",
    "kokosmilch",
    "kakaobutter",
    "sheabutter",
    "muskatnuss",
    "kokosnuss",
    "erdmandel",
    "erdmandeln",
    "buchweizen",
    "schmalz",
    "erbseneiweiss",
    "kartoffeleiweiss",
    "reiseiweiss",
  ];

  const words = (id: AllergenId) => [
    ...vocabulary.allergens[id].terms,
    ...Object.keys(vocabulary.allergens[id].indirect ?? {}),
  ];

  // Forms built from an allergen word (ending e/en/n/s removed or added, umlauts undone as in
  // "Schalenfrüchte" -> "Schalenfrucht", and +kerne, +mehl, +grieß, +stücke) must never read as
  // harmless. They may be unknown (refused), never known without the allergen.
  test("forms of an allergen word keep the allergen or stay unknown", () => {
    const forms = (word: string) => {
      const plain = word.replace(/[äöü]/g, (char) => ({ ä: "a", ö: "o", ü: "u" })[char] ?? char);
      const stems = [word, plain].flatMap((form) => [form, form.replace(/(en|e|n|s)$/, "")]);
      const endings = ["", "e", "en", "n", "s", "kerne", "mehl", "grieß", "stücke"];
      return stems.flatMap((stem) => endings.map((ending) => stem + ending));
    };
    const lost = ALLERGEN_IDS.flatMap((id) =>
      words(id).flatMap((word) =>
        forms(word).filter((form) => {
          const { allergens, unknown } = detect(form);
          return unknown.length === 0 && !allergens.includes(id);
        }),
      ),
    );
    expect(lost).toEqual([]);
  });

  test("a neutral word or qualifier hides no allergen word, except the traps and the letters 'ei'", () => {
    const hiding = [...vocabulary.neutral, ...(vocabulary.qualifiers ?? [])]
      .map(normalizeTerm)
      .filter((word) => !traps.includes(word))
      .filter((word) => allergenWords.some((term) => term !== "ei" && word.includes(term)));
    expect(hiding).toEqual([]);
  });

  test("every base is a word of the vocabulary and names its evidence", () => {
    const words = new Set([
      ...vocabulary.neutral,
      ...ALLERGEN_IDS.flatMap((id) => [
        ...vocabulary.allergens[id].terms,
        ...Object.keys(vocabulary.allergens[id].indirect ?? {}),
      ]),
    ]);
    const bases = Object.entries(vocabulary.bases ?? {});
    expect(bases.filter(([word, { source }]) => !words.has(word) || !source)).toEqual([]);
  });

  test("every curated trap gives its reason", () => {
    const traps = Object.entries(vocabulary.wordSources ?? {})
      .filter(([, keys]) => keys.includes("curated-trap"))
      .map(([word]) => word);
    expect(traps.filter((word) => !vocabulary.notes?.[word])).toEqual([]);
    expect(Object.keys(vocabulary.notes ?? {}).filter((word) => !traps.includes(word))).toEqual([]);
  });

  test("every word names its source, and every source is listed", () => {
    const words = [
      ...vocabulary.neutral,
      ...(vocabulary.qualifiers ?? []),
      ...(vocabulary.refused ?? []),
      ...ALLERGEN_IDS.flatMap((id) => [
        ...vocabulary.allergens[id].terms,
        ...Object.keys(vocabulary.allergens[id].indirect ?? {}),
        ...Object.keys(vocabulary.allergens[id].forms ?? {}),
      ]),
    ];
    const cited = vocabulary.wordSources ?? {};
    expect(words.filter((word) => !cited[word]?.length)).toEqual([]);
    expect(Object.keys(cited).filter((word) => !words.includes(word))).toEqual([]);
    const listed = Object.keys(vocabulary.sources ?? {});
    expect(
      Object.values(cited)
        .flat()
        .filter((key) => !listed.includes(key)),
    ).toEqual([]);
  });
});
