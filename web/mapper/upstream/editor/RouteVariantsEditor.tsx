import {variantName, copiedVariantName} from "../../variant-name";
import { DeleteButton } from "./DeleteButton";
import {
  type RouteDocument,
  type RouteEditor,
} from "@the-mapper/engine";

import { VARIANT_COLORS } from "./useRouteBranch";

export function RouteVariantsEditor({
  editor,
  route,
  compare,
  onCompareChange,
}: Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  compare: boolean;
  onCompareChange(compare: boolean): void;
}>) {
  const variants = route.variants ?? [];
  const active = variants.find(({ id }) => id === route.activeVariantId);
  function addVariant() {
    editor.execute({
      type: "variant.add",
      name: variants.length === 0 ? route.name.trim() || 'Main route' : copiedVariantName(active?.name || route.name, variants),
      color: variants.length === 0 ? route.style.color : VARIANT_COLORS[variants.length % VARIANT_COLORS.length],
    });
  }

  return (
    <details className="control-group route-variant-options">
      <summary>Variant options</summary>
      <div className="control-body">
        {variants.length > 1 && (
          <label className="compare-toggle">
            <input
              type="checkbox"
              checked={compare}
              onChange={(event) => onCompareChange(event.target.checked)}
            />
            Compare variants on map
          </label>
        )}
        {active && (
          <fieldset>
            <legend>Active variant</legend>
            <button
              type="button"
              disabled={route.geometryLocked || route.segments.length === 0}
              onClick={addVariant}
            >
              Duplicate variant
            </button>
            <label>
              Variant name
              <input
                key={`${active.id}:${active.name}`}
                defaultValue={variantName(active.name)}
                onBlur={(event) => {
                  const name = event.target.value.trim();
                  if (name && name !== active.name) {
                    editor.execute({ type: "variant.update", variantId: active.id, name });
                  }
                }}
              />
            </label>
            <DeleteButton label="Remove variant"
              onClick={() => editor.execute({ type: "variant.remove", variantId: active.id })}
            />
          </fieldset>
        )}
        {variants.length === 0 && (
          <button type="button" disabled={route.waypoints.length === 0} onClick={addVariant}>
            Create route variant
          </button>
        )}
      </div>
    </details>
  );
}
