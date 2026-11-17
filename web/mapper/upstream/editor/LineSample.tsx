import {useId} from 'react';

type Props = {
  colors: readonly string[];
  mode?: 'blend' | 'bands' | 'ribbon';
  width?: number;
};

/** The same stroke treatment as the route, in a small selectable sample. */
export function LineSample({colors, mode = 'blend', width = 5}: Props) {
  const id = useId();
  const path = 'M6 26C25 26 21 10 42 10S56 26 76 26 88 10 110 10';
  const stops = colors.flatMap((color, index) => {
    if (mode === 'bands') {
      return [
        <stop key={`${index}-a`} offset={`${index / colors.length * 100}%`} stopColor={color}/>,
        <stop key={`${index}-b`} offset={`${(index + 1) / colors.length * 100}%`} stopColor={color}/>,
      ];
    }
    const offset = colors.length === 1 ? 0 : index / (colors.length - 1) * 100;
    return [<stop key={index} offset={`${offset}%`} stopColor={color}/>];
  });

  return <svg viewBox="0 0 116 36" aria-hidden="true" focusable="false">
    <defs><linearGradient id={id}>{stops}</linearGradient></defs>
    {mode === 'ribbon'
      ? colors.map((color, index) => <path key={index} d={path}
          transform={`translate(0,${(index - (colors.length - 1) / 2) * 1.8})`}
          fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round"/>)
      : <path d={path} fill="none" stroke={`url(#${id})`} strokeWidth={width} strokeLinecap="round"/>}
  </svg>;
}
