import {
  RouteMarkerKindRegistry,
  type RouteMarkerField,
  type RouteMarkerKind,
} from "@the-mapper/renderer";

export const DEFAULT_MARKER_KINDS: readonly RouteMarkerKind[] = [
  markerKind("regroup", "Regroup", "Ride", "R", "#0f766e", "Wait here so the group can come back together.", [
    { key: "waitMinutes", label: "Maximum wait (minutes)", type: "number" },
    { key: "instructions", label: "Regroup instructions", type: "text", placeholder: "Wait past the intersection" },
  ]),
  markerKind("cafe", "Café stop", "Food & drink", "C", "#92400e", "Coffee, food, and a planned break.", [
    { key: "plannedMinutes", label: "Planned stop (minutes)", type: "number" },
    { key: "website", label: "Website", type: "text", placeholder: "https://…" },
  ]),
  markerKind("water", "Water", "Food & drink", "W", "#0284c7", "A place to refill bottles."),
  markerKind("food", "Food", "Food & drink", "F", "#ea580c", "A planned food stop."),
  markerKind("viewpoint", "Viewpoint", "Places", "V", "#7c3aed", "A lookout or scenic stop."),
  markerKind("photo", "Photo spot", "Places", "P", "#db2777", "A planned photo stop."),
  markerKind("repair", "Bike repair", "Support", "B", "#475569", "Bike shop, tools, or mechanical support."),
  markerKind("first-aid", "First aid", "Support", "+", "#dc2626", "Medical or first-aid support."),
  markerKind("toilets", "Toilets", "Support", "T", "#4f46e5", "Public washrooms."),
  markerKind("hazard", "Hazard", "Safety", "!", "#dc2626", "A dangerous crossing, surface, or obstruction.", [
    {
      key: "severity",
      label: "Severity",
      type: "select",
      options: [
        { value: "caution", label: "Caution" },
        { value: "danger", label: "Danger" },
        { value: "impassable", label: "Impassable" },
      ],
    },
    { key: "warning", label: "Warning", type: "text", placeholder: "Describe the hazard" },
  ]),
  markerKind("parking", "Parking", "Logistics", "P", "#334155", "Vehicle parking or ride meeting point."),
  markerKind("lodging", "Lodging", "Logistics", "L", "#0369a1", "Hotel, campsite, or overnight stop."),
];

export const markerKinds = new RouteMarkerKindRegistry(DEFAULT_MARKER_KINDS);

function markerKind(
  id: string,
  label: string,
  category: string,
  glyph: string,
  color: string,
  description: string,
  fields?: readonly RouteMarkerField[],
): RouteMarkerKind {
  return {
    id,
    label,
    category,
    description,
    presentation: { glyph, color, label: { visible: true } },
    ...(fields ? { fields } : {}),
  };
}
