export type RendererImageSource =
  | HTMLImageElement
  | ImageBitmap
  | ImageData
  | Readonly<{
    width: number;
    height: number;
    data: Uint8Array | Uint8ClampedArray;
  }>;

export type RendererImageAsset = Readonly<{
  id: string;
  image: RendererImageSource;
  pixelRatio?: number;
  sdf?: boolean;
}>;

export type RendererImageRegistryChange =
  | Readonly<{ type: "set"; asset: RendererImageAsset }>
  | Readonly<{ type: "remove"; id: string }>;

export class RendererImageRegistry {
  readonly #assets = new Map<string, RendererImageAsset>();
  readonly #listeners = new Set<(change: RendererImageRegistryChange) => void>();

  constructor(assets: readonly RendererImageAsset[] = []) {
    for (const asset of assets) this.#assets.set(asset.id, asset);
  }

  get(id: string) {
    return this.#assets.get(id);
  }

  values() {
    return [...this.#assets.values()];
  }

  set(asset: RendererImageAsset) {
    if (!asset.id.trim()) throw new Error("A renderer image needs an id.");
    this.#assets.set(asset.id, asset);
    this.#emit({ type: "set", asset });
  }

  remove(id: string) {
    if (!this.#assets.delete(id)) return false;
    this.#emit({ type: "remove", id });
    return true;
  }

  subscribe(listener: (change: RendererImageRegistryChange) => void) {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #emit(change: MarkerAssetRegistryChange) {
    for (const listener of this.#listeners) listener(change);
  }
}

export type MarkerAsset = RendererImageAsset;
export type MarkerAssetRegistryChange = RendererImageRegistryChange;

/** @deprecated Use RendererImageRegistry. */
export class MarkerAssetRegistry extends RendererImageRegistry {}
