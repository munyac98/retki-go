import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

type RouteStyleEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

const DEFAULT_COLOR = "#285b4d";
const DEFAULT_GRADIENT_END = "#e4572e";

/** Route colour, optionally blended start-to-finish into a second colour. */
export function RouteStyleEditor({ editor, route }: RouteStyleEditorProps) {
  const gradient = route.style.gradientColor;
  return (
    <details className="control-group">
      <summary>Route appearance</summary>
      <section className="control-body route-appearance" aria-label="Route appearance">
        <label>
          {gradient ? "Start color" : "Route color"}
          <ColorPicker aria-label={gradient ? "Start color" : "Route color"} value={route.style.color ?? DEFAULT_COLOR}
            onChange={(color, historyGroup) => editor.execute({
              type: "route.style.update", style: { color },
            }, { historyGroup })} />
        </label>
        <label className="route-appearance__toggle">
          <input type="checkbox" checked={!!gradient}
            onChange={event => editor.execute({
              type: "route.style.update",
              style: { gradientColor: event.target.checked ? DEFAULT_GRADIENT_END : undefined },
            })} />
          Gradient from start to finish
        </label>
        {gradient && (
          <label>
            End color
            <ColorPicker aria-label="End color" value={gradient}
              onChange={(gradientColor, historyGroup) => editor.execute({
                type: "route.style.update", style: { gradientColor },
              }, { historyGroup })} />
          </label>
        )}
      </section>
    </details>
  );
}
