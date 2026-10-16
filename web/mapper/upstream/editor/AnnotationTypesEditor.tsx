import type { RouteDocument, RouteEditor } from "@the-mapper/engine";
import { useRef } from "react";

type AnnotationTypesEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  selectedId?: string;
  onSelect(annotationTypeId: string | undefined): void;
}>;

export function AnnotationTypesEditor({
  editor,
  route,
  selectedId,
  onSelect,
}: AnnotationTypesEditorProps) {
  const colorHistoryGroup = useRef<string | undefined>(undefined);
  function addType() {
    const document = editor.execute({
      type: "annotationType.add",
      label: "Social",
      color: "#0f766e",
    });
    onSelect(document.annotationTypes.at(-1)?.id);
  }

  return (
    <details className="control-group">
      <summary>Section types</summary>
      <section className="control-body" aria-label="Section types">
      <button type="button" aria-pressed={selectedId === undefined} onClick={() => onSelect(undefined)}>
        No type
      </button>
      {route.annotationTypes.map((annotationType) => {
        const inUse = route.sections.some(({ annotationTypeId }) => (
          annotationTypeId === annotationType.id
        )) || route.markers.some(({ annotationTypeId }) => (
          annotationTypeId === annotationType.id
        ));
        return (
          <div key={annotationType.id}>
            <button
              type="button"
              aria-pressed={selectedId === annotationType.id}
              onClick={() => onSelect(annotationType.id)}
            >
              Use
            </button>
            <input
              aria-label="Annotation type name"
              key={`${annotationType.id}:${annotationType.label}`}
              defaultValue={annotationType.label}
              onBlur={(event) => editor.execute({
                type: "annotationType.update",
                annotationTypeId: annotationType.id,
                label: event.target.value,
              })}
            />
            <input
              type="color"
              aria-label={`${annotationType.label} color`}
              value={annotationType.color}
              onPointerDown={() => {
                colorHistoryGroup.current = crypto.randomUUID();
              }}
              onFocus={() => {
                colorHistoryGroup.current ??= crypto.randomUUID();
              }}
              onBlur={() => {
                colorHistoryGroup.current = undefined;
              }}
              onChange={(event) => editor.execute({
                type: "annotationType.update",
                annotationTypeId: annotationType.id,
                color: event.target.value,
              }, {
                historyGroup: colorHistoryGroup.current ?? crypto.randomUUID(),
              })}
            />
            <button
              type="button"
              disabled={inUse}
              title={inUse ? "Remove its route annotations first" : undefined}
              onClick={() => {
                editor.execute({
                  type: "annotationType.remove",
                  annotationTypeId: annotationType.id,
                });
                if (selectedId === annotationType.id) onSelect(undefined);
              }}
            >
              Remove
            </button>
          </div>
        );
      })}
      <button type="button" onClick={addType}>Add section type</button>
      </section>
    </details>
  );
}
