import { useState, useEffect, useRef, type FormEvent } from "react";
import { errorMessage } from "../error-message";
import type {
  Coordinate,
  GeocodingProvider,
  GeocodingResult,
} from "@the-mapper/engine";

type LocationSearchProps = Readonly<{
  provider?: GeocodingProvider;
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

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const request = useRef<AbortController | undefined>(undefined);
  const sequence = useRef(0);
  const [composing, setComposing] = useState(false);
  const [active, setActive] = useState(-1);
  const [dismissed, setDismissed] = useState(false);

  async function runSearch() {
    if (!provider) return;
    clearTimeout(timer.current);
    request.current?.abort();
    const id = ++sequence.current;
    const controller = new AbortController();
    request.current = controller;
    if (query.trim().length < 3) { setSearching(false); return; }
    setSearching(true);
    setError(undefined);
    try {
      // The host supplies a provider only when saved-result storage is configured.
      const found = await provider.search({ query: query.trim(), limit: 5 }, { signal: controller.signal });
      if (id === sequence.current && !controller.signal.aborted) {
        setResults(found); setActive(-1);
      }
    } catch (cause) {
      if (id === sequence.current && !controller.signal.aborted)
        setError(errorMessage(cause, "Location search failed."));
    } finally {
      if (id === sequence.current) setSearching(false);
    }
  }

  useEffect(() => {
    request.current?.abort();
    ++sequence.current;
    setResults([]); setActive(-1); setSearching(false); setError(undefined);
    if (!composing && !dismissed && query.trim().length >= 3)
      timer.current = setTimeout(() => void runSearch(), 300);
    return () => { clearTimeout(timer.current); request.current?.abort(); ++sequence.current; };
  }, [query, provider, composing, dismissed]);

  function choose(result: GeocodingResult) {
    clearTimeout(timer.current); request.current?.abort(); ++sequence.current;
    setDismissed(true); setResults([]); setSearching(false); onResult(result);
  }

  function search(event: FormEvent) {
    event.preventDefault();
    if (active >= 0 && results[active]) choose(results[active]);
    else if (!composing) void runSearch();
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
      <h3 id="location-heading">{provider ? "Find a place" : "Add a place"}</h3>
      {provider && <form className="inline-form" onSubmit={(event) => void search(event)}>
        <input
          aria-label="Address or place"
          placeholder="Address or place"
          value={query}
          role="combobox"
          aria-autocomplete="list"
          aria-controls="place-results"
          aria-expanded={results.length > 0}
          aria-activedescendant={active >= 0 ? `place-result-${active}` : undefined}
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onChange={(event) => { setDismissed(false); setQuery(event.target.value); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { setDismissed(true); setResults([]); }
            if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length) {
              event.preventDefault();
              setActive(index => index < 0 ? (event.key === "ArrowDown" ? 0 : results.length - 1) : (index + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
            }
          }}
        />
        <button type="submit" disabled={searching || query.trim().length < 3}>
          {searching ? "Searching…" : "Search"}
        </button>
      </form>}
      <button type="button" onClick={locate}>Use current location</button>
      {error && <p role="alert">{error}</p>}
      {results.length > 0 && (
        <ol id="place-results" role="listbox" aria-label="Places" aria-busy={searching}>
          {results.map((result, index) => (
            <li role="presentation" key={`${result.id}:${result.coordinate.longitude}:${result.coordinate.latitude}:${index}`}>
              <button type="button" role="option" id={`place-result-${index}`} aria-selected={active === index} onClick={() => choose(result)}>{result.label}</button>
            </li>
          ))}
        </ol>
      )}
      {provider && <small>Search © Mapbox</small>}
    </section>
  );
}
