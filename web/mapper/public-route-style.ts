import type {RouteDocument} from '@the-mapper/engine';

/** Quiet direction cues for the read-only map; never mutate the saved route. */
export function publicRouteDocument(document: RouteDocument): RouteDocument {
 return {...document, geometryLocked: true, style: {...document.style, direction: {
  ...document.style.direction,
  icon: 'chevron', size: .85, spacing: 200,
  color: '#ffffff', haloColor: 'rgba(30,55,42,.45)', haloWidth: .4, opacity: .95,
 }}};
}
