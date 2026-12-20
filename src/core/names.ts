// SPEC 4.5: flour is named without its type number ("Type 550" never appears on the label).
const FLOUR_TYPE = /\s+typ(?:e)?\s*\d+(?:\s*\/\s*\d+)?(?=\s|$)/giu;

export function labelName(name: string): string {
  return name.replace(FLOUR_TYPE, "").trim();
}
