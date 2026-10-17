import { ColorPicker } from "./ColorPicker";
import { DeleteButton } from "./DeleteButton";
import type { RouteDocument, RouteEditor } from "@the-mapper/engine";

type AnnotationTypesEditorProps = Readonly<{
  editor: RouteEditor;
  route: RouteDocument;
  selectedId?: string;
  onSelect?(annotationTypeId: string | undefined): void;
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
    onSelect?.(document.annotationTypes.at(-1)?.id);
  }

  return (
    <details className="control-group">
      <summary>Section types</summary>
      <section className="control-body" aria-label="Section types">
      <p className="control-hint">Edit section names and colors here. Choose a type when adding a section in the elevation profile.</p>
      {onSelect && <button className="section-type-default" type="button" aria-pressed={selectedId === undefined} onClick={() => onSelect(undefined)}>
        No type
      </button>}
      {route.annotationTypes.map((annotationType) => {
        const inUse = route.sections.some(({ annotationTypeId }) => (
          annotationTypeId === annotationType.id
        )) || route.markers.some(({ annotationTypeId }) => (
          annotationTypeId === annotationType.id
        ));
        return (
          <div key={annotationType.id} className={`annotation-type-row${onSelect ? "" : " is-definition"}`} data-selected={!!onSelect && selectedId === annotationType.id}>
            {onSelect && <button
              type="button"
              className="section-type-select"
              aria-label={`Use ${annotationType.label} for new sections`}
              title={`Use ${annotationType.label} for new sections`}
              aria-pressed={selectedId === annotationType.id}
              onClick={() => onSelect(annotationType.id)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9" />{selectedId === annotationType.id && <path d="m8 12 3 3 5-6" />}</svg>
            </button>}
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
                if (selectedId === annotationType.id) onSelect?.(undefined);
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
