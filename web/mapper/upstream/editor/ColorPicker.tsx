import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

const COLORS = ["#285b4d", "#059669", "#84cc16", "#facc15", "#f97316", "#dc2626", "#e11d48", "#db2777", "#8b5cf6", "#2563eb", "#0891b2", "#111827", "#64748b", "#ffffff"];

type Props = {
  value: string;
  compact?: boolean;
  "aria-label"?: string;
  onChange(color: string, historyGroup: string): void;
};

export function ColorPicker({ value, compact = false, onChange, "aria-label": label = "Color" }: Props) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState(value);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const hexInput = useRef<HTMLInputElement>(null);
  const group = useRef("");
  const id = useId();
  const valid = /^#[0-9a-f]{6}$/i.test(hex);

  useEffect(() => { setHex(value); }, [value]);
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = trigger.current!.getBoundingClientRect();
      const height = popup.current?.offsetHeight ?? 260;
      setPosition({
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 264)),
        top: rect.bottom + height + 16 <= window.innerHeight
          ? rect.bottom + 8 : Math.max(8, rect.top - height - 8),
      });
    };
    place();
    hexInput.current?.focus({ preventScroll: true });
    const outside = (event: PointerEvent) => {
      if (!popup.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setOpen(false);
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard, true);
    window.addEventListener("resize", place);
    document.addEventListener("scroll", place, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", keyboard, true);
      window.removeEventListener("resize", place);
      document.removeEventListener("scroll", place, true);
    };
  }, [open]);

  function commitHex() {
    if (valid && hex.toLowerCase() !== value.toLowerCase()) onChange(hex.toLowerCase(), group.current);
  }

  return <span className={`color-control${compact ? " is-compact" : ""}`}>
    <button ref={trigger} type="button" className="color-trigger" aria-label={label} title={`${label}: ${value.toUpperCase()}`}
      aria-expanded={open} aria-controls={open ? id : undefined} aria-haspopup="dialog"
      onClick={() => { group.current = crypto.randomUUID(); setHex(value); setOpen(!open); }}>
      <span className="color-chip" style={{ background: value }} />
      <span className="color-value">{value.toUpperCase()}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
    </button>
    {open && createPortal(<div ref={popup} id={id} role="dialog" aria-label={`${label} picker`}
      className="retki-color-popover" style={position}>
      <div className="color-popover-heading"><span>{label}</span><button type="button" aria-label="Close color picker" onClick={() => { setOpen(false); trigger.current?.focus(); }}>×</button></div>
      <div className="color-palette" aria-label="Preset colors">
        {COLORS.map(color => <button key={color} type="button" aria-label={`Use ${color}`} aria-pressed={value.toLowerCase() === color}
          style={{ background: color }} onClick={() => { onChange(color, group.current); setOpen(false); trigger.current?.focus({ preventScroll: true }); }} />)}
      </div>
      <div className="color-custom-row">
        <label>Hex color<input ref={hexInput} value={hex} maxLength={7} spellCheck={false} aria-invalid={!valid}
          onChange={event => setHex(event.target.value)} onBlur={commitHex}
          onKeyDown={event => { if (event.key === "Enter" && valid) { event.preventDefault(); commitHex(); setOpen(false); trigger.current?.focus(); } }} /></label>
        <label className="color-native" title="Choose a custom color"><span>Custom</span><input type="color" aria-label="Custom color" value={value}
          onChange={event => onChange(event.target.value, group.current)} /></label>
      </div>
      {!valid && <small role="status">Enter a six-digit hex color, such as #285b4d.</small>}
    </div>, document.body)}
  </span>;
}
