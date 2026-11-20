import assert from 'node:assert/strict';
import {GradientPreview} from '../web/mapper/GradientPreview';
import {analyzeElevation} from '../web/mapper/visuals/elevation-analysis';
import {nodes} from './mapper-hooks-harness';

const points=Array.from({length:181},(_,index)=>({
 lng:index*10/111195,lat:0,
 elevation:100+Math.min(index,60)*.4+Math.max(0,Math.min(index-60,60))*.8-Math.max(0,index-120)*.5,
}));
const analysis=analyzeElevation(points)!;
const colours=(start:number,end:number)=>nodes(GradientPreview({analysis,start,end})).filter(node=>node.props?.stroke).map(node=>node.props.stroke);
assert.ok(colours(150,450).every(colour=>colour==='#c27803'),'A steady 4% rise uses the same uphill band as the main profile');
assert.ok(colours(750,1050).every(colour=>colour==='#be185d'),'An 8% rise uses the steep band');
assert.ok(colours(1350,1650).every(colour=>colour==='#2563eb'),'A 5% descent uses the downhill band');
for(const end of [600,1200,1800]){
 const paths=nodes(GradientPreview({analysis,start:end-300,end})).filter(node=>node.type==='path');
 assert.ok(paths.length>1);
 assert.ok(paths.every(node=>!node.props.d.includes('NaN')));
}
console.log('PASS: climb previews follow the selected elevation range and share gradient colours with the main profile.');
