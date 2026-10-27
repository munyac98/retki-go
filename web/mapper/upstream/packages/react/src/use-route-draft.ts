import type { RouteDocumentStore, RouteEditor } from "@the-mapper/engine";
import { useEffect, useState } from "react";

export type RouteDraftStatus = "loading" | "ready" | "recovered" | "error";

export function useRouteDraft(
  editor: RouteEditor,
  store: RouteDocumentStore,
  debounceMs = 500,
): RouteDraftStatus {
  const [status, setStatus] = useState<RouteDraftStatus>("loading");

  useEffect(() => {
    let disposed = false;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    let unsubscribe: (() => void) | undefined;
    const initialDocument = editor.document;

    void store.load(editor.document.id).then(async (draft) => {
      if (disposed) return;
      if (draft && editor.document === initialDocument) {
        editor.replaceDocument(draft);
        setStatus("recovered");
      } else {
        if (editor.document !== initialDocument) await store.save(editor.document);
        setStatus("ready");
      }
      unsubscribe = editor.subscribe((document) => {
        if (saveTimer) clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          void store.save(document).then(() => {
            if (!disposed) setStatus(previous => previous === "error" ? "ready" : previous);
          }).catch(() => {
            if (!disposed) setStatus("error");
          });
        }, debounceMs);
      });
    }).catch(() => {
      if (!disposed) setStatus("error");
    });

    return () => {
      disposed = true;
      if (saveTimer) clearTimeout(saveTimer);
      unsubscribe?.();
    };
  }, [debounceMs, editor, store]);

  return status;
}
