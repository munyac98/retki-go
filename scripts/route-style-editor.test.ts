import assert from 'node:assert/strict';
import {HookHarness, nodes, text} from './mapper-hooks-harness';
import {RouteStyleEditor} from '../web/mapper/upstream/editor/RouteStyleEditor';
import {createRouteDocument, DEFAULT_ROUTE_COLOR, RouteEditor} from '../web/mapper/upstream/packages/engine/src/index';
import {documentFromSavedRoute} from '../web/mapper/route-document';
import {routeBackground} from '../web/mapper/route-legend';
import {routeColors} from '../web/mapper/upstream/packages/map-gl/src/route-colors';

// Drawing, imports, the colour picker and legends must agree. An explicit
// colour on an older saved route remains the rider's choice.
assert.equal(DEFAULT_ROUTE_COLOR, '#416c86');
assert.equal(createRouteDocument({id:'new-blue'}).style.color, DEFAULT_ROUTE_COLOR);
assert.equal(documentFromSavedRoute(null).style.color, DEFAULT_ROUTE_COLOR);
assert.equal(documentFromSavedRoute({Annotations:{appearance:{color:'#285b4d'}}}).style.color, '#285b4d');
assert.equal(routeBackground({...createRouteDocument({id:'unstyled'}),style:{}}), DEFAULT_ROUTE_COLOR);
assert.deepEqual(routeColors({gradientColor:'#e4572e'}), [DEFAULT_ROUTE_COLOR,'#e4572e']);
{
 const route={...createRouteDocument({id:'picker-blue'}),style:{}};
 const editor=new RouteEditor(route);
 const harness=new HookHarness(()=>RouteStyleEditor({route,editor}));
 const samples=nodes(harness.flush()).filter(node=>node.props?.colors);
 assert.deepEqual(samples[0].props.colors,[DEFAULT_ROUTE_COLOR]);
 harness.dispose();
}

for (const colorBy of ['elevation', 'grade'] as const) {
 const editor = new RouteEditor({...createRouteDocument({id: `legacy-${colorBy}`}), style: {
  color: '#123456', colorBy, width: 5, gradientColors: ['#112233', '#aabbcc'], gradientMode: 'bands',
 }});
 const before = structuredClone(editor.document.style);
 const harness = new HookHarness(() => RouteStyleEditor({editor, route: editor.document}));
 const choices = () => nodes(harness.render()).find(node => node.props?.['aria-label'] === 'Route colour');
 const choose = (label: string) => {
  const button = nodes(choices()).find(node => node.type === 'button' && text(node).trim() === label);
  assert.ok(button); button.props.onClick(); harness.render();
 };
 try {
  assert.deepEqual(nodes(choices()).filter(node => node.type === 'button').map(node => text(node).trim()), ['Solid', 'Colours']);
  assert.deepEqual(editor.document.style, before, 'Opening a saved route must not rewrite its style');
  assert.match(text(harness.value), /retired elevation style/);
  choose('Colours');
  assert.equal(nodes(harness.value).some(node => node.props?.title === 'Racing'), false, 'Retired Racing preset is not offered');
  assert.equal(editor.document.style.colorBy, undefined);
  assert.deepEqual(editor.document.style.gradientColors, before.gradientColors);
  assert.equal(editor.document.style.gradientMode, 'bands');
  assert.doesNotMatch(text(harness.value), /retired elevation style/);
  editor.undo(); assert.deepEqual(editor.document.style, before, 'Switching the retired style is undoable');
  choose('Solid');
  assert.equal(editor.document.style.color, '#123456');
  assert.equal(editor.document.style.colorBy, undefined);
  assert.equal(editor.document.style.gradientColors, undefined);
  editor.undo(); assert.deepEqual(editor.document.style, before);
 } finally {harness.dispose();}
}
console.log('PASS: retired elevation styles load unchanged, offer two choices, preserve palettes on conversion and restore on undo.');
