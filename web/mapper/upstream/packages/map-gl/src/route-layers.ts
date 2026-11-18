import {waypointIcons} from './waypoint-icons';
import type { Map, SymbolLayerSpecification } from 'maplibre-gl';
import type { RouteDocument } from '@the-mapper/engine';
import type { RouteAlternativeOverlay } from '@the-mapper/renderer';
import type { MapGlRendererOptions } from './map-gl-renderer';
import { alternativeGeoJson, routeGeoJson, segmentGeoJson, emptyLineGeoJson, waypointGeoJson } from './route-geo-json';
import { markerGeoJson, sectionGeoJson, sectionBoundaryGeoJson } from './annotation-geo-json';
import { builtInDirectionIcons, builtInLinePatterns, directionIconId, linePatternId } from './route-images';
import { ALTERNATIVE_SOURCE_ID, ALTERNATIVE_CASING_LAYER_ID, ALTERNATIVE_LAYER_ID, ALTERNATIVE_LABEL_LAYER_ID, ALTERNATIVE_HIT_LAYER_ID, ROUTE_SOURCE_ID, ROUTE_SHADOW_LAYER_ID, ROUTE_CASING_LAYER_ID, ROUTE_LAYER_ID, ROUTE_PATTERN_LAYER_ID, ROUTE_ARROW_LAYER_ID, ROUTE_LABEL_LAYER_ID, ROUTE_OVERLAY_LAYER_ID, ROUTE_OVERLAY_DASH_LAYER_ID, ROUTE_OVERLAY_DOT_LAYER_ID, LINE_PATTERN_IMAGE_PREFIX, ROUTE_DRAG_SOURCE_ID, ROUTE_DRAG_LAYER_ID, ROUTE_HIT_SOURCE_ID, ROUTE_HIT_LAYER_ID, SECTION_SOURCE_ID, SECTION_CASING_LAYER_ID, SECTION_LAYER_ID, SECTION_PATTERN_LAYER_ID, SECTION_LABEL_LAYER_ID, SECTION_BOUNDARY_SOURCE_ID, SECTION_BOUNDARY_SHADOW_LAYER_ID, SECTION_BOUNDARY_LAYER_ID, SECTION_BOUNDARY_LABEL_LAYER_ID, MARKER_SOURCE_ID, MARKER_SHADOW_LAYER_ID, MARKER_LAYER_ID, MARKER_ASSET_LAYER_ID, MARKER_OVERLAP_ASSET_LAYER_ID, MARKER_LABEL_LAYER_ID, MARKER_TEXT_LAYER_ID, MARKER_IMAGE_PREFIX, WAYPOINT_SOURCE_ID, WAYPOINT_HIT_LAYER_ID, WAYPOINT_SHADOW_LAYER_ID, WAYPOINT_LAYER_ID, WAYPOINT_LABEL_LAYER_ID } from './layer-ids';
type LayerSetup = Readonly<{
    map: Map;
    document: RouteDocument;
    options: MapGlRendererOptions;
    defaultTextFont: readonly string[] | undefined;
    alternatives: readonly RouteAlternativeOverlay[];
    routeData: ReturnType<typeof routeGeoJson>;
    waypoints: ReturnType<typeof waypointGeoJson>;
    assetIds: ReadonlySet<string>;
    markerKinds: Parameters<typeof markerGeoJson>[4];
    getDocument(): RouteDocument;
    isDraggingWaypoint(): boolean;
    renderAlternativeStyles(): void;
    bindHoverEvents: boolean;
}>;
export function installRouteLayers({ map, document, options, defaultTextFont, alternatives, routeData, waypoints, assetIds, markerKinds, getDocument, isDraggingWaypoint, renderAlternativeStyles, bindHoverEvents }: LayerSetup): void {
    map.addSource(ALTERNATIVE_SOURCE_ID, {
        type: "geojson",
        data: alternativeGeoJson(alternatives),
    });
    map.addLayer({
        id: ALTERNATIVE_CASING_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": ["get", "casingColor"],
            "line-opacity": ["get", "casingOpacity"],
            "line-width": ["+", ["get", "width"], 3],
        },
    });
    map.addLayer({
        id: ALTERNATIVE_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["!=", ["get", "placement"], "above-route"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": ["get", "color"],
            "line-opacity": ["get", "opacity"],
            "line-width": ["get", "width"],
        },
    });
    map.addLayer({
        id: ALTERNATIVE_LABEL_LAYER_ID,
        type: "symbol",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["!=", ["get", "label"], ""],
        layout: {
            "symbol-placement": "line-center",
            "text-field": ["get", "label"],
            "text-size": 11,
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: {
            "text-color": "#334155",
            "text-halo-color": "rgba(255,255,255,0.92)",
            "text-halo-width": 3,
        },
    });
    map.addLayer({
        id: ALTERNATIVE_HIT_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["==", ["get", "interactive"], true],
        paint: {
            "line-color": "#000000",
            "line-opacity": 0.01,
            "line-width": 18,
        },
    });
    if (bindHoverEvents) {
        map.on("mouseenter", ALTERNATIVE_HIT_LAYER_ID, () => {
            map.getCanvas().style.cursor = "pointer";
        });
        map.on("mouseleave", ALTERNATIVE_HIT_LAYER_ID, () => {
            map.getCanvas().style.cursor = "";
        });
    }
    renderAlternativeStyles();
    map.addSource(ROUTE_SOURCE_ID, {
        type: "geojson",
        data: routeData,
        // line-progress drives the optional route gradient.
        lineMetrics: true,

    });
    map.addLayer({
        id: ROUTE_SHADOW_LAYER_ID,
        type: "line",
        source: ROUTE_SOURCE_ID,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": options.routeAppearance?.shadowColor ?? "#0f172a",
            "line-opacity": options.routeAppearance?.shadowOpacity ?? 0.18,
            "line-blur": options.routeAppearance?.shadowBlur ?? 1.2,
            "line-translate": [0, 1],
            "line-width": 12,
        },
    });
    map.addLayer({
        id: ROUTE_CASING_LAYER_ID,
        type: "line",
        source: ROUTE_SOURCE_ID,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": options.routeAppearance?.casingColor ?? "#ffffff",
            "line-opacity": options.routeAppearance?.casingOpacity ?? (document.style.casingColor ? 0.88 : 0),
            "line-width": 9,
        },
    });
    map.addLayer({
        id: ROUTE_LAYER_ID,
        type: "line",
        source: ROUTE_SOURCE_ID,
        layout: {
            "line-cap": "round",
            "line-join": "round",
        },
    });
    for (const pattern of builtInLinePatterns()) {
        const id = linePatternId(pattern.id);
        if (!map.hasImage(id)) {
            map.addImage(id, pattern.image, { pixelRatio: pattern.pixelRatio ?? 1 });
        }
    }
    for (const pattern of options.linePatterns ?? []) {
        const id = linePatternId(pattern.id);
        if (map.hasImage(id))
            map.removeImage(id);
        map.addImage(id, pattern.image, { pixelRatio: pattern.pixelRatio ?? 1 });
    }
    map.addLayer({
        id: ROUTE_PATTERN_LAYER_ID,
        type: "line",
        source: ROUTE_SOURCE_ID,
        layout: { "line-cap": "round", "line-join": "round", visibility: "none" },
        paint: {
            "line-pattern": linePatternId("dots"),
            "line-width": 5,
        },
    });
    for (const icon of builtInDirectionIcons()) {
        const id = directionIconId(icon.id);
        if (!map.hasImage(id)) {
            map.addImage(id, icon.image, {
                pixelRatio: icon.pixelRatio ?? 1,
                sdf: icon.sdf ?? false,
            });
        }
    }
    for (const icon of options.directionIcons ?? []) {
        const id = directionIconId(icon.id);
        if (map.hasImage(id))
            map.removeImage(id);
        map.addImage(id, icon.image, {
            pixelRatio: icon.pixelRatio ?? 1,
            sdf: icon.sdf ?? false,
        });
    }
    map.addLayer({
        id: ROUTE_OVERLAY_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["==", ["get", "placement"], "above-route"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": ["get", "color"],
            "line-opacity": ["get", "opacity"],
            "line-width": ["get", "width"],
        },
    });
    map.addLayer({
        id: ROUTE_OVERLAY_DASH_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["all", ["==", ["get", "placement"], "above-route"], ["==", ["get", "decoration"], "dashed"]],
        layout: { "line-cap": "butt", "line-join": "round" },
        paint: {
            "line-color": ["get", "decorationColor"],
            "line-opacity": ["get", "opacity"],
            "line-width": 1.25,
            "line-dasharray": [1, 3],
        },
    });
    map.addLayer({
        id: ROUTE_OVERLAY_DOT_LAYER_ID,
        type: "line",
        source: ALTERNATIVE_SOURCE_ID,
        filter: ["all", ["==", ["get", "placement"], "above-route"], ["==", ["get", "decoration"], "dotted"]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": ["get", "decorationColor"],
            "line-opacity": ["get", "opacity"],
            "line-width": 1.8,
            "line-dasharray": [0.1, 3],
        },
    });
    map.addLayer({
        id: ROUTE_ARROW_LAYER_ID,
        type: "symbol",
        source: ROUTE_SOURCE_ID,
        layout: {
            "symbol-placement": "line",
            "symbol-spacing": 160,
            "icon-image": directionIconId("chevron"),
            "icon-keep-upright": false,
            "icon-rotation-alignment": "map",
            "icon-size": 0.95,
            "icon-padding": 2,
            // Direction matters more than a street label; never drop arrows on collision.
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
        },
        paint: {
            "icon-color": "#ffffff",
            "icon-halo-color": "rgba(0,0,0,0)",
            "icon-halo-width": 0,
        },
    });
    map.addLayer({
        id: ROUTE_LABEL_LAYER_ID,
        type: "symbol",
        source: ROUTE_SOURCE_ID,
        filter: ["!=", ["get", "label"], ""],
        layout: {
            "symbol-placement": "line-center",
            "text-field": ["get", "label"],
            "text-size": 12,
            "text-offset": [0, -1.2],
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: {
            "text-color": "#0f172a",
            "text-halo-color": "rgba(255,255,255,0.96)",
            "text-halo-width": 2,
        },
    });
    map.addSource(ROUTE_DRAG_SOURCE_ID, {
        type: "geojson",
        data: emptyLineGeoJson(),
    });
    map.addLayer({
        id: ROUTE_DRAG_LAYER_ID,
        type: "line",
        source: ROUTE_DRAG_SOURCE_ID,
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-color": "#f59e0b",
            "line-dasharray": [2, 2],
            "line-width": 4,
        },
    });
    map.addSource(ROUTE_HIT_SOURCE_ID, {
        type: "geojson",
        data: segmentGeoJson(document),
    });
    map.addLayer({
        id: ROUTE_HIT_LAYER_ID,
        type: "line",
        source: ROUTE_HIT_SOURCE_ID,
        paint: {
            "line-color": "#000000",
            "line-opacity": 0.01,
            "line-width": 20,
        },
    });
    map.addSource(SECTION_SOURCE_ID, {
        type: "geojson",
        data: sectionGeoJson(document),
    });
    map.addLayer({
        id: SECTION_CASING_LAYER_ID,
        type: "line",
        source: SECTION_SOURCE_ID,
        layout: {
            "line-cap": "round",
            "line-join": "round",
        },
        paint: {
            "line-color": "#ffffff",
            "line-opacity": 0.94,
            "line-width": ["+", ["get", "width"], 4],
        },
    });
    map.addLayer({
        id: SECTION_LAYER_ID,
        type: "line",
        source: SECTION_SOURCE_ID,
        layout: {
            "line-cap": "round",
            "line-join": "round",
        },
        paint: {
            "line-color": ["get", "color"],
            "line-opacity": ["get", "opacity"],
            "line-width": ["get", "width"],
        },
    });
    map.addLayer({
        id: SECTION_PATTERN_LAYER_ID,
        type: "line",
        source: SECTION_SOURCE_ID,
        filter: ["!=", ["get", "pattern"], ""],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
            "line-pattern": ["image", ["concat", LINE_PATTERN_IMAGE_PREFIX, ["get", "pattern"]]],
            "line-opacity": ["get", "opacity"],
            "line-width": ["get", "width"],
        },
    });
    map.addLayer({
        id: SECTION_LABEL_LAYER_ID,
        type: "symbol",
        source: SECTION_SOURCE_ID,
        filter: ["!=", ["get", "label"], ""],
        layout: {
            "symbol-placement": "line-center",
            "text-field": ["get", "label"],
            "text-size": 12,
            "text-offset": [0, -1.1],
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: {
            "text-color": "#111827",
            "text-halo-color": "#ffffff",
            "text-halo-width": 2,
        },
    });
    map.addSource(SECTION_BOUNDARY_SOURCE_ID, {
        type: "geojson",
        data: sectionBoundaryGeoJson(document),
    });
    map.addLayer({
        id: SECTION_BOUNDARY_SHADOW_LAYER_ID,
        type: "circle",
        source: SECTION_BOUNDARY_SOURCE_ID,
        paint: pointShadowPaint(10),
    });
    map.addLayer({
        id: SECTION_BOUNDARY_LAYER_ID,
        type: "circle",
        source: SECTION_BOUNDARY_SOURCE_ID,
        paint: {
            "circle-color": ["get", "color"],
            "circle-radius": 7,
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
        },
    });
    map.addLayer({
        id: SECTION_BOUNDARY_LABEL_LAYER_ID,
        type: "symbol",
        source: SECTION_BOUNDARY_SOURCE_ID,
        layout: {
            "text-field": ["get", "label"],
            "text-size": 10,
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: { "text-color": "#ffffff" },
    });
    map.addSource(MARKER_SOURCE_ID, {
        type: "geojson",
        data: markerGeoJson(document, undefined, undefined, assetIds, markerKinds),
    });
    map.addLayer({
        id: MARKER_SHADOW_LAYER_ID,
        type: "circle",
        source: MARKER_SOURCE_ID,
        filter: ["!", ["has", "assetId"]],
        paint: pointShadowPaint(12),
    });
    map.addLayer({
        id: MARKER_LAYER_ID,
        type: "circle",
        source: MARKER_SOURCE_ID,
        filter: ["!", ["has", "assetId"]],
        paint: {
            "circle-color": ["get", "color"],
            "circle-radius": ["*", 9, ["get", "size"]],
            "circle-opacity": ["get", "opacity"],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 2,
        },
    });
    map.addLayer({
        id: MARKER_LABEL_LAYER_ID,
        type: "symbol",
        source: MARKER_SOURCE_ID,
        filter: ["!", ["has", "assetId"]],
        layout: {
            "text-field": ["get", "glyph"],
            "text-size": ["*", 11, ["get", "size"]],
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: { "text-color": "#ffffff", "text-opacity": ["get", "opacity"] },
    });
    map.addLayer(markerAssetLayer(MARKER_ASSET_LAYER_ID, false));
    map.addLayer(markerAssetLayer(MARKER_OVERLAP_ASSET_LAYER_ID, true));
    map.addLayer({
        id: MARKER_TEXT_LAYER_ID,
        type: "symbol",
        source: MARKER_SOURCE_ID,
        filter: ["==", ["get", "labelVisible"], true],
        layout: {
            "text-field": ["get", "label"],
            "text-size": ["get", "labelSize"],
            "text-offset": ["get", "labelOffset"],
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: {
            "text-color": ["get", "labelColor"],
            "text-halo-color": ["get", "labelHaloColor"],
            "text-halo-width": ["get", "labelHaloWidth"],
        },
    });
    if (bindHoverEvents) {
        map.on("mouseenter", ROUTE_HIT_LAYER_ID, () => {
            map.getCanvas().style.cursor = getDocument().geometryLocked ? "pointer" : "grab";
        });
        map.on("mouseleave", ROUTE_HIT_LAYER_ID, () => {
            if (!isDraggingWaypoint())
                map.getCanvas().style.cursor = "";
        });
    }
    map.addSource(WAYPOINT_SOURCE_ID, {
        type: "geojson",
        data: waypoints,
    });
    map.addLayer({
        id: WAYPOINT_HIT_LAYER_ID,
        type: "circle",
        source: WAYPOINT_SOURCE_ID,
        paint: {
            "circle-radius": [
                "case",
                ["==", ["get", "kind"], "via"],
                12,
                ["+", ["get", "radius"], 4],
            ],
            "circle-opacity": 0.01,
        },
    });
    map.addLayer({
        id: WAYPOINT_SHADOW_LAYER_ID,
        type: "circle",
        source: WAYPOINT_SOURCE_ID,
        filter: ["!=", ["get", "kind"], "via"],
        paint: {
            ...pointShadowPaint(7),
            "circle-radius": ["+", ["get", "radius"], 2],
        },
    });
    map.addLayer({
        id: WAYPOINT_LAYER_ID,
        type: "circle",
        source: WAYPOINT_SOURCE_ID,
        paint: {
            "circle-color": ["get", "color"],
            "circle-radius": [
                "case",
                ["all", ["==", ["get", "kind"], "via"], ["boolean", ["feature-state", "hover"], false]],
                6,
                ["get", "radius"],
            ],
            "circle-opacity": ["case", ["==", ["get", "kind"], "via"], 0.55, 1],
            "circle-stroke-color": options.waypointStyle?.strokeColor ?? "#ffffff",
            "circle-stroke-width": 2.5,
        },
    });
    for (const icon of waypointIcons()) {
        if (!map.hasImage(icon.id)) map.addImage(icon.id, icon.image, {pixelRatio: 2});
    }
    map.addLayer({
        id: WAYPOINT_LABEL_LAYER_ID,
        type: "symbol",
        source: WAYPOINT_SOURCE_ID,
        filter: ["!=", ["get", "icon"], ""],
        layout: {
            "icon-image": ["get", "icon"],
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            "text-optional": true,
            "text-field": ["match", ["get", "kind"], "start", "Start", "finish", "Finish", "loop", "Start / finish", ""],
            "text-size": 11,
            "text-anchor": "top",
            "text-offset": [0, 1.6],
            ...textFontLayout(options.textFont ?? defaultTextFont),
        },
        paint: { "text-color": "#283d48", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
    });
}
function pointShadowPaint(radius: number) {
    return {
        "circle-color": "#0f172a",
        "circle-radius": radius,
        "circle-opacity": 0.2,
        "circle-blur": 0.55,
        "circle-translate": [0, 1] as [
            number,
            number
        ],
    };
}
function markerAssetLayer(id: string, allowOverlap: boolean): SymbolLayerSpecification {
    return {
        id,
        type: "symbol",
        source: MARKER_SOURCE_ID,
        filter: [
            "all",
            ["has", "assetId"],
            [allowOverlap ? "==" : "!=", ["get", "allowOverlap"], true],
        ],
        layout: {
            "icon-image": ["concat", MARKER_IMAGE_PREFIX, ["get", "assetId"]],
            "icon-size": ["get", "size"],
            "icon-rotate": ["get", "rotation"],
            "icon-anchor": ["get", "anchor"],
            "icon-offset": ["get", "offset"],
            "icon-allow-overlap": allowOverlap,
        },
        paint: { "icon-opacity": ["get", "opacity"] },
    };
}
function textFontLayout(font: readonly string[] | undefined) {
    return font ? { "text-font": [...font] } : {};
}
