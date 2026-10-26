import { useState, type ChangeEvent } from "react";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";
import { exportGpxRoute, importGpxRoute } from "@the-mapper/gpx";
import { circuitIssue, circuitRepeatOptions } from "../../circuit";
import { errorMessage } from "../error-message";

export function GpxTools({ editor, route }: Readonly<{ editor: RouteEditor; route: RouteDocument }>) {
  const [error, setError] = useState<string>();

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Choose a GPX file smaller than 5 MiB.");
      editor.replaceDocument(importGpxRoute(await file.text(), { id: route.id }));
      setError(undefined);
    } catch (cause) {
      setError(errorMessage(cause, "GPX import failed."));
    } finally {
      event.target.value = "";
    }
  }

  function exportFile() {
    const url = URL.createObjectURL(new Blob([exportGpxRoute(route, circuitRepeatOptions(route))], {
      type: "application/gpx+xml",
    }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${route.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "route"}.gpx`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <details className="control-group">
      <summary>GPX import &amp; export</summary>
      <div className="control-body">
        <label>
          Import GPX
          <input type="file" accept=".gpx,application/gpx+xml" onChange={event => void importFile(event)} />
        </label>
        <button type="button" disabled={!route.segments.length || !!circuitIssue(route)} onClick={exportFile}>Export GPX</button>
        {error && <p role="alert">{error}</p>}
        {route.geometryLocked && (
          <p>
            Imported geometry is locked.{" "}
            <button type="button" onClick={() => editor.execute({ type: "route.geometryLock", locked: false })}>Unlock</button>
          </p>
        )}
      </div>
    </details>
  );
}
