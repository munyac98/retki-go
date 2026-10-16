export type RoutePluginManifest = Readonly<{
  id: string;
  version: string;
  apiVersion: 1;
  requires?: readonly string[];
}>;

export type RoutePlugin<Api> = Readonly<{
  manifest: RoutePluginManifest;
  setup(api: Api): void | (() => void);
}>;

export class RoutePluginHost<Api> {
  readonly #api: Api;
  readonly #capabilities: ReadonlySet<string>;
  readonly #plugins = new Map<string, Readonly<{
    manifest: RoutePluginManifest;
    dispose?: () => void;
  }>>();

  constructor(api: Api, capabilities: Iterable<string> = []) {
    this.#api = api;
    this.#capabilities = new Set(capabilities);
  }

  get manifests(): readonly RoutePluginManifest[] {
    return [...this.#plugins.values()].map(({ manifest }) => manifest);
  }

  install(plugin: RoutePlugin<Api>): () => void {
    const { manifest } = plugin;
    const id = manifest.id.trim();
    if (!id) throw new Error("A plugin needs an id.");
    if (this.#plugins.has(id)) throw new Error(`Plugin ${id} is already installed.`);
    const missing = (manifest.requires ?? []).filter((capability) => (
      !this.#capabilities.has(capability)
    ));
    if (missing.length > 0) {
      throw new Error(`Plugin ${id} requires unsupported capabilities: ${missing.join(", ")}.`);
    }
    const dispose = plugin.setup(this.#api) || undefined;
    this.#plugins.set(id, { manifest: { ...manifest, id }, dispose });
    return () => this.uninstall(id);
  }

  uninstall(pluginId: string): boolean {
    const installed = this.#plugins.get(pluginId);
    if (!installed) return false;
    installed.dispose?.();
    this.#plugins.delete(pluginId);
    return true;
  }

  destroy(): void {
    for (const pluginId of [...this.#plugins.keys()].reverse()) this.uninstall(pluginId);
  }
}
