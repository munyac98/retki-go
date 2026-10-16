import { coordinate, type Coordinate } from "@the-mapper/engine";
import { XMLParser } from "fast-xml-parser";
import {
  parsePortableRouteData,
  type PortableRouteData,
} from "./portable-route-data.js";

export type GpxPoint = Readonly<{
  coordinate: Coordinate;
  elevation?: number;
}>;

export type GpxTrack = Readonly<{
  name?: string;
  points: readonly GpxPoint[];
  routeData?: PortableRouteData;
}>;

export class GpxParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GpxParseError";
  }
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  parseAttributeValue: true,
  removeNSPrefix: true,
  trimValues: true,
  isArray: (tagName) => ["trk", "trkseg", "trkpt", "rte", "rtept"].includes(tagName),
});

export function parseGpx(xml: string): GpxTrack {
  let parsed: unknown;
  try {
    parsed = parser.parse(xml);
  } catch (error) {
    throw new GpxParseError(error instanceof Error ? error.message : "GPX could not be parsed.");
  }

  const gpx = record(record(parsed).gpx);
  const track = records(gpx.trk)[0];
  const route = records(gpx.rte)[0];
  const rawPoints = track
    ? records(track.trkseg).flatMap((segment) => records(segment.trkpt))
    : route ? records(route.rtept) : [];
  const points = rawPoints.flatMap(toPoint);
  if (points.length < 2) {
    throw new GpxParseError("A GPX route requires at least two valid points.");
  }

  const name = text(track?.name ?? route?.name);
  const extensions = record(record(gpx.metadata).extensions);
  const routeData = parsePortableRouteData(extensions.route);
  return {
    ...(name ? { name } : {}),
    points,
    ...(routeData ? { routeData } : {}),
  };
}

function toPoint(value: Record<string, unknown>): GpxPoint[] {
  const latitude = number(value.lat);
  const longitude = number(value.lon);
  if (latitude === undefined || longitude === undefined) return [];
  const elevation = number(value.ele);
  return [{
    coordinate: coordinate(longitude, latitude),
    ...(elevation === undefined ? {} : { elevation }),
  }];
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? value as Record<string, unknown>
    : {};
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function number(value: unknown): number | undefined {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string" && value.trim() ? Number(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
