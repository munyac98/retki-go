import type { RouteExternalReference } from "@the-mapper/engine";
import {
  STRAVA_SEGMENT_PROVIDER_ID,
  StravaSegmentLinkProvider,
} from "@the-mapper/segments-strava";
import { useState, type FormEvent } from "react";
import { errorMessage } from "../error-message";

const provider = new StravaSegmentLinkProvider();

export function StravaSegmentLinkEditor({
  references,
  onChange,
}: Readonly<{
  references: readonly RouteExternalReference[];
  onChange(references: readonly RouteExternalReference[]): void;
}>) {
  const linked = references.find(({ providerId }) => providerId === STRAVA_SEGMENT_PROVIDER_ID);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  async function link(event: FormEvent) {
    event.preventDefault();
    try {
      const segment = await provider.resolve(value);
      onChange([
        ...references.filter(({ providerId }) => providerId !== STRAVA_SEGMENT_PROVIDER_ID),
        segment.reference,
      ]);
      setValue("");
      setError(undefined);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  return (
    <div className="nested-controls">
      <strong>Strava segment</strong>
      {linked ? (
        <div>
          <a href={linked.url} target="_blank" rel="noreferrer">View on Strava</a>
          {" "}
          <button
            type="button"
            onClick={() => onChange(references.filter((reference) => reference !== linked))}
          >
            Unlink
          </button>
        </div>
      ) : (
        <form onSubmit={(event) => void link(event)}>
          <label>
            Segment URL
            <input
              type="url"
              value={value}
              placeholder="https://www.strava.com/segments/123456"
              onChange={(event) => setValue(event.target.value)}
            />
          </label>
          <button type="submit" disabled={!value.trim()}>Link segment</button>
        </form>
      )}
      <small>This stores a link only. No Strava data is fetched.</small>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
