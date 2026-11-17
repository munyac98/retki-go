const profiles = [
  {value: 'road', label: 'Road', description: 'Prefer paved roads'},
  {value: 'gravel', label: 'Gravel', description: 'Mixed roads and trails'},
  {value: 'mountain_bike', label: 'MTB', description: 'Prefer mountain bike trails'},
] as const;

export function RoutingPreferences({value, onChange}: Readonly<{
  value: string;
  onChange: (value: string) => void;
}>) {
  return <fieldset className="routing-preferences" aria-describedby="routing-profile-hint" title="Applies to new and recalculated legs">
    <legend>Route for</legend>
    <div className="routing-preferences__choices">
      {profiles.map(profile => <label key={profile.value} title={profile.description}>
        <input type="radio" name="routing-profile" value={profile.value}
          checked={value === profile.value} onChange={() => onChange(profile.value)}/>
        <span>{profile.label}</span>
      </label>)}
    </div>
    <p id="routing-profile-hint" className="visually-hidden">Applies to new and recalculated legs.</p>
  </fieldset>;
}
