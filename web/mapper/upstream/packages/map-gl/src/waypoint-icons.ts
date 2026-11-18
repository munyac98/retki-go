/** Small raster flags avoid relying on the map font's Unicode symbol coverage. */
export function waypointIconId(kind: 'start' | 'finish' | 'loop') {
  return `the-mapper-waypoint-${kind}`;
}

export function waypointIcons() {
  return (['start', 'finish', 'loop'] as const).map(kind => {
    const size = 64;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const visible = kind === 'loop'
          ? flagPixel(x, y, 10, 18, 14, 18, false) || flagPixel(x, y, 36, 18, 14, 18, true)
          : flagPixel(x, y, 18, 16, 24, 18, kind === 'finish');
        const offset = (y * size + x) * 4;
        data[offset] = data[offset + 1] = data[offset + 2] = 255;
        data[offset + 3] = visible ? 255 : 0;
      }
    }
    return {id: waypointIconId(kind), image: {width: size, height: size, data}};
  });
}

function flagPixel(x: number, y: number, left: number, top: number, width: number, height: number, checkered: boolean) {
  const pole = x >= left && x < left + 4 && y >= top && y < 48;
  const cloth = x >= left + 4 && x < left + 4 + width && y >= top && y < top + height;
  const square = Math.floor((x - left - 4) / 6) + Math.floor((y - top) / 6);
  return pole || (cloth && (!checkered || square % 2 === 0));
}
