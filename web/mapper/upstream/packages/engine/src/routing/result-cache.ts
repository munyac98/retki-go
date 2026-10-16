import type { RoutingRequest, RoutingResult } from "./provider.js";

export interface RoutingResultCache {
  get(key: string): RoutingResult | undefined;
  set(key: string, result: RoutingResult): void;
}

export class MemoryRoutingResultCache implements RoutingResultCache {
  readonly #entries = new Map<string, RoutingResult>();

  constructor(private readonly maximumEntries = 128) {
    if (!Number.isInteger(maximumEntries) || maximumEntries < 1) {
      throw new RangeError("A routing cache needs at least one entry.");
    }
  }

  get(key: string): RoutingResult | undefined {
    const result = this.#entries.get(key);
    if (!result) return undefined;
    this.#entries.delete(key);
    this.#entries.set(key, result);
    return result;
  }

  set(key: string, result: RoutingResult): void {
    this.#entries.delete(key);
    this.#entries.set(key, result);
    while (this.#entries.size > this.maximumEntries) {
      const oldest = this.#entries.keys().next().value as string | undefined;
      if (oldest === undefined) return;
      this.#entries.delete(oldest);
    }
  }
}

export function routingResultCacheKey(providerId: string, request: RoutingRequest): string {
  return `${providerId}:${stableJson(request)}`;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
