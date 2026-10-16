import { ColorPicker } from "./ColorPicker";
import { DeleteButton } from "./DeleteButton";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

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
          <div key={annotationType.id} className="annotation-type-row">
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
            <ColorPicker
              aria-label={`${annotationType.label} color`}
              value={annotationType.color}
              onChange={(color, historyGroup) => editor.execute({
                type: "annotationType.update",
                annotationTypeId: annotationType.id,
                color,
              }, {
                historyGroup,
              })}
            />
            <DeleteButton label={`Remove ${annotationType.label} section type`}
              disabled={inUse}
              title={inUse ? "Remove its route annotations first" : undefined}
              onClick={() => {
                editor.execute({
                  type: "annotationType.remove",
                  annotationTypeId: annotationType.id,
                });
                if (selectedId === annotationType.id) onSelect(undefined);
              }}
            />
          </div>
        );
      })}
      <button type="button" onClick={addType}>Add section type</button>
      </section>
    </details>
  );
}
