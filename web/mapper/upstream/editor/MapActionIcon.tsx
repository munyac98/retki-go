export function MapActionIcon({ name }: Readonly<{ name: string }>) {
  const path = name.startsWith("marker")
    ? <><path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" /><circle cx="12" cy="10" r="2" /></>
    : name.startsWith("branch")
      ? <><path d="M6 3v5a4 4 0 0 0 4 4h8" /><path d="m15 9 3 3-3 3" /><path d="M6 21v-5a4 4 0 0 1 4-4" /></>
      : name.startsWith("section")
        ? <><path d="M4 16 9 6l6 12 5-10" /><path d="M3 20h18" /></>
        : name === "route.return"
          ? <><path d="M9 6 4 11l5 5" /><path d="M4 11h11a5 5 0 0 1 0 10" /></>
        : name.includes("refresh")
          ? <><path d="M20 7h-5V2" /><path d="M20 7a8 8 0 1 0 1 7" /></>
          : <><circle cx="12" cy="12" r="5" /><path d="M12 4V2M12 22v-2M4 12H2M22 12h-2" /></>;
  return (
    <svg className="route-action-icon" viewBox="0 0 24 24" aria-hidden="true">
      {path}
    </svg>
  );
}
