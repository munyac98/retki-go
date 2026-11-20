import type {ElevationAnalysis} from './elevation-range';
import {GRADIENT_BANDS, gradientBand} from './visuals/gradient-colours';

export function GradientPreview({analysis,start,end}:{analysis:ElevationAnalysis;start:number;end:number}) {
  const points=Array.from({length:49},(_,index)=>analysis.at(start+(end-start)*index/48));
  const minimum=Math.min(...points.map(point=>point.elevation));
  const span=Math.max(10,Math.max(...points.map(point=>point.elevation))-minimum);
  const y=(elevation:number)=>52-(elevation-minimum)/span*44;
  const line=points.map((point,index)=>`${index?'L':'M'}${index/48*280},${y(point.elevation)}`).join(' ');
  return <svg className="retki-climb-profile" viewBox="0 0 280 60" preserveAspectRatio="none" aria-hidden="true">
    <path d={`${line} L280,60 L0,60 Z`} fill="currentColor" opacity=".06"/>
    {points.slice(1).map((point,index)=>{
      const previous=points[index];
      const grade=analysis.gradeAt((previous.distance+point.distance)/2)??0;
      return <path key={index} d={`M${index/48*280},${y(previous.elevation)} L${(index+1)/48*280},${y(point.elevation)}`} stroke={GRADIENT_BANDS[gradientBand(grade)].color} strokeWidth="2.5" fill="none" vectorEffect="non-scaling-stroke"/>;
    })}
  </svg>;
}

