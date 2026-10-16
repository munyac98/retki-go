import { useState, type FormEvent } from "react";
import { errorMessage } from "../error-message";
import type {
  Coordinate,
  GeocodingProvider,
  GeocodingResult,
} from "@the-mapper/engine";

type LocationSearchProps = Readonly<{
  provider: GeocodingProvider;
  onResult(result: GeocodingResult): void;
  onCurrentLocation(coordinate: Coordinate): void;
}>;

export function LocationSearch({
  provider,
  onResult,
  onCurrentLocation,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<readonly GeocodingResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string>();

  async function search(event: FormEvent) {
    event.preventDefault();
    if (!query.trim() || searching) return;
    setSearching(true);
    setError(undefined);
    try {
      setResults(await provider.search({ query, limit: 5 }));
    } catch (cause) {
      setError(errorMessage(cause, "Location search failed."));
    } finally {
      setSearching(false);
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setError("Location is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setError(undefined);
        onCurrentLocation({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => setError("Could not get your location. Check browser permissions."),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <section className="control-card location-search" aria-labelledby="location-heading">
      <h3 id="location-heading">Find a place</h3>
      <form className="inline-form" onSubmit={(event) => void search(event)}>
        <input
          aria-label="Address or place"
          placeholder="Address or place"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="submit" disabled={searching || !query.trim()}>
          {searching ? "Searching…" : "Search"}
        </button>
      </form>
      <button type="button" onClick={locate}>Use current location</button>
      {error && <p role="alert">{error}</p>}
      {results.length > 0 && (
        <ol>
          {results.map((result, index) => (
            <li key={`${result.id}:${result.coordinate.longitude}:${result.coordinate.latitude}:${index}`}>
              <button type="button" onClick={() => onResult(result)}>{result.label}</button>
            </li>
          ))}
        </ol>
      )}
      <small>Search © Mapbox</small>
    </section>
  );
}
