import type { RouteDocument } from "../document/route-document.js";

export interface RouteDocumentStore {
  load(routeId: string): Promise<RouteDocument | undefined>;
  save(document: RouteDocument): Promise<void>;
  remove(routeId: string): Promise<void>;
}
