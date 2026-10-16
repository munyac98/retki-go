import type { RouteEditor } from "@the-mapper/engine";
import { useCallback, useSyncExternalStore } from "react";

export function useRouteEditor(editor: RouteEditor) {
  const subscribe = useCallback(
    (notify: () => void) => editor.subscribe(() => notify()),
    [editor],
  );
  const getSnapshot = useCallback(() => editor.document, [editor]);

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
