import { routeVariantGeometries, type RouteDocument, type RouteSpanFact } from '@the-mapper/engine';
import type { RouteAlternativeOverlay } from '@the-mapper/renderer';
import { variantName } from '../../variant-name';
import { surfaceOverlays } from '../../surface-overlays';
import type { useRouteBranch } from './useRouteBranch';
type OverlayOptions = Readonly<{
    compareVariants: boolean;
    branchDraft: ReturnType<typeof useRouteBranch>['branchDraft'];
    surfaceVisible: boolean;
    surfaceFacts: readonly RouteSpanFact[] | undefined;
}>;
export function buildRouteOverlays(route: RouteDocument, { compareVariants, branchDraft, surfaceVisible, surfaceFacts }: OverlayOptions): RouteAlternativeOverlay[] {
    const variants = compareVariants ? (route.variants ?? []).flatMap((variant) => (variant.id === route.activeVariantId
        ? []
        : routeVariantGeometries(variant, route.variantNetwork).map((geometry, geometryIndex) => ({
            id: `variant:${variant.id}:${geometryIndex}`,
            gradientGroup: `variant:${variant.id}`,
            geometry,
            style: variant.style ?? { color: variant.color },
            label: geometryIndex === 0
                ? variantName(variant.name)
                : "",
        })))) : [];
    const activeVariant = route.variants?.find(({ id }) => id === route.activeVariantId);
    const assignedBranchIds = new Set(activeVariant?.branchAssignments?.map(({ branchId }) => branchId));
    const branches = compareVariants && activeVariant
        ? (route.variantNetwork?.branches ?? []).flatMap((branch) => {
            const startIndex = activeVariant.waypointIds?.indexOf(branch.startWaypointId) ?? -1;
            const endIndex = activeVariant.waypointIds?.indexOf(branch.endWaypointId) ?? -1;
            if (assignedBranchIds.has(branch.id) || startIndex === -1 || endIndex <= startIndex)
                return [];
            const owner = route.variants?.find(({ id }) => id === branch.id);
            return routeVariantGeometries(branch, route.variantNetwork).map((geometry, geometryIndex) => ({
                id: `branch:${branch.id}:${geometryIndex}`,
                gradientGroup: `branch:${branch.id}`,
                geometry,
                style: owner?.style ?? { color: owner?.color ?? "#f59e0b" },
                label: geometryIndex === 0 ? `Use ${variantName(branch.name)}` : "",
            }));
        })
        : [];
    const start = route.waypoints.find(({ id }) => id === branchDraft?.startWaypointId)?.coordinate;
    const draft = start && branchDraft && branchDraft.via.length > 0
        ? [{
                id: "draft:branch",
                geometry: { type: "LineString" as const, coordinates: [start, ...branchDraft.via] },
                color: "#f59e0b",
                opacity: 0.9,
                width: 4,
                label: "Branch draft",
            }]
        : [];
    const surfaces = surfaceVisible ? surfaceOverlays(route, surfaceFacts ?? []) : [];
    return [...variants, ...branches, ...draft, ...surfaces];
}
