import { useCallback, useEffect, useRef, useState } from 'react';
import { LAP, tour } from './kernel.js';

const STYLE_ID = 'thabit-hairline-tokens';

const TOKEN_CSS = [
  ':where(.hl-stage){position:relative;display:block;width:100%;aspect-ratio:5/4;touch-action:pan-y;user-select:none;-webkit-user-select:none;background:var(--bg);color:var(--ink);overflow:hidden}',
  ':where(.hl-svg){position:absolute;inset:0;width:100%;height:100%;display:block}',
  ':where(.hl-svg path,.hl-svg polygon,.hl-svg ellipse,.hl-svg line){fill:var(--bg);stroke:var(--muted);stroke-width:0.95;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round;transition:stroke 240ms cubic-bezier(0.5,0,0.1,1)}',
  ':where(.hl-svg .nf){fill:none}',
  ':where(.hl-svg .fo){stroke:none}',
  ':where(.hl-svg .sil){stroke:var(--ink)}',
  ':where(.hl-svg .hi){stroke:var(--amber);stroke-width:1.35}',
  ':where(.hl-svg .lo){stroke:var(--line)}',
  ':where(.hl-svg .dash){stroke-dasharray:1 3}',
  ':where(.hl-svg .dot){stroke:none;fill:var(--amber);transition:fill 240ms cubic-bezier(0.5,0,0.1,1)}',
  ':where(.hl-svg .dot.m){fill:var(--ink)}',
  ':where(.hl-svg .dot.off){fill:var(--line)}',
  ':where(.hl-hud){position:absolute;inset-block-end:10px;inset-inline:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;pointer-events:none}',
  ':where(.hl-read){font-family:var(--font-mono,monospace);font-size:11px;line-height:1.2;letter-spacing:0.02em;color:var(--muted);font-variant-numeric:tabular-nums}',
  ':where(.hl-play){pointer-events:auto;appearance:none;background:var(--bg);color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:3px 8px;font-family:var(--font-mono,monospace);font-size:11px;line-height:1.2;cursor:pointer;transition:color 160ms ease,border-color 160ms ease}',
  ':where(.hl-play:hover,:where(.hl-play[aria-pressed="true"])){color:var(--ink);border-color:var(--amber)}',
  ':where(.hl-play:focus-visible){outline:2px solid var(--amber);outline-offset:2px}',
].join('');

function ensureTokenStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = TOKEN_CSS;
  (document.head || document.documentElement).appendChild(style);
}

/**
 * Shared React 19 hook for inline, theme-synced Hairline isometric figures.
 * Mounts on the browser in useEffect, tears down cleanly on unmount, and
 * exposes automated Hairline tour playback.
 */
export function useHairline(mountFn, deps = []) {
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const readRef = useRef(null);
  const ctrlRef = useRef(null);
  const tourRef = useRef(null);
  const stopsRef = useRef(LAP);
  const [playing, setPlaying] = useState(false);

  const stopTour = useCallback(() => {
    if (tourRef.current) {
      tourRef.current.stop();
      tourRef.current = null;
    }
    setPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (typeof window === 'undefined') return;
    const stage = stageRef.current;
    if (!stage) return;
    if (tourRef.current) {
      stopTour();
      return;
    }
    const stops = stopsRef.current && stopsRef.current.length ? stopsRef.current : LAP;
    tourRef.current = tour(stage, stops);
    setPlaying(true);
  }, [stopTour]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const stage = stageRef.current;
    const svg = svgRef.current;
    const read = readRef.current;
    if (!stage || !svg || !read || typeof mountFn !== 'function') return undefined;

    ensureTokenStyles();
    const handle = mountFn({ stage, svg, read });
    ctrlRef.current = handle || null;
    stopsRef.current = handle?.tour || LAP;

    return () => {
      if (tourRef.current) {
        tourRef.current.stop();
        tourRef.current = null;
      }
      setPlaying(false);
      ctrlRef.current = null;
      if (typeof handle === 'function') {
        handle();
      } else if (handle && typeof handle.destroy === 'function') {
        handle.destroy();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { stageRef, svgRef, readRef, ctrlRef, playing, togglePlay };
}

export default useHairline;
