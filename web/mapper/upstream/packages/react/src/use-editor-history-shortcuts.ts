import type { RouteEditor } from "@the-mapper/engine";
import { useEffect } from "react";

export function useEditorHistoryShortcuts(editor: RouteEditor) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "z") return;
      if (isEditable(event.target)) return;

      event.preventDefault();
      if (event.shiftKey) editor.redo();
      else editor.undo();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editor]);
}

function isEditable(target: EventTarget | null) {
  return target instanceof HTMLElement
    && !!target.closest("input, select, textarea, [contenteditable='true']");
}
