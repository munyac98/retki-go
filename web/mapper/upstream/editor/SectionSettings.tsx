import type { RouteDocument, RouteEditor, RouteSection } from '@the-mapper/engine';
import { ColorPicker } from './ColorPicker';
import { DeleteButton } from './DeleteButton';
import { StravaSegmentLinkEditor } from './StravaSegmentLinkEditor';
export function SectionSettings({ editor, route, section, scope, onScopeChange, onClose }: Readonly<{
    editor: RouteEditor;
    route: RouteDocument;
    section: RouteSection;
    scope: 'active' | 'linked';
    onScopeChange(scope: 'active' | 'linked'): void;
    onClose(): void;
}>) {
    const appliedVariantIds = route.variants?.filter(variant => variant.id === route.activeVariantId
        ? route.sections.some(candidate => candidate.id === section.id)
        : variant.sections?.some(candidate => candidate.id === section.id)).map(variant => variant.id) ?? [];
    const sectionType = route.annotationTypes.find(type => type.id === section.annotationTypeId);
    return (<section className="control-card" aria-labelledby="section-editor-heading">
              <h3 id="section-editor-heading">Selected section</h3>
              {appliedVariantIds.length > 1 && (<label>
                  Apply edits to
                  <select value={scope} onChange={(event) => onScopeChange(event.target.value as "active" | "linked")}>
                    <option value="active">This route only</option>
                    <option value="linked">All routes using this section</option>
                  </select>
                </label>)}
              {(route.variants?.length ?? 0) > 1 && (<fieldset className="section-route-scope">
                  <legend>Applies to routes</legend>
                  {route.variants?.map((variant) => {
                const applied = appliedVariantIds.includes(variant.id);
                return (<label key={variant.id}>
                        <input type="checkbox" checked={applied} onChange={(event) => {
                        const nextVariantIds = event.target.checked
                            ? [...new Set([...appliedVariantIds, variant.id])]
                            : appliedVariantIds.filter(id => id !== variant.id);
                        editor.execute({
                            type: "section.variants.set",
                            sectionId: section.id,
                            variantIds: nextVariantIds,
                        });
                        if (variant.id === route.activeVariantId && !event.target.checked) {
                            onClose();
                        }
                    }}/>
                        <span className="variant-swatch" style={{ background: variant.color ?? "#64748b" }}/>
                        {variant.name}
                      </label>);
            })}
                </fieldset>)}
              <label>
                Section name
                <input key={`${section.id}:${section.name}`} defaultValue={section.name ?? ""} onBlur={(event) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            name: event.target.value.trim() || null,
        })}/>
              </label>
              <label>
                Section type
                <select value={section.annotationTypeId ?? ""} onChange={(event) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            annotationTypeId: event.target.value || null,
        })}>
                  <option value="">No type</option>
                  {route.annotationTypes.map((annotationType) => (<option key={annotationType.id} value={annotationType.id}>
                      {annotationType.label}
                    </option>))}
                </select>
              </label>
              <StravaSegmentLinkEditor references={section.externalReferences ?? []} onChange={(externalReferences) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            externalReferences,
        })}/>
              <label>
                Section color
                <ColorPicker aria-label="Section color" value={section.style?.color ?? sectionType?.color ?? route.style.color ?? "#2563eb"} onChange={(color, historyGroup) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            style: { color },
        }, {
            historyGroup,
        })}/>
              </label>
              <label>
                Section width
                <input type="range" min="2" max="18" step="1" value={section.style?.width ?? 6} onChange={(event) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            style: { width: event.target.valueAsNumber },
        })}/>
              </label>
              <label>
                Section opacity
                <input type="range" min="0.1" max="1" step="0.05" value={section.style?.opacity ?? 1} onChange={(event) => editor.execute({
            type: "section.update",
            sectionId: section.id,
            applyTo: scope,
            style: { opacity: event.target.valueAsNumber },
        })}/>
              </label>
              <DeleteButton label="Remove section" onClick={() => {
            editor.execute({ type: "section.remove", sectionId: section.id });
            onClose();
        }}/>
            </section>);
}
