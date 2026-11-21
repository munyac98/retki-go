// Minimal hook lifecycle harness for testing request effects without a browser or new dependency.
let active: HookHarness<unknown>;
export class HookHarness<T> {
  slots: any[] = [];
  cursor = 0;
  dirty = true;
  effects: (() => void)[] = [];
  value!: T;
  constructor(readonly component: () => T) {}
  flush(): T {
    for (let pass = 0; this.dirty; pass++) {
      if (pass > 30) throw new Error('Hook effects did not settle');
      this.dirty = false; this.cursor = 0; active = this;
      this.value = this.component();
      const effects = this.effects.splice(0);
      effects.forEach(effect => effect());
    }
    return this.value;
  }
  render(): T { this.dirty = true; return this.flush(); }
  dispose() { this.slots.forEach(slot => slot?.cleanup?.()); }
}
export function useState(initial: any) {
  const owner = active, index = owner.cursor++;
  if (!(index in owner.slots)) owner.slots[index] = {value: typeof initial === 'function' ? initial() : initial};
  const slot = owner.slots[index];
  return [slot.value, (update: any) => {
    const next = typeof update === 'function' ? update(slot.value) : update;
    if (!Object.is(next, slot.value)) {slot.value = next; owner.dirty = true;}
  }];
}
export function useRef(initial: any) {
  const owner = active, index = owner.cursor++;
  return owner.slots[index] ??= {current: initial};
}
const same = (a: any[], b: any[]) => a && b && a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
export function useEffect(effect: () => any, deps: any[]) {
  const owner = active, index = owner.cursor++, previous = owner.slots[index];
  if (previous && same(previous.deps, deps)) return;
  const slot = owner.slots[index] = {deps, cleanup: previous?.cleanup};
  owner.effects.push(() => {slot.cleanup?.(); slot.cleanup = effect();});
}
export function useMemo(factory: () => any, deps: any[]) {
  const owner = active, index = owner.cursor++, previous = owner.slots[index];
  if (!previous || !same(previous.deps, deps)) owner.slots[index] = {deps, value: factory()};
  return owner.slots[index].value;
}
// Both effect types run at the harness's synchronous commit boundary.
export const useLayoutEffect = useEffect;
let nextID = 0;
export function useId() { return useMemo(() => `test-${++nextID}`, []); }
export function useCallback(callback: any, deps: any[]) { return useMemo(() => callback, deps); }
export function useSyncExternalStore(subscribe: any, read: any) {
  const [, update] = useState(0);
  useEffect(() => subscribe(() => update((value: number) => value + 1)), [subscribe]);
  return read();
}
export function jsx(type: any, props: any) { return {type, props}; }
export const jsxs = jsx;
export const Fragment = Symbol('Fragment');
export function nodes(node: any): any[] {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}
export function text(node: any): string {
  if (node == null || typeof node === 'boolean') return '';
  if (Array.isArray(node)) return node.map(text).join(' ');
  if (typeof node === 'object') return text(node.props?.children);
  return String(node);
}
