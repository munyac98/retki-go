import { DeleteButton } from "./DeleteButton";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";
import type { RouteMarkerKindRegistry } from "@the-mapper/renderer";

type MarkersEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  kinds: RouteMarkerKindRegistry;
}>;

export function MarkersEditor({ editor, route, kinds }: MarkersEditorProps) {
  if (route.markers.length === 0) return null;

  return (
    <details className="control-group" open>
      <summary>Markers <small>{route.markers.length}</small></summary>
      <section className="control-body" aria-label="Markers">
      <ul>
        {route.markers.map((marker, index) => (
          <li key={marker.id} className="marker-settings-row">
            <input
              aria-label={`Marker ${index + 1} label`}
              key={`${marker.id}:${marker.label}`}
              defaultValue={marker.label ?? ""}
              placeholder={`Marker ${index + 1}`}
              onBlur={(event) => editor.execute({
                type: "marker.update",
                markerId: marker.id,
                label: event.target.value.trim() || null,
              })}
            />
            <select
              aria-label={`Marker ${index + 1} kind`}
              value={marker.kind ?? ""}
              onChange={(event) => editor.execute({
                type: "marker.update",
                markerId: marker.id,
                kind: event.target.value || null,
              })}
            >
              <option value="">Choose marker kind</option>
              {kinds.values().map((kind) => (
                <option key={kind.id} value={kind.id}>
                  {kind.label}
                </option>
              ))}
            </select>
            <DeleteButton label={`Remove marker ${index + 1}`} onClick={() => editor.execute({ type: "marker.remove", markerId: marker.id })} />
          </li>
        ))}
      </ul>
      </section>
    </details>
  );
}
