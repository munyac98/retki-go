export type SurfaceSegment={kind:string;lengthMeters:number;geometry:[number,number][]};
export type SurfaceReport={
 provider:string;geometryHash:string;checkedAt:string;totalMeters:number;
 totals:Record<string,number>;segments:SurfaceSegment[];
};
export type StoredSurfaceReport={geometry:string;report:SurfaceReport};
export type SurfaceCategory={key:'paved'|'unpaved'|'unknown';label:string;color:string};
