import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";
import type { RendererImageRegistry } from "@the-mapper/renderer";

type RouteStyleEditorProps = Readonly<{
  advanced?: boolean;
  assets: RendererImageRegistry;
  editor: RouteEditor;
  route: RouteDocument;
}>;

export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  return (
    <details className="control-group" open>
      <summary>Route appearance</summary>
      <section className="control-body" aria-label="Route appearance">
        <label>
          Route color
          <ColorPicker aria-label="Route color" value={route.style.color ?? "#285b4d"}
            onChange={(color, historyGroup) => editor.execute({
              type: "route.style.update", style: { color },
            }, { historyGroup })} />
        </label>
        <label>
          Outline color
          <ColorPicker aria-label="Outline color" value={route.style.casingColor ?? "#ffffff"}
            onChange={(casingColor, historyGroup) => editor.execute({
              type: "route.style.update", style: { casingColor },
            }, { historyGroup })} />
        </label>
        <label>
          Line width
          <input type="range" min="2" max="18" value={route.style.width ?? 4}
            onChange={(event) => editor.execute({type: "route.style.update", style: {width: event.target.valueAsNumber}})} />
        </label>
      <fieldset>
        <legend>Names on map</legend>
        <label>
          <input
            type="checkbox"
            checked={route.labels?.routeName === true}
            onChange={(event) => editor.execute({
              type: "route.labels.update",
              labels: { routeName: event.target.checked },
            })}
          />
          Show route or option name
        </label>
        <label>
          <input
            type="checkbox"
            checked={route.labels?.sectionNames !== false}
            onChange={(event) => editor.execute({
              type: "route.labels.update",
              labels: { sectionNames: event.target.checked },
            })}
          />
          Show section names
        </label>
      </fieldset>

      </section>
    </details>
  );
}
