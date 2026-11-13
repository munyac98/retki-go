import { lineCoordinateAt, nearestLineOffset, nearestRouteAnchor, type Coordinate, type RouteDocument, type RouteEditor, type RoutePlanner } from '@the-mapper/engine';
import type { RouteContextAction, RouteRendererTarget, RendererScreenPoint } from '@the-mapper/renderer';
import type { useRouteBranch } from './useRouteBranch';
export type RouteAction = Readonly<{
    target: RouteRendererTarget;
    coordinate: Coordinate;
    screenPoint: RendererScreenPoint;
}>;
type RouteActionContext = Readonly<{
 sectionsEnabled: boolean;
    route: RouteDocument;
    routeAction: RouteAction | undefined;
    editor: RouteEditor;
    planner: RoutePlanner;
    branch: ReturnType<typeof useRouteBranch>;
    onEditSection(sectionId: string): void;
    setRouteAction(action: RouteAction | undefined): void;
    extendRouteAt(coordinate: Coordinate): void;
    addWaypointAt(coordinate: Coordinate): void;
    applyRouteAction(segmentId: string, coordinate: Coordinate, action: 'marker' | 'waypoint'): void;
    removeWaypoint(waypointId: string): void;
}>;
export function routeContextActions(context: RouteActionContext): readonly RouteContextAction[] {
    const { route, routeAction, editor, planner, branch, onEditSection, setRouteAction, extendRouteAt, addWaypointAt, applyRouteAction, removeWaypoint } = context;
    const { branchDraft, setBranchDraft, startBranch, finishBranch, startBranchFromSegment, finishBranchAtSegment } = branch;
    if (!routeAction)
        return [];
    const target = routeAction.target;
    const anchor = target.kind === "section" ? nearestRouteAnchor(route, routeAction.coordinate) : undefined;
    const segment = route.segments.find(s => s.id === (target.kind === "segment" ? target.segmentId : anchor?.segmentId));
    const returnCoordinate = segment
        ? lineCoordinateAt(segment.geometry, nearestLineOffset(segment.geometry, routeAction.coordinate)) ?? routeAction.coordinate
        : routeAction.coordinate;
    const returnActions: RouteContextAction[] = !route.closed && route.waypoints.length > 1 ? [{
            id: "waypoint.return", label: "Route back here", group: "route", icon: "route.return",
            disabled: route.geometryLocked || planner.state.status === "routing",
            run: () => extendRouteAt(returnCoordinate),
        }] : [];
    if (target.kind === "map") {
        return [{
                id: "waypoint.add",
                label: "Add waypoint here",
                group: "route",
                icon: "waypoint.add",
                disabled: route.geometryLocked,
                run: () => addWaypointAt(routeAction.coordinate),
            }];
    }
    if (target.kind === "waypoint") {
        const index = route.waypoints.findIndex(({ id }) => id === target.waypointId);
        const waypoint = route.waypoints[index];
        if (branchDraft) {
            return [{
                    id: "branch.finish",
                    label: "Rejoin alternate path here",
                    group: "alternate",
                    icon: "branch.finish",
                    disabled: branchDraft.status === "routing"
                        || planner.state.status === "routing"
                        || index <= route.waypoints.findIndex(({ id }) => id === branchDraft.startWaypointId),
                    run: () => finishBranch(target.waypointId),
                }];
        }
        const actions: RouteContextAction[] = index < route.waypoints.length - 1 ? [...returnActions] : [];
        if (!route.closed && index > 0)
            actions.push({
                id: "waypoint.makeStart",
                label: "Make route start",
                group: "route",
                icon: "waypoint.start",
                disabled: route.geometryLocked,
                run: () => { editor.execute({ type: "waypoint.reorder", waypointId: target.waypointId, toIndex: 0 }); },
            });
        if (!route.closed && index !== route.waypoints.length - 1)
            actions.push({
                id: "waypoint.makeFinish",
                label: "Make route finish",
                group: "route",
                icon: "waypoint.finish",
                disabled: route.geometryLocked,
                run: () => { editor.execute({ type: "waypoint.reorder", waypointId: target.waypointId, toIndex: route.waypoints.length - 1 }); },
            });
        if (index < route.waypoints.length - 1)
            actions.push({
                id: "branch.start", label: "Draw alternate from here", group: "alternate", icon: "branch.start",
                disabled: route.geometryLocked || planner.state.status === "routing",
                run: () => startBranch(target.waypointId),
            });
        const outgoing = route.segments.find(({ startWaypointId }) => startWaypointId === target.waypointId);
        if (outgoing)
            actions.push({
                id: "segment.recalculateNext",
                label: "Route next segment again",
                group: "routing",
                icon: "route.refresh",
                disabled: planner.state.status === "routing",
                run: () => planner.recalculateSegment(outgoing.id),
            });
        if (waypoint && route.segments.length > 0) {
            const anchor = nearestRouteAnchor(route, waypoint.coordinate);
            if (anchor) {
                actions.push({
                    id: "marker.add",
                    label: "Add marker here",
                    group: "annotations",
                    icon: "marker.add",
                    closeOnRun: false,
                    run: () => {
                        const document = editor.execute({
                            type: "marker.add",
                            anchor,
                        });
                        const markerId = document.markers.at(-1)?.id;
                        if (markerId) {
                            setRouteAction({ ...routeAction, target: { kind: "marker", markerId } });
                        }
                    },
                });
            }
        }
        actions.push({
            id: "waypoint.remove",
            label: "Remove waypoint",
            group: "danger",
            icon: "delete",
            tone: "danger",
            disabled: route.geometryLocked,
            run: () => removeWaypoint(target.waypointId),
        });
        return actions;
    }
    if (target.kind === "marker")
        return [{
                id: "marker.remove",
                label: "Remove marker",
                group: "danger",
                icon: "delete",
                tone: "danger",
                run: () => { editor.execute({ type: "marker.remove", markerId: target.markerId }); },
            }];
    if (target.kind === "section" && !context.sectionsEnabled) return returnActions;
    if (target.kind === "section")
        return [...returnActions, {
                id: "section.edit",
                label: "Edit section",
                group: "section",
                icon: "section.edit",
                run: () => onEditSection(target.sectionId),
            }, {
                id: "section.remove",
                label: "Remove section",
                group: "danger",
                icon: "delete",
                tone: "danger",
                run: () => {
                    editor.execute({ type: "section.remove", sectionId: target.sectionId });
                },
            }];
    if (target.kind !== "segment")
        return [];
    if (branchDraft) {
        return [
            {
                id: "branch.shape.add",
                label: "Add shaping point here",
                group: "alternate",
                icon: "point.add",
                run: () => setBranchDraft({
                    ...branchDraft,
                    via: [...branchDraft.via, routeAction.coordinate],
                    error: undefined,
                }),
            },
            {
                id: "branch.finish",
                label: "Rejoin alternate path here",
                group: "alternate",
                icon: "branch.finish",
                disabled: branchDraft.status === "routing" || planner.state.status === "routing",
                run: () => finishBranchAtSegment(target.segmentId, routeAction.coordinate),
            },
        ];
    }
    return [
        ...returnActions,
        {
            id: "branch.start", label: "Draw alternate from here", group: "alternate", icon: "branch.start",
            disabled: route.geometryLocked || planner.state.status === "routing",
            run: () => startBranchFromSegment(target.segmentId, routeAction.coordinate),
        },
        {
            id: "marker.add",
            label: "Add marker",
            group: "annotations",
            icon: "marker.add",
            closeOnRun: false,
            run: () => applyRouteAction(target.segmentId, routeAction.coordinate, "marker"),
        },
        {
            id: "waypoint.insert",
            label: "Insert waypoint",
            group: "route",
            icon: "waypoint.add",
            disabled: route.geometryLocked,
            run: () => applyRouteAction(target.segmentId, routeAction.coordinate, "waypoint"),
        },
        {
            id: "segment.recalculate",
            label: "Route this segment again",
            group: "routing",
            icon: "route.refresh",
            disabled: planner.state.status === "routing",
            run: () => planner.recalculateSegment(target.segmentId),
        },
    ];
}
export function routeContextTitle(route: RouteDocument, routeAction: RouteAction | undefined): string | undefined {
    const target = routeAction?.target;
    if (target?.kind === "waypoint") {
        const index = route.waypoints.findIndex(({ id }) => id === target.waypointId);
        return index === 0
            ? "Route start"
            : index === route.waypoints.length - 1 ? "Route finish" : `Waypoint ${index + 1}`;
    }
    if (target?.kind === "marker") {
        return route.markers.find(({ id }) => id === target.markerId)?.label ?? "Marker";
    }
    if (target?.kind === "section") {
        return route.sections.find(({ id }) => id === target.sectionId)?.name ?? "Route section";
    }
    return undefined;
}
