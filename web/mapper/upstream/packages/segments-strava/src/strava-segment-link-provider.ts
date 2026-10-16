import type {
  ExternalSegmentProvider,
  RouteExternalReference,
} from "@the-mapper/engine";

export const STRAVA_SEGMENT_PROVIDER_ID = "strava";

export class StravaSegmentLinkProvider implements ExternalSegmentProvider {
  readonly id = STRAVA_SEGMENT_PROVIDER_ID;

  async resolve(value: string) {
    const reference = parseStravaSegmentReference(value);
    return {
      reference,
      name: `Strava segment ${reference.externalId}`,
    };
  }
}

export function parseStravaSegmentReference(value: string): RouteExternalReference {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    throw new TypeError("Enter a complete Strava segment URL.");
  }
  const isStrava = url.protocol === "https:"
    && (url.hostname === "strava.com" || url.hostname.endsWith(".strava.com"));
  const match = /^\/segments\/(\d+)\/?$/.exec(url.pathname);
  if (!isStrava || !match?.[1]) {
    throw new TypeError("Enter a URL like https://www.strava.com/segments/123456.");
  }
  const externalId = match[1];
  return {
    providerId: STRAVA_SEGMENT_PROVIDER_ID,
    externalId,
    url: `https://www.strava.com/segments/${externalId}`,
    label: "View on Strava",
  };
}
