export type LngLat={lng:number;lat:number};
export type RawElevationPoint=LngLat&{elevation?:number|null}|readonly[number,number,(number|null)?];
export type ElevationPoint=LngLat&{elevation:number};
export type NormalizedPoint=LngLat&{elevation:number|null};
export type ElevationSample={distance:number;elevation:number;ascent:number;descent:number};
export type ElevationReading=ElevationSample&{index:number;point:LngLat};
export type ElevationRange={startM:number;endM:number;distanceM:number;ascentM:number;descentM:number;netM:number;grade:number};
export type SlopeKind='climbs'|'descents'|'steepDrops';
export type ElevationSlope=ElevationRange&{gainM:number;lossM:number;maxGrade:number;maxGradeWindowM:number};
export type ElevationAnalysis={
 total:number;ascent:number;descent:number;
 points:ElevationPoint[];samples:ElevationSample[];climbs:ElevationSlope[];descents:ElevationSlope[];steepDrops:ElevationSlope[];sampleStepM:number;
 at(distance:number):ElevationReading;
 range(start:number,end:number):ElevationRange|null;
 gradeAt(distance:number):number|null;
};
export type ProfilePoint=ElevationPoint;
export type ProfileControls={
 setSelection(start:number,end:number):void;
 clearSelection():void;
 zoomTo(start:number,end:number,settings?:{gradient:boolean}):void;
 getViewport():[number,number];
 focusDistance(distance:number):boolean;
 clearHover():void;
 destroy():void;
};
export type ProfileOptions={
 laps?:number;circuitRepeats?:boolean;sectionCount?:number;
 circuits?:readonly {id:string;name:string;laps:number;startOffset:number;endOffset:number;color:string}[];
 climbsOpen?:boolean;descentsOpen?:boolean;steepDropsOpen?:boolean;sectionsOpen?:boolean;mapClimbsVisible?:boolean;mapDescentsVisible?:boolean;
 onSelectRange?(start:number,end:number):void;
 onZoomRange?(range:readonly [number,number]|null,fit:boolean):void;
 onToggleSelection?():void;onManageSections?():void;
 onToggleSteepDrops?():void;onToggleClimbs?():void;onToggleDescents?():void;onToggleMapClimbs?():void;onToggleMapDescents?():void;
};
export interface TerrainMap{
 getSource(id:string):unknown;
 addSource(id:string,source:{type:'raster-dem';url:string;tileSize:number;maxzoom:number}):unknown;
 getTerrain():{source:string;exaggeration?:unknown}|null|undefined;
 setTerrain(terrain:{source:string;exaggeration:number}|null):unknown;
 queryTerrainElevation(point:[number,number],options:{exaggerated:false}):number|null|undefined;
}
export type TerrainElevation={points:ElevationPoint[];elevationGain:number};
