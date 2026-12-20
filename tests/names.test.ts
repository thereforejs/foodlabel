import { describe, expect, test } from "vite-plus/test";
import { createDeclaration } from "../src/index.ts";
import { labelName } from "../src/core/names.ts";

describe("labelName", () => {
  test("drops the flour type number (SPEC 4.5)", () => {
    expect(labelName("Weizenmehl Type 550")).toBe("Weizenmehl");
    expect(labelName("Roggenmehl Typ 1150")).toBe("Roggenmehl");
    expect(labelName("Weizenmehl Type 812/1050")).toBe("Weizenmehl");
    expect(labelName("Dinkelmehl type 630")).toBe("Dinkelmehl");
    expect(labelName("Weizenmehl-Type 550")).toBe("Weizenmehl");
    expect(labelName("Weizenmehl Type-550")).toBe("Weizenmehl");
    expect(labelName("Weizenmehl Type 812 / 1050")).toBe("Weizenmehl");
    expect(labelName("Roggenbackschrot Type 1800 grob")).toBe("Roggenbackschrot grob");
  });

  test("keeps a type number that does not follow a flour", () => {
    expect(labelName("Zucker Type 1")).toBe("Zucker Type 1");
    expect(labelName("Weizenmehl Type")).toBe("Weizenmehl Type");
  });

  test("stays linear on long whitespace", () => {
    const name = `Weizenmehl${" ".repeat(200_000)}x`;
    const start = performance.now();
    labelName(name);
    expect(performance.now() - start).toBeLessThan(200);
  });

  test("keeps names without a type number", () => {
    expect(labelName("Weizenmehl")).toBe("Weizenmehl");
    expect(labelName("Typische Gewürzmischung")).toBe("Typische Gewürzmischung");
    expect(labelName("Prototype Sirup")).toBe("Prototype Sirup");
  });
});

describe("flour types in the declaration", () => {
  test("never printed, and two types of one flour are one ingredient", () => {
    expect(
      createDeclaration([
        { name: "Weizenmehl Type 550", quantity: 4000, unit: "weight" },
        { name: "Wasser", quantity: 3500, unit: "weight" },
        { name: "Roggenmehl Typ 1150", quantity: 2000, unit: "weight" },
        { name: "Weizenmehl Type 1050", quantity: 1000, unit: "weight" },
      ]),
    ).toBe("WEIZENMEHL, Wasser, ROGGENMEHL");
  });

  test("inside a compound ingredient too", () => {
    expect(
      createDeclaration([
        { name: "Weizenmehl", quantity: 900, unit: "weight" },
        {
          name: "Backmittel",
          quantity: 100,
          unit: "weight",
          group: true,
          children: [
            { name: "Weizenmehl Type 550", quantity: 98, unit: "percent" },
            { name: "Speisesalz", quantity: 2, unit: "percent" },
          ],
        },
      ]),
    ).toBe("WEIZENMEHL, Backmittel (WEIZENMEHL, Speisesalz)");
  });

  test("a compound ingredient named after a flour type loses it too", () => {
    expect(
      createDeclaration([
        {
          name: "Weizenmehl Type 1050",
          quantity: 100,
          unit: "weight",
          group: true,
          children: [
            { name: "Weizenmehl", quantity: 99, unit: "percent" },
            {
              name: "Ascorbinsäure",
              quantity: 1,
              unit: "percent",
              eNumberCategory: "Mehlbehandlungsmittel",
            },
          ],
        },
        { name: "Wasser", quantity: 50, unit: "weight" },
      ]),
    ).toBe("Weizenmehl (WEIZENMEHL, Mehlbehandlungsmittel: Ascorbinsäure), Wasser");
  });
});
