import {
  lineCoordinateAt,
  sliceLine,
  type Coordinate,
  type RouteDocument,
  type RouteSection,
} from "@the-mapper/engine";

export type MovedSectionBoundary = Readonly<{
  sectionId: string;
  boundary: "start" | "end";
}>;

export function markerGeoJson(
  document: RouteDocument,
  movedMarkerId?: string,
  movedCoordinate?: [number, number],
  availableAssetIds: ReadonlySet<string> = new Set(),
  markerKinds: ReadonlyMap<string, Readonly<{
    label: string;
    presentation?: import("@the-mapper/engine").RouteMarkerPresentation;
  }>> = new Map(),
) {
  const segments = new Map(document.segments.map((segment) => [segment.id, segment]));
  const annotationTypes = new Map(
    document.annotationTypes.map((annotationType) => [annotationType.id, annotationType]),
  );
  return {
    type: "FeatureCollection" as const,
    features: document.markers.flatMap((marker) => {
      const segment = segments.get(marker.anchor.segmentId);
      const coordinate = segment
        ? lineCoordinateAt(segment.geometry, marker.anchor.offset)
        : undefined;
      if (!coordinate) return [];
      const annotationType = marker.annotationTypeId
        ? annotationTypes.get(marker.annotationTypeId)
        : undefined;
      const markerKind = marker.kind ? markerKinds.get(marker.kind) : undefined;
      const presentation = {
        ...markerKind?.presentation,
        ...annotationType?.markerPresentation,
        ...marker.presentation,
        label: {
          ...annotationType?.markerPresentation?.label,
          ...marker.presentation?.label,
        },
      };
      const assetId = presentation.assetId && availableAssetIds.has(presentation.assetId)
        ? presentation.assetId
        : undefined;
      return [{
        type: "Feature" as const,
        id: marker.id,
        properties: {
          color: presentation.color ?? annotationType?.color ?? "#7c3aed",
          glyph: presentation.glyph ?? annotationType?.icon
            ?? ((marker.label ?? annotationType?.label ?? markerKind?.label ?? "M").trim().charAt(0).toUpperCase() || "M"),
          label: marker.label ?? annotationType?.label ?? markerKind?.label ?? "Marker",
          labelVisible: presentation.label.visible ?? false,
          labelColor: presentation.label.color ?? "#0f172a",
          labelSize: presentation.label.size ?? 12,
          labelHaloColor: presentation.label.haloColor ?? "rgba(255,255,255,0.94)",
          labelHaloWidth: presentation.label.haloWidth ?? 2,
          labelOffset: presentation.label.offset ?? [0, 1.5],
          size: presentation.size ?? 1,
          opacity: presentation.opacity ?? 1,
          rotation: presentation.rotation ?? 0,
          anchor: presentation.anchor ?? "center",
          allowOverlap: presentation.allowOverlap ?? false,
          offset: presentation.offset ?? [0, 0],
          ...(assetId ? { assetId } : {}),
          markerId: marker.id,
        },
        geometry: {
          type: "Point" as const,
          coordinates: marker.id === movedMarkerId && movedCoordinate
            ? movedCoordinate
            : toLngLat(coordinate),
        },
      }];
    }),
  };
}

export function sectionBoundaryGeoJson(
  document: RouteDocument,
  movedBoundary?: MovedSectionBoundary,
  movedCoordinate?: [number, number],
) {
  const annotationTypes = new Map(
    document.annotationTypes.map((annotationType) => [annotationType.id, annotationType]),
  );
  return {
    type: "FeatureCollection" as const,
    features: document.sections.flatMap((section) => {
      const annotationType = section.annotationTypeId
        ? annotationTypes.get(section.annotationTypeId)
        : undefined;
      return (["start", "end"] as const).flatMap((boundary) => {
        const anchor = section[boundary];
        const segment = document.segments.find(({ id }) => id === anchor.segmentId);
        const coordinate = segment
          ? lineCoordinateAt(segment.geometry, anchor.offset)
          : undefined;
        if (!coordinate) return [];
        const moved = movedBoundary?.sectionId === section.id
          && movedBoundary.boundary === boundary
          && movedCoordinate;
        return [{
          type: "Feature" as const,
          id: `${section.id}:${boundary}`,
          properties: {
            sectionId: section.id,
            boundary,
            label: boundary === "start" ? "S" : "E",
            color: section.style?.color
              ?? annotationType?.color
              ?? document.style.color
              ?? "#2563eb",
          },
          geometry: {
            type: "Point" as const,
            coordinates: moved || toLngLat(coordinate),
          },
        }];
      });
    }),
  };
}

export function sectionGeoJson(document: RouteDocument) {
  const annotationTypes = new Map(
    document.annotationTypes.map((annotationType) => [annotationType.id, annotationType]),
  );
  return {
    type: "FeatureCollection" as const,
    features: document.sections.flatMap((section) => {
      const coordinates = sectionCoordinates(document, section);
      if (coordinates.length < 2) return [];
      const annotationType = section.annotationTypeId
        ? annotationTypes.get(section.annotationTypeId)
        : undefined;
      return [{
        type: "Feature" as const,
        id: section.id,
        properties: {
          sectionId: section.id,
          color: section.style?.color ?? annotationType?.color ?? document.style.color ?? "#2563eb",
          animated: section.style?.animation?.enabled === true,
          animationType: section.style?.animation?.enabled === true
            ? section.style.animation.type ?? "pulse"
            : "",
          label: document.labels?.sectionNames === false
            ? ""
            : section.name ?? annotationType?.label ?? "",
          opacity: section.style?.opacity ?? document.style.opacity ?? 1,
          pattern: section.style?.pattern?.id ?? "",
          width: section.style?.width ?? document.style.width ?? 4,
        },
        geometry: {
          type: "LineString" as const,
          coordinates: coordinates.map(toLngLat),
        },
      }];
    }),
  };
}

function sectionCoordinates(document: RouteDocument, section: RouteSection) {
  const startIndex = document.segments.findIndex(({ id }) => id === section.start.segmentId);
  const endIndex = document.segments.findIndex(({ id }) => id === section.end.segmentId);
  if (startIndex === -1 || endIndex < startIndex) return [];

  const coordinates: Coordinate[] = [];
  for (let index = startIndex; index <= endIndex; index += 1) {
    const segment = document.segments[index];
    if (!segment) continue;
    const geometry = sliceLine(
      segment.geometry,
      index === startIndex ? section.start.offset : 0,
      index === endIndex ? section.end.offset : 1,
    );
    for (const coordinate of geometry.coordinates) {
      const previous = coordinates.at(-1);
      if (
        previous?.longitude === coordinate.longitude
        && previous.latitude === coordinate.latitude
      ) continue;
      coordinates.push(coordinate);
    }
  }
  return coordinates;
}

function toLngLat(coordinate: Coordinate): [number, number] {
  return [coordinate.longitude, coordinate.latitude];
}
