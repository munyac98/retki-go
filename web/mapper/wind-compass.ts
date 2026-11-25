import {summarizeWind, type WindForecast} from './ride-plan';

/** One map control for prevailing wind, independent of route markers. */
export function mountWindCompass(map: any, forecasts: readonly WindForecast[]): () => void {
 const summary = summarizeWind(forecasts);
 const element = document.createElement('div');
 element.className = 'mapboxgl-ctrl retki-wind-compass';
 element.setAttribute('role', 'img');
 element.setAttribute('aria-label', `${summary.label}, ${summary.speedLabel}`);
 element.title = 'Forecast across the route. The arrow points the way the wind blows.';
 element.addEventListener('click', event => event.stopPropagation());
 const dial = document.createElement('div');
 dial.className = 'retki-wind-compass__dial';
 dial.setAttribute('aria-hidden', 'true');
 const north = document.createElement('span');
 north.className = 'retki-wind-compass__north';
 north.textContent = 'N';
 const needle = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
 needle.setAttribute('viewBox', '0 0 48 48');
 needle.classList.add('retki-wind-compass__needle');
 needle.innerHTML = '<path class="retki-wind-compass__tail" d="m24 39-5-15h10Z"/><path d="m24 12 6 15-6-3-6 3Z"/><circle cx="24" cy="24" r="2"/>';
 needle.style.display = summary.fromDegrees === null ? 'none' : '';
 dial.append(north, needle);
 const text = document.createElement('div');
 text.className = 'retki-wind-compass__text';
 const label = document.createElement('span');
 label.textContent = summary.label;
 const speed = document.createElement('strong');
 speed.textContent = summary.speedLabel;
 text.append(label, speed);
 element.append(dial, text);
 const orient = () => {
  const bearing = map.getBearing();
  north.style.transform = `translate(-50%, -50%) rotate(${-bearing}deg) translateY(-17px) rotate(${bearing}deg)`;
  needle.style.transform = `rotate(${(summary.fromDegrees ?? 0) + 180 - bearing}deg)`;
 };
 const control = {
  onAdd() {orient(); map.on('rotate', orient); return element;},
  onRemove() {map.off('rotate', orient); element.remove();},
 };
 map.addControl(control, 'top-right');
 return () => map.removeControl(control);
}
