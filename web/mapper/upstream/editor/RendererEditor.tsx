import { MapLibreRenderer } from "@the-mapper/maplibre";
import type { MapGlContributionRegistry } from "@the-mapper/map-gl";
import type { MarkerAssetRegistry, RouteMarkerKindRegistry, RouteRenderer } from "@the-mapper/renderer";
import { useRef, useState, type FormEvent } from "react";
import { errorMessage } from "../error-message";

const MAPBOX_STYLE_OPTIONS = [
  ["standard", "Standard"],
  ["standardSatellite", "Standard Satellite"],
  ["streets", "Streets"],
  ["outdoors", "Outdoors"],
  ["light", "Light"],
  ["dark", "Dark"],
  ["satellite", "Satellite"],
  ["satelliteStreets", "Satellite Streets"],
  ["navigationDay", "Navigation Day"],
  ["navigationNight", "Navigation Night"],
] as const;

type MapboxStyleId = typeof MAPBOX_STYLE_OPTIONS[number][0];

type RendererEditorProps = Readonly<{
  activeRendererId: string;
  markerAssets: MarkerAssetRegistry;
  contributions: MapGlContributionRegistry;
  markerKinds: RouteMarkerKindRegistry;
  onChange(renderer: RouteRenderer): void;
}>;

export function RendererEditor({ activeRendererId, markerAssets, contributions, markerKinds, onChange }: RendererEditorProps) {
  const [kind, setKind] = useState<"maplibre" | "mapbox">(() => (
    activeRendererId === "mapbox" ? "mapbox" : "maplibre"
  ));
  const [mapboxStyle, setMapboxStyle] = useState<MapboxStyleId>("standard");
  const [customStyle, setCustomStyle] = useState("");
  const [accessToken, setAccessToken] = useState(import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ?? "");
  const [error, setError] = useState<string>();
  const activationId = useRef(0);

  async function apply(event: FormEvent) {
    event.preventDefault();
    const currentActivation = activationId.current + 1;
    activationId.current = currentActivation;
    try {
      const style = customStyle.trim();
      const nextRenderer = kind === "mapbox"
        ? await createMapboxRenderer(mapboxStyle, style)
        : new MapLibreRenderer({
            markerAssets,
            contributions,
            markerKinds,
            ...(style ? { style } : {}),
          });
      if (activationId.current !== currentActivation) return;
      onChange(nextRenderer);
      setError(undefined);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  async function createMapboxRenderer(styleId: MapboxStyleId, customStyleUrl: string) {
    const { MapboxRenderer, MAPBOX_STYLES } = await import("./load-mapbox-renderer");
    return new MapboxRenderer({
      accessToken,
      markerAssets,
      contributions,
      markerKinds,
      style: customStyleUrl || MAPBOX_STYLES[styleId],
    });
  }

  return (
    <details className="control-group">
      <summary>
        <span>Map &amp; renderer</span>
        <small>{activeRendererId}</small>
      </summary>
      <form className="control-body" onSubmit={apply}>
      <label>
        Renderer
        <select value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
          <option value="maplibre">MapLibre (keyless)</option>
          <option value="mapbox">Mapbox</option>
        </select>
      </label>
      {kind === "mapbox" && (
        <>
          {activeRendererId !== "mapbox" && <p>Enter a token, then apply to switch renderers.</p>}
          <label>
            Mapbox style
            <select
              value={mapboxStyle}
              disabled={Boolean(customStyle.trim())}
              onChange={(event) => setMapboxStyle(event.target.value as MapboxStyleId)}
            >
              {MAPBOX_STYLE_OPTIONS.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
            {customStyle.trim() && <small>Clear the custom style URL to use a preset.</small>}
          </label>
          <label>
            Mapbox access token
            <input
              type="password"
              value={accessToken}
              onChange={(event) => setAccessToken(event.target.value)}
            />
          </label>
        </>
      )}
      <label>
        Custom style URL (optional)
        <input
          value={customStyle}
          placeholder={kind === "mapbox" ? "mapbox://styles/you/style-id" : "https://…/style.json"}
          onChange={(event) => setCustomStyle(event.target.value)}
        />
      </label>
      <button type="submit" disabled={kind === "mapbox" && !accessToken.trim()}>
        Apply {kind === "mapbox" ? "Mapbox" : "MapLibre"} renderer
      </button>
      {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}
