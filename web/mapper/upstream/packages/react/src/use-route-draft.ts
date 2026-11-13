import type { RouteDocumentStore, RouteEditor } from "@the-mapper/engine";
import { useEffect, useState } from "react";

export type RouteDraftStatus = "loading" | "ready" | "recovered" | "error";

export function useRouteDraft(editor: RouteEditor, store: RouteDocumentStore, debounceMs = 500): RouteDraftStatus {
  const [status, setStatus] = useState<RouteDraftStatus>("loading");

  useEffect(() => {
    let disposed = false;
    let ready = false;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let saves = Promise.resolve();
    const initialDocument = editor.document;

    function scheduleSave(document: typeof initialDocument) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        // Stores can be asynchronous: a slower old write must not overwrite a newer one.
        saves = saves.then(async () => {
          if (disposed) return;
          try {
            await store.save(document);
            if (!disposed) setStatus(previous => previous === "error" ? "ready" : previous);
          } catch {
            if (!disposed) setStatus("error");
          }
        });
      }, debounceMs);
    }

    // Subscribe before loading; recovery never replaces edits made while loading.
    const unsubscribe = editor.subscribe(document => {
      if (ready) scheduleSave(document);
    });
    void store.load(initialDocument.id).then(draft => {
      if (disposed) return;
      const editedDuringLoad = editor.document !== initialDocument;
      if (draft && !editedDuringLoad) {
        editor.replaceDocument(draft);
        setStatus("recovered");
      } else {
        setStatus("ready");
      }
      ready = true;
      if (editedDuringLoad) scheduleSave(editor.document);
    }).catch(() => {
      if (disposed) return;
      ready = true;
      setStatus("error");
      if (editor.document !== initialDocument) scheduleSave(editor.document);
    });

    return () => {
      disposed = true;
      clearTimeout(saveTimer);
      unsubscribe();
    };
  }, [debounceMs, editor, store]);

  return status;
}
