# Attribution

The shipped data in `src/` is built from these sources. Each word of the allergen vocabulary
(`src/allergens/de.json`) names its sources in `wordSources`; the keys are listed in `sources`.
`scripts/vocabulary-sources.ts` checks each citation of the sources below: the word has to occur in
the cited text as a whole word, or as the first or last part of a longer word whose rest is a word
of the vocabulary itself or, for words of five letters and more, has at least three letters
("Hanf" in "Hanföl", "Kürbis" in "Kürbiskern"). The check is a help, not a proof; what it cannot
confirm is printed for a person to decide.

| Key                     | Source                                                                                                                                                                                                               | License                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `annex-ii`, `annex-vii` | Regulation (EU) No 1169/2011, Annexes II and VII, German consolidated text of 2025-04-01, [EUR-Lex](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02011R1169-20250401)                                   | © European Union, reuse under Commission Decision 2011/833/EU |
| (additives)             | Regulation (EC) No 1333/2008, Annexes I and II, German consolidated text of 2026-08-18, [EUR-Lex](https://eur-lex.europa.eu/legal-content/DE/ALL/?uri=CELEX%3A32008R1333)                                            | © European Union, reuse under Commission Decision 2011/833/EU |
| `ls-brot`               | Leitsätze für Brot und Kleingebäck, Deutsches Lebensmittelbuch, 2021-04-01 as amended 2026-01-22, [BMLEH](https://www.bmleh.de/SharedDocs/Downloads/DE/_Ernaehrung/Lebensmittel-Kennzeichnung/LeitsaetzeBrot.pdf)    | Official work, § 5 UrhG                                       |
| `ls-fein`               | Leitsätze für Feine Backwaren, Deutsches Lebensmittelbuch, 2025-01-09, [BMLEH](https://www.bmleh.de/SharedDocs/Downloads/DE/_Ernaehrung/Lebensmittel-Kennzeichnung/LeitsaetzeFeineBackwaren.pdf)                     | Official work, § 5 UrhG                                       |
| `bls`                   | Bundeslebensmittelschlüssel (BLS) 4.0, food names, Max Rubner-Institut (MRI als Herausgeber), DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0), [blsdb.de](https://www.blsdb.de) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     |

## Not sources: the library's own decisions

These keys in `wordSources` mark words that rest on a decision of this library, not on a source:

- `variant`: the singular, plural or inflected form of a word cited above (SPEC 7: spelling
  variants). The script checks that the cited word exists.
- `curated-trap`: a whole word listed so that splitting it cannot name an allergen it does not
  contain, or cannot miss one ("Erbseneiweiß" is pea protein, no egg; "Schalenobst" is nuts). Each
  has its reason in `notes`; a test fails without one.
- `foodlabel-0.1`: words curated by this library before every word carried its source.

Only words are taken from the BLS, no nutrient values. This package is not published by the Max
Rubner-Institut.
