import type { RouteDocument, RouteEditor } from "@the-mapper/engine";
import type { MapGlContributionRegistry } from "@the-mapper/map-gl";
import { routeSprite } from "@the-mapper/plugin-route-sprite";
import type { RendererImageRegistry } from "@the-mapper/renderer";
import { useState } from "react";
import { rendererImageFromFile } from "./renderer-image-from-file";
import { errorMessage } from "../error-message";

const PLUGIN_ID = "@the-mapper/plugin-route-sprite";
const ASSET_ID = "playground-route-sprite";
let unregisterSprite: (() => void) | undefined;

export function RouteSpriteEditor({
  editor,
  route,
  assets,
  contributions,
}: Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  assets: RendererImageRegistry;
  contributions: MapGlContributionRegistry;
}>) {
  const [assetName, setAssetName] = useState<string>();
  const [error, setError] = useState<string>();
  const settings = route.extensions?.[PLUGIN_ID];
  const visible = settings?.visible !== false;
  const durationMs = typeof settings?.durationMs === "number" ? settings.durationMs : 12_000;

  function update(value: Readonly<Record<string, boolean | number>>) {
    editor.execute({
      type: "route.extension.set",
      pluginId: PLUGIN_ID,
      value: { ...settings, ...value },
    });
  }

  return (
    <details className="control-group">
      <summary>Animated route object <small>{assetName ?? "None"}</small></summary>
      <div className="control-body">
        <p className="control-hint">
          Upload any SVG or image and a renderer plugin will move it along the route.
        </p>
        <label>
          Object image
          <input
            type="file"
            accept=".svg,image/svg+xml,image/png,image/webp,image/jpeg"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void rendererImageFromFile(file, ASSET_ID).then((asset) => {
                assets.set(asset);
                unregisterSprite ??= contributions.register(routeSprite({ assetId: ASSET_ID }));
                setAssetName(file.name);
                setError(undefined);
              }).catch((cause) => setError(errorMessage(cause)));
              event.target.value = "";
            }}
          />
        </label>
        {assetName && (
          <>
            <label>
              <input
                type="checkbox"
                checked={visible}
                onChange={(event) => update({ visible: event.target.checked })}
              />
              Show animated object
            </label>
            <label>
              One lap (seconds)
              <input
                type="number"
                min="0.25"
                max="300"
                step="0.25"
                defaultValue={durationMs / 1_000}
                onBlur={(event) => update({
                  durationMs: Math.max(250, event.target.valueAsNumber * 1_000 || 12_000),
                })}
              />
            </label>
          </>
        )}
        {error && <p className="notice is-error" role="alert">{error}</p>}
      </div>
    </details>
  );
}
