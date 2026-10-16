export type RouteEditorErrorCode =
  | "annotation_type_in_use"
  | "annotation_type_not_found"
  | "geometry_locked"
  | "insufficient_waypoints"
  | "invalid_route_anchor"
  | "invalid_route_name"
  | "invalid_route_segment"
  | "invalid_external_reference"
  | "invalid_plugin_id"
  | "invalid_variant_name"
  | "invalid_variant_branch"
  | "invalid_waypoint_index"
  | "marker_not_found"
  | "segment_not_found"
  | "section_not_found"
  | "variant_not_found"
  | "waypoint_not_found";

export class RouteEditorError extends Error {
  readonly code: RouteEditorErrorCode;

  constructor(code: RouteEditorErrorCode, message: string) {
    super(message);
    this.name = "RouteEditorError";
    this.code = code;
  }
}
