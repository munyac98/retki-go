import {
  MapGlRenderer,
  type MapGlDirectionIcon,
  type MapGlRendererOptions,
} from "@the-mapper/map-gl";
import {
  LngLatBounds,
  Map,
  NavigationControl,
  type MapOptions,
} from "mapbox-gl";

export const MAPBOX_STYLES = {
  standard: "mapbox://styles/mapbox/standard",
  standardSatellite: "mapbox://styles/mapbox/standard-satellite",
  streets: "mapbox://styles/mapbox/streets-v12",
  outdoors: "mapbox://styles/mapbox/outdoors-v12",
  light: "mapbox://styles/mapbox/light-v11",
  dark: "mapbox://styles/mapbox/dark-v11",
  satellite: "mapbox://styles/mapbox/satellite-v9",
  satelliteStreets: "mapbox://styles/mapbox/satellite-streets-v12",
  navigationDay: "mapbox://styles/mapbox/navigation-day-v1",
  navigationNight: "mapbox://styles/mapbox/navigation-night-v1",
} as const;

export type MapboxRendererOptions = Omit<MapGlRendererOptions, "style"> & Readonly<{
  accessToken: string;
  style?: string;
}>;

export type MapboxDirectionIcon = MapGlDirectionIcon;

export class MapboxRenderer extends MapGlRenderer {
  constructor({ accessToken, ...options }: MapboxRendererOptions) {
    if (!accessToken.trim()) throw new Error("Mapbox requires an access token.");
    super({
      id: "mapbox",
      defaultStyle: MAPBOX_STYLES.standard,
      createMap: (mapOptions) => new Map({
        ...(mapOptions as unknown as MapOptions),
        accessToken,
      }) as never,
      createNavigationControl: () => new NavigationControl() as never,
      createBounds: (coordinate) => new LngLatBounds(coordinate, coordinate) as never,
    }, options);
  }
}
