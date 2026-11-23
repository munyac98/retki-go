import {faFlag, faFlagCheckered} from '@fortawesome/free-solid-svg-icons';

export function waypointIconId(kind: 'start' | 'finish' | 'loop') {
  return `the-mapper-waypoint-${kind}`;
}

let drawnIcons: ReturnType<typeof drawWaypointIcons> | undefined;

/** Mapbox needs bitmap data; rasterize the original Font Awesome vector paths once per page. */
export function waypointIcons() {
  return drawnIcons ??= drawWaypointIcons();
}

function drawWaypointIcons() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  // A CPU-backed canvas: reading pixels back from a GPU canvas stalls the GPU
  // (notably on Windows, where Chrome accelerates 2D canvases through Direct3D).
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('The map endpoint icons could not be drawn.');
  return (['start', 'finish', 'loop'] as const).map(kind => {
    const [width, height, , , paths] = (kind === 'start' ? faFlag : faFlagCheckered).icon;
    const scale = 32 / Math.max(width, height);
    context.clearRect(0, 0, 64, 64);
    context.save();
    context.translate((64 - width * scale) / 2, (64 - height * scale) / 2);
    context.scale(scale, scale);
    context.fillStyle = '#ffffff';
    for (const path of typeof paths === 'string' ? [paths] : paths) context.fill(new Path2D(path));
    context.restore();
    return {id: waypointIconId(kind), image: context.getImageData(0, 0, 64, 64)};
  });
}
