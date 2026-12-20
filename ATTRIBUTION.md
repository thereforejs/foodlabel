# Attribution

The shipped data in `src/` is built from these sources. Each word of the allergen vocabulary
(`src/allergens/de.json`) names its sources in `wordSources`; the keys are listed in `sources`.
`scripts/vocabulary-sources.ts` checks every citation against the source texts.

| Key                     | Source                                                                                                                                                                                                               | License                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `annex-ii`, `annex-vii` | Regulation (EU) No 1169/2011, Annexes II and VII, German consolidated text of 2025-04-01, [EUR-Lex](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX:02011R1169-20250401)                                   | © European Union, reuse under Commission Decision 2011/833/EU |
| (additives)             | Regulation (EC) No 1333/2008, Annexes I and II, German consolidated text of 2026-08-18, [EUR-Lex](https://eur-lex.europa.eu/legal-content/DE/ALL/?uri=CELEX%3A32008R1333)                                            | © European Union, reuse under Commission Decision 2011/833/EU |
| `ls-brot`               | Leitsätze für Brot und Kleingebäck, Deutsches Lebensmittelbuch, 2021-04-01 as amended 2026-01-22, [BMLEH](https://www.bmleh.de/SharedDocs/Downloads/DE/_Ernaehrung/Lebensmittel-Kennzeichnung/LeitsaetzeBrot.pdf)    | Official work, § 5 UrhG                                       |
| `ls-fein`               | Leitsätze für Feine Backwaren, Deutsches Lebensmittelbuch, 2025-01-09, [BMLEH](https://www.bmleh.de/SharedDocs/Downloads/DE/_Ernaehrung/Lebensmittel-Kennzeichnung/LeitsaetzeFeineBackwaren.pdf)                     | Official work, § 5 UrhG                                       |
| `bls`                   | Bundeslebensmittelschlüssel (BLS) 4.0, food names, Max Rubner-Institut (MRI als Herausgeber), DOI [10.25826/Data20251217-134202-0](https://doi.org/10.25826/Data20251217-134202-0), [blsdb.de](https://www.blsdb.de) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)     |
| `compound`              | Compound of two words of this vocabulary, listed whole so its split cannot name an allergen it does not contain                                                                                                      | -                                                             |
| `variant`               | Singular or plural of a word cited from one of the sources above                                                                                                                                                     | -                                                             |
| `foodlabel-0.1`         | Words curated by this library before each word carried its source                                                                                                                                                    | MIT                                                           |

Only words are taken from the BLS, no nutrient values. This package is not published by the Max
Rubner-Institut.
