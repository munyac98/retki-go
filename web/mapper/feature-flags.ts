/** Public rollout manifest supplied by the server on builder and shared pages.
 * Missing flags stay off; browser storage and query parameters cannot enable them.
 */
export type FeatureFlags = Readonly<{crits: boolean; sections: boolean; surfaces: boolean; memeMusic: boolean; memeMode: boolean}>;
export function readFeatureFlags(document: Pick<Document, 'getElementById'>): FeatureFlags {
 const payload = document.getElementById('route-feature-flags')?.textContent;
 const flags = payload ? JSON.parse(payload) : null;
 return Object.freeze({crits: flags?.crits === true, sections: flags?.sections === true, surfaces: flags?.surfaces === true, memeMusic: flags?.memeMusic === true, memeMode: flags?.memeMode === true});
}
