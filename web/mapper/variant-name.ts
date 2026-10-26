/** Old documents may contain one or more generated letter prefixes. IDs stay unchanged. */
export function variantName(name: string): string {
  return name.replace(/^(?:[A-Z]\s*·\s*)+/, "").trim() || "Route option";
}
export function copiedVariantName(name: string, existing: readonly {name: string}[]): string {
  const base = variantName(name).slice(0, 85);
  let copy = `${base} copy`, number = 2;
  while (existing.some(v => variantName(v.name) === copy)) copy = `${base} copy ${number++}`;
  return copy;
}
