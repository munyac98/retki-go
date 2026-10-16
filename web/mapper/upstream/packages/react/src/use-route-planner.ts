import type { RoutePlanner } from "@the-mapper/engine";
import { useSyncExternalStore } from "react";

export function useRoutePlanner(planner: RoutePlanner) {
  return useSyncExternalStore(
    (listener) => planner.subscribe(listener),
    () => planner.state,
  );
}
