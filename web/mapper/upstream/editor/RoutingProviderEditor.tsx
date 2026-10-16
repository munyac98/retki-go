import type { RoutingProvider } from "@the-mapper/engine";
import { BRouterRoutingProvider } from "@the-mapper/router-brouter";
import { GraphHopperRoutingProvider } from "@the-mapper/router-graphhopper";
import { MapboxRoutingProvider } from "@the-mapper/router-mapbox";
import {
  FOSSGIS_OSRM_BIKE_ENDPOINT,
  OsrmRoutingProvider,
} from "@the-mapper/router-osrm";
import { ValhallaRoutingProvider } from "@the-mapper/router-valhalla";
import { StraightLineRoutingProvider } from "@the-mapper/router-straight-line";
import { useState, type FormEvent } from "react";
import { errorMessage } from "../error-message";
import { createPlaygroundValhallaRouter } from "../valhalla";

type ProviderChoice = "brouter" | "graphhopper" | "mapbox" | "osrm" | "straight-line" | "valhalla";

export type RoutingPreferences = Readonly<{
  profileId?: string;
  alternatives?: number;
  options?: Readonly<Record<string, unknown>>;
}>;

type RoutingProviderEditorProps = Readonly<{
  activeProviderId: string;
  onChange(provider: RoutingProvider, preferences: RoutingPreferences): void;
}>;

export function RoutingProviderEditor({ activeProviderId, onChange }: RoutingProviderEditorProps) {
  const [choice, setChoice] = useState<ProviderChoice>("valhalla");
  const [endpoint, setEndpoint] = useState("");
  const [credential, setCredential] = useState("");
  const [profileId, setProfileId] = useState("");
  const [alternatives, setAlternatives] = useState("2");
  const [options, setOptions] = useState("");
  const [error, setError] = useState<string>();

  function apply(event: FormEvent) {
    event.preventDefault();
    try {
      const parsedOptions = parseOptions(options);
      onChange(createProvider(choice, endpoint.trim(), credential.trim()), {
        ...(profileId.trim() ? { profileId: profileId.trim() } : {}),
        alternatives: Math.max(0, Number.parseInt(alternatives, 10) || 0),
        ...(parsedOptions ? { options: parsedOptions } : {}),
      });
      setError(undefined);
    } catch (cause) {
      setError(errorMessage(cause));
    }
  }

  const needsCredential = choice === "graphhopper" || choice === "mapbox";
  return (
    <details className="control-group">
      <summary>
        <span>Routing</span>
        <small>{activeProviderId}</small>
      </summary>
      <form className="control-body" onSubmit={apply}>
        <label>
          Provider
          <select value={choice} onChange={(event) => {
            setChoice(event.target.value as ProviderChoice);
            setEndpoint("");
            setCredential("");
          }}>
            <option value="valhalla">Valhalla bicycle (keyless)</option>
            <option value="osrm">OSRM bicycle (keyless)</option>
            <option value="brouter">BRouter bicycle (keyless)</option>
            <option value="straight-line">Straight lines (offline)</option>
            <option value="graphhopper">GraphHopper</option>
            <option value="mapbox">Mapbox</option>
          </select>
        </label>
        <label>
          Custom endpoint <small>(optional)</small>
          <input
            value={endpoint}
            placeholder="Use provider default"
            onChange={(event) => setEndpoint(event.target.value)}
          />
        </label>
        {needsCredential && (
          <label>
            {choice === "mapbox" ? "Access token" : "API key (optional when self-hosted)"}
            <input
              type="password"
              value={credential}
              onChange={(event) => setCredential(event.target.value)}
            />
          </label>
        )}
        <details>
          <summary>Routing preferences</summary>
          <div className="nested-controls">
            <label>
              Profile ID <small>(provider-specific)</small>
              <input
                value={profileId}
                placeholder="Use provider default"
                onChange={(event) => setProfileId(event.target.value)}
              />
            </label>
            <label>
              Alternate suggestions
              <input
                type="number"
                min="0"
                max="3"
                value={alternatives}
                onChange={(event) => setAlternatives(event.target.value)}
              />
            </label>
            <label>
              Provider options <small>(JSON)</small>
              <textarea
                value={options}
                rows={3}
                placeholder={'{ "avoid_ferries": true }'}
                onChange={(event) => setOptions(event.target.value)}
              />
            </label>
          </div>
        </details>
        <button type="submit">Use provider</button>
        {error && <p role="alert">{error}</p>}
      </form>
    </details>
  );
}

function parseOptions(value: string): Readonly<Record<string, unknown>> | undefined {
  if (!value.trim()) return undefined;
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError("Provider options must be a JSON object.");
  }
  return parsed as Readonly<Record<string, unknown>>;
}

function createProvider(choice: ProviderChoice, endpoint: string, credential: string) {
  switch (choice) {
    case "brouter":
      return new BRouterRoutingProvider({ ...(endpoint ? { endpoint } : {}) });
    case "graphhopper":
      return new GraphHopperRoutingProvider({
        ...(endpoint ? { endpoint } : {}),
        ...(credential ? { apiKey: credential } : {}),
      });
    case "mapbox":
      return new MapboxRoutingProvider({
        accessToken: credential,
        ...(endpoint ? { endpoint } : {}),
      });
    case "osrm":
      return new OsrmRoutingProvider({ endpoint: endpoint || FOSSGIS_OSRM_BIKE_ENDPOINT });
    case "straight-line":
      return new StraightLineRoutingProvider();
    case "valhalla":
      return endpoint
        ? new ValhallaRoutingProvider({ endpoint })
        : createPlaygroundValhallaRouter();
  }
}
