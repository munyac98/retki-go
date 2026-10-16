import type { RendererImageRegistry } from "@the-mapper/renderer";
import { useEffect, useState } from "react";
import { rendererImageFromFile } from "./renderer-image-from-file";
import { errorMessage } from "../error-message";

export function LinePatternPicker({
  assets,
  allowUpload = false,
  value,
  onChange,
}: Readonly<{
  assets: RendererImageRegistry;
  allowUpload?: boolean;
  value?: string;
  onChange(patternId: string): void;
}>) {
  const [assetIds, setAssetIds] = useState(() => customPatternIds(assets));
  const [error, setError] = useState<string>();

  useEffect(() => {
    const unsubscribe = assets.subscribe(() => setAssetIds(customPatternIds(assets)));
    return () => { unsubscribe(); };
  }, [assets]);

  return (
    <>
      <label>
        Line texture
        <select value={value ?? ""} onChange={(event) => onChange(event.target.value)}>
          <option value="">None</option>
          <option value="dots">Mountains jersey</option>
          <option value="confetti">Fine dots</option>
          <option value="stripes">Diagonal stripes</option>
          {assetIds.map((id) => <option key={id} value={id}>{patternLabel(id)}</option>)}
        </select>
      </label>
      {allowUpload && <label>
        Upload pattern tile
        <input
          type="file"
          accept=".svg,image/svg+xml,image/png,image/webp,image/jpeg"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const id = `pattern-${patternId(file.name)}`;
            void rendererImageFromFile(file, id).then((asset) => {
              assets.set(asset);
              onChange(id);
              setError(undefined);
            }).catch((cause) => setError(errorMessage(cause)));
            event.target.value = "";
          }}
        />
        <small>A square SVG or image is repeated as a tile along the line.</small>
      </label>}
      {error && <p className="notice is-error" role="alert">{error}</p>}
    </>
  );
}

function customPatternIds(assets: RendererImageRegistry) {
  return assets.values().map(({ id }) => id).filter((id) => id.startsWith("pattern-")).sort();
}

function patternId(fileName: string) {
  return fileName.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom";
}

function patternLabel(id: string) {
  return id.slice("pattern-".length).replace(/-/g, " ");
}
