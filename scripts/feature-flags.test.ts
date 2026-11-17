import assert from 'node:assert/strict';
import {readFeatureFlags} from '../web/mapper/feature-flags';
import {routeContextActions} from '../web/mapper/upstream/editor/route-context-actions';
import {createRouteDocument} from '../web/mapper/upstream/packages/engine/src/index';

const manifest = (value: unknown) => ({getElementById: () => ({textContent: JSON.stringify(value)})}) as any;
assert.deepEqual(readFeatureFlags({getElementById: () => null}), {crits:false, sections:false, surfaces:false, memeMusic:false,memeMode:false});
for (const crits of [false,true]) for (const sections of [false,true]) for (const surfaces of [false,true]) for (const memeMusic of [false,true]) for (const memeMode of [false,true]) {
 assert.deepEqual(readFeatureFlags(manifest({crits, sections, surfaces, memeMusic, memeMode})), {crits, sections, surfaces, memeMusic, memeMode});
}
assert.deepEqual(readFeatureFlags(manifest({crits:'true',sections:1,surfaces:'true',memeMusic:'true',memeMode:'true',unknown:true})), {crits:false,sections:false,surfaces:false,memeMusic:false,memeMode:false});
assert.deepEqual(readFeatureFlags(manifest({crits:true})), {crits:true,sections:false,surfaces:false,memeMusic:false,memeMode:false});
assert.ok(Object.isFrozen(readFeatureFlags(manifest({}))));
assert.throws(() => readFeatureFlags({getElementById: () => ({textContent:'broken JSON'})} as any), SyntaxError);

// Hidden section tools cannot be reached through the map's context menu either.
const context = {
 route:createRouteDocument({id:'flags'}), branch:{}, routeAction:{target:{kind:'section',sectionId:'section'},coordinate:{longitude:0,latitude:0}},
} as any;
assert.deepEqual(routeContextActions({...context,sectionsEnabled:false}), []);
assert.deepEqual(routeContextActions({...context,sectionsEnabled:true}).map(action => action.id), ['section.edit','section.remove']);

console.log('PASS: independent server feature flags default off, reject non-boolean enablement and gate section context actions.');
