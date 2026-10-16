export type JsonPrimitive = boolean | number | string | null;

export type JsonValue =
  | JsonPrimitive
  | readonly JsonValue[]
  | JsonObject;

export type JsonObject = Readonly<{
  [key: string]: JsonValue;
}>;

export type RouteExtensionState = Readonly<Record<string, JsonObject>>;
