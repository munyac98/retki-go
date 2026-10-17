import { MarkerKindIcon } from "./MarkerKindIcon";
import type { JsonObject, JsonValue, RouteDocument, RouteEditor } from "@the-mapper/engine";
import type { RouteMarkerKind, RouteMarkerKindRegistry } from "@the-mapper/renderer";

export function MarkerKindPicker({
  editor,
  route,
  markerId,
  kinds,
}: Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  markerId: string;
  kinds: RouteMarkerKindRegistry;
}>) {
  const marker = route.markers.find(({ id }) => id === markerId);
  if (!marker) return null;
  const selected = marker.kind ? kinds.get(marker.kind) : undefined;
  const categories = kinds.values().reduce((groups, kind) => {
    const entries = groups.get(kind.category) ?? [];
    entries.push(kind);
    groups.set(kind.category, entries);
    return groups;
  }, new Map<string, RouteMarkerKind[]>());
  const appliedVariantIds = marker.variantIds ?? (
    route.activeVariantId ? [route.activeVariantId] : []
  );
  const markerData = marker.data;

  function updateData(key: string, value: JsonValue | undefined) {
    const data = { ...(markerData as JsonObject | undefined) };
    if (value === undefined || value === "") delete data[key];
    else data[key] = value;
    editor.execute({
      type: "marker.update",
      markerId,
      data: Object.keys(data).length > 0 ? data : null,
    });
  }

  return (
    <div className="marker-kind-picker">
      <label>
        <span>Custom name <small>(optional)</small></span>
        <input
          key={`${marker.id}:${marker.label}`}
          defaultValue={marker.label ?? ""}
          placeholder={selected?.label ?? "Name this stop"}
          onBlur={(event) => editor.execute({
            type: "marker.update",
            markerId,
            label: event.target.value.trim() || null,
          })}
        />
      </label>
      <p className="control-hint">Choose a stop type</p>
      {[...categories].map(([category, entries]) => (
        <fieldset key={category}>
          <legend>{category}</legend>
          <div className="marker-kind-options">
            {entries.map((kind) => (
              <button
                key={kind.id}
                type="button"
                aria-pressed={marker.kind === kind.id}
                title={kind.description}
                onClick={() => editor.execute({
                  type: "marker.update",
                  markerId,
                  kind: kind.id,
                })}
              >
                <span style={{ background: kind.presentation?.color ?? "#475569" }}>
                  <MarkerKindIcon kind={kind.id} />
                </span>
                {kind.label}
              </button>
            ))}
          </div>
        </fieldset>
      ))}
      {selected?.description && <p className="control-hint">{selected.description}</p>}
      {selected?.fields?.map((field) => (
        <label key={field.key}>
          {field.type === "boolean" ? (
            <>
              <input
                type="checkbox"
                checked={marker.data?.[field.key] === true}
                onChange={(event) => updateData(field.key, event.target.checked)}
              />
              {field.label}
            </>
          ) : field.type === "select" ? (
            <>
              {field.label}
              <select
                value={String(marker.data?.[field.key] ?? "")}
                onChange={(event) => updateData(field.key, event.target.value)}
              >
                <option value="">Not specified</option>
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </>
          ) : (
            <>
              {field.label}
              <input
                type={field.type}
                defaultValue={String(marker.data?.[field.key] ?? "")}
                placeholder={field.placeholder}
                onBlur={(event) => updateData(
                  field.key,
                  field.type === "number"
                    ? Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : undefined
                    : event.target.value,
                )}
              />
            </>
          )}
        </label>
      ))}
      {(route.variants?.length ?? 0) > 1 && (
        <fieldset>
          <legend>Show on routes</legend>
          {route.variants?.map((variant) => {
            const active = variant.id === route.activeVariantId;
            return (
              <label key={variant.id}>
                <input
                  type="checkbox"
                  checked={appliedVariantIds.includes(variant.id)}
                  disabled={active}
                  onChange={(event) => editor.execute({
                    type: "marker.variants.set",
                    markerId,
                    variantIds: event.target.checked
                      ? [...new Set([...appliedVariantIds, variant.id])]
                      : appliedVariantIds.filter((id) => id !== variant.id),
                  })}
                />
                {variant.name}{active ? " (current)" : ""}
              </label>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
