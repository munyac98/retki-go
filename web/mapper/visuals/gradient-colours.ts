export const GRADIENT_BANDS = [
 {color:'#2563eb',label:'Downhill',detail:'Downhill: steeper than 3% downward'},
 {color:'#64748b',label:'Gentle',detail:'Gentle: less than 3% uphill or downhill'},
 {color:'#c27803',label:'Uphill 3–6%',detail:'Uphill: 3% to below 6%'},
 {color:'#be185d',label:'Steep 6%+',detail:'Steep uphill: 6% or more'},
] as const;

export function gradientBand(grade:number):number {
 if(grade < -3)return 0;
 if(grade < 3)return 1;
 if(grade < 6)return 2;
 return 3;
}
