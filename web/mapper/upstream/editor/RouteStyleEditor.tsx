import { ColorPicker } from "./ColorPicker";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

type RouteStyleEditorProps = Readonly<{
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
      </section>
    </details>
  );
}
