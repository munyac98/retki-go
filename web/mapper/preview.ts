import '../../internal/web/assets/route-visuals.js';
import { RouteEditor, routeElevationMetrics } from '@the-mapper/engine';
import { createRouteRenderer } from './route-renderer';
import { MapGlContributionRegistry } from '@the-mapper/map-gl';
import { markerKinds } from './upstream/editor/marker-kinds';
import { surfaceReport, reportFacts } from './surfaces';
import { surfaceOverlays } from './surface-overlays';
import { bindProfileHover } from './profile-hover';
import { documentFromSavedRoute, flattened } from './route-document';
import { recoverElevation } from './terrain-elevation';
import { legendEntries, legendTitle, routeBackground } from './route-legend';
const container = document.getElementById('public-route-map');
const payload = document.getElementById('public-route');
if (container && payload) {
    const route = JSON.parse(payload.textContent!);
    const raw = documentFromSavedRoute(route);
    {
        const editor = new RouteEditor(raw);
        const variants = route.Variants?.variants || [{ id: 'primary', name: route.Name, distanceMeters: route.DistanceM, elevationGainMeters: route.ElevationGainM }];
        const selected = route.VariantID || raw.variants?.[0]?.id;
        if (selected && raw.variants?.some((v: any) => v.id === selected))
            editor.execute({ type: 'variant.select', variantId: selected }, { history: 'ignore' });
        let doc = { ...editor.document, geometryLocked: true };
        const contributions = new MapGlContributionRegistry();
        let map: any = null, hover: any = null, popup: any = null, profileControls: any = null;
        const visuals = (window as any).RetkiRouteVisuals;
        let elevationRequest: AbortController | undefined;
        let elevationSegments = doc.segments;
        const enrichElevation = () => {
            if (elevationSegments === doc.segments && elevationRequest)
                return;
            elevationRequest?.abort();
            elevationSegments = doc.segments;
            if (!map || routeElevationMetrics(doc))
                return;
            const original = doc, request = new AbortController();
            elevationRequest = request;
            void recoverElevation(map, original, request.signal).then(segments => {
                if (!segments || request.signal.aborted || doc !== original)
                    return;
                editor.execute({ type: 'segments.replace', segments }, { history: 'ignore' });
                doc = { ...editor.document, geometryLocked: true };
                elevationSegments = doc.segments;
                session.setDocument(doc);
                renderProfile();
            }).catch(() => { });
        };
        const renderSurfaces = () => {
            if (!map)
                return;
            const meta = variants.find((v: any) => v.id === doc.activeVariantId);
            const report = surfaceReport(doc) || meta?.path?.annotations?.surface;
            const summary = document.getElementById('public-route-surface-summary');
            session.setRouteAlternatives?.(surfaceOverlays(doc, reportFacts(doc, report) || []));
            visuals.renderSurfaceSummary(report, summary);
            if (summary)
                summary.hidden = !report;
        };
        contributions.register({ id: 'retki-public', mount(ctx) {
                map = ctx.map;
                map.scrollZoom.disable();
                renderSurfaces();
                enrichElevation();
                const unbindHover = bindProfileHover(map, () => doc, () => profileControls);
                return { setDocument() { renderSurfaces(); enrichElevation(); }, destroy() { elevationRequest?.abort(); unbindHover(); hover?.remove(); popup?.remove(); } };
            } });
        const renderer = createRouteRenderer({ accessToken: container.dataset.mapboxToken!, markerKinds, contributions });
        const session = renderer.mount(container, doc);
        session.setWaypointVisibility?.(true);
        session.fitToRoute();
        session.subscribe(event => {
            if (event.type !== 'target.activate' || event.target.kind !== 'marker' || !map)
                return;
            const marker = doc.markers.find(m => m.id === event.target.markerId);
            if (!marker)
                return;
            const el = document.createElement('div');
            const title = document.createElement('strong');
            title.textContent = marker.label || markerKinds.values().find(k => k.id === marker.kind)?.label || 'Route stop';
            el.append(title);
            const definition = marker.kind ? markerKinds.get(marker.kind) : undefined;
            for (const field of definition?.fields || []) {
                const value = marker.data?.[field.key];
                if (value === undefined || value === '')
                    continue;
                const p = document.createElement('p');
                p.textContent = `${field.label}: ${field.options?.find(option => option.value === value)?.label || String(value)}`;
                el.append(p);
            }
            popup?.remove();
            popup = new (window as any).mapboxgl.Popup().setLngLat([event.coordinate.longitude, event.coordinate.latitude]).setDOMContent(el).addTo(map);
        });
        // The legend explains section and stop colours; a route without any shows none.
        const renderLegend = () => {
            const legend = document.getElementById('public-route-legend');
            if (!legend)
                return;
            const entries = legendEntries(doc);
            legend.hidden = entries.length === 0;
            const list = document.createElement('ul');
            const routeItem = document.createElement('li');
            routeItem.className = 'public-route-legend__route';
            const line = document.createElement('span');
            line.className = 'public-route-legend__line';
            line.style.background = routeBackground(doc);
            const name = document.createElement('strong');
            name.textContent = legendTitle(doc);
            routeItem.append(line, name);
            list.append(routeItem);
            for (const entry of entries) {
                const item = document.createElement('li');
                const swatch = document.createElement('span');
                swatch.className = 'public-route-legend__marker';
                swatch.style.background = entry.color;
                swatch.textContent = entry.icon ?? '';
                item.append(swatch, entry.label);
                list.append(item);
            }
            legend.replaceChildren(list);
        };
        const renderProfile = () => {
            hover?.remove();
            hover = null;
            const points = flattened(doc);
            const profile = document.getElementById('public-route-elevation-profile');
            if (profile)
                profileControls = visuals.renderElevationProfile(profile, points, !!routeElevationMetrics(doc), (p: any) => {
                    if (!p) {
                        hover?.remove();
                        hover = null;
                        return;
                    }
                    if (!map)
                        return;
                    if (!hover) {
                        const el = document.createElement('span');
                        el.className = 'route-profile-marker';
                        hover = new (window as any).mapboxgl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
                    }
                    else
                        hover.setLngLat([p.lng, p.lat]);
                });
        };
        const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-public-variant]')];
        const update = (id: string) => {
            const meta = variants.find((v: any) => v.id === id);
            if (!meta || !raw.variants?.some((v: any) => v.id === id))
                return false;
            editor.execute({ type: 'variant.select', variantId: id }, { history: 'ignore' });
            doc = { ...editor.document, geometryLocked: true };
            popup?.remove();
            session.setDocument(doc);
            session.fitToRoute();
            renderProfile();
            renderLegend();
            const distance = `${(meta.distanceMeters / 1000).toFixed(1)} km`, climbing = `${meta.elevationGainMeters} m`;
            for (const [selector, text] of [['[data-public-route-name]', meta.name], ['[data-public-route-summary]', `${distance} · ${climbing} climbing`], ['[data-public-distance]', distance], ['[data-public-climbing]', climbing]]) {
                const el = document.querySelector(selector);
                if (el)
                    el.textContent = text;
            }
            for (const link of links)
                link.setAttribute('aria-current', String(link.dataset.publicVariant === id));
            const gpx = document.querySelector<HTMLAnchorElement>('[data-public-gpx]');
            if (gpx) {
                const url = new URL(gpx.href);
                url.searchParams.set('variant', id);
                gpx.href = url.href;
            }
            return true;
        };
        for (const link of links)
            link.addEventListener('click', event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
                    return;
                if (!raw.variants?.some((v: any) => v.id === link.dataset.publicVariant))
                    return;
                event.preventDefault();
                const y = window.scrollY;
                if (update(link.dataset.publicVariant!)) {
                    const url = new URL(link.href);
                    const current = new URL(location.href);
                    for (const key of ['dates_after', 'dates_before'])
                        if (current.searchParams.has(key))
                            url.searchParams.set(key, current.searchParams.get(key)!);
                    url.hash = '';
                    history.pushState(null, '', url);
                    window.scrollTo({ top: y, behavior: 'instant' });
                }
            });
        window.addEventListener('popstate', () => { const id = new URL(location.href).searchParams.get('variant') || variants[0].id; if (id !== doc.activeVariantId)
            update(id); });
        renderProfile();
        renderLegend();
    }
}
