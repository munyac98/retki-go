import { ColorPicker } from "./ColorPicker";
import { DeleteButton } from "./DeleteButton";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

type AnnotationTypesEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
}>;

export function AnnotationTypesEditor({
  editor,
  route,
}: AnnotationTypesEditorProps) {
  const annotations = [...route.sections, ...route.markers, ...(route.variants ?? []).flatMap(variant => [...(variant.sections ?? []), ...(variant.markers ?? [])])];
  const usedTypeIds = new Set(annotations.map(annotation => annotation.annotationTypeId));
  function addType() {
    editor.execute({
      type: "annotationType.add",
      label: "Social",
      color: "#0f766e",
    });
  }

  return (
    <details className="control-group">
      <summary>Section types</summary>
      <section className="control-body" aria-label="Section types">
      <p className="control-hint">Edit section names and colors here. Choose a type when adding a section in the elevation profile.</p>
      {route.annotationTypes.map((annotationType) => {
        const inUse = usedTypeIds.has(annotationType.id);
        return (
          <div key={annotationType.id} className="annotation-type-row">
            <input
              aria-label={`${annotationType.label} section type name`}
              key={`${annotationType.id}:${annotationType.label}`}
              defaultValue={annotationType.label}
              onBlur={(event) => editor.execute({
                type: "annotationType.update",
                annotationTypeId: annotationType.id,
                label: event.target.value,
              })}
            />
            <ColorPicker compact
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
