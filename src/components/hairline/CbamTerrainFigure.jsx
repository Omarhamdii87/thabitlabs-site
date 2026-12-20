import { useEffect, useRef } from 'react';
import {
  Cam, clamp, disposer, facing, fit, flatDot, mk, place,
  pointer, prism, proj, put, register, rings, solid, spring, stepS, unproj,
} from './kernel.js';
import { useHairline } from './useHairline.js';

const N = 7;
const CELL = 17;
const FOOT = 13.4;
const HMAX = 56;
const EXT = N * CELL;
const PB = 5;

const SECTOR_MAP = {
  steel: { i: 1, j: 5, label: 'steel 7214' },
  cement: { i: 5, j: 2, label: 'cement 2523' },
  aluminium: { i: 2, j: 2, label: 'alu 7601' },
  fertilisers: { i: 4, j: 5, label: 'fert 3102' },
  hydrogen: { i: 3, j: 1, label: 'h2 2804' },
  electricity: { i: 5, j: 4, label: 'elec 2716' },
};

const COL_TO_SECTOR = [
  'steel',
  'steel',
  'aluminium',
  'hydrogen',
  'fertilisers',
  'cement',
  'electricity',
];

const TOUR_STOPS = [[134, 154], [264, 148], [202, 206], null];

const falloff = (u) =>
  u <= 0 ? 1 : u <= 0.42 ? 1 - (u / 0.42) * 0.68 : u <= 1 ? 0.32 - ((u - 0.42) / 0.58) * 0.22 : 0.1;

function sectorFromCell(i, j) {
  for (const [key, cfg] of Object.entries(SECTOR_MAP)) {
    if (cfg.i === i && cfg.j === j) return key;
  }
  return COL_TO_SECTOR[clamp(i, 0, COL_TO_SECTOR.length - 1)] || 'steel';
}

export function CbamTerrainFigure({
  activeSector = 'steel',
  intensity = 2.6,
  onSelectSector,
  className = '',
  lang = 'en',
}) {
  const isAr = lang === 'ar';
  const onSelectRef = useRef(onSelectSector);
  onSelectRef.current = onSelectSector;
  const initialSectorRef = useRef(activeSector);
  const initialIntensityRef = useRef(intensity);
  const mountedSectorRef = useRef(activeSector);

  const { stageRef, svgRef, readRef, ctrlRef, playing, togglePlay } = useHairline(
    ({ stage, svg, read }) => {
      const bag = disposer();
      const C = Cam(45, 0.5, 1.62);
      fit(
        C,
        [
          [-6, -6, -PB],
          [EXT + 6, EXT + 6, -PB],
          [EXT + 6, -6, -PB],
          [-6, EXT + 6, -PB],
          [0, 0, HMAX * 0.85],
        ],
        200,
        166,
      );
      const P = proj(C);
      const front = facing(C);

      let R = clamp(Number(initialIntensityRef.current) || 2.6, 1.4, 4.2) * CELL;
      let over = null;
      let pinnedSector = null;

      const g = mk('g', {}, svg);
      const cols = [];
      const [pr, pi] = rings(-6, -6, EXT + 6, EXT + 6, 9, 2.0);
      put(solid(g), prism(P, front, pr, pi, -PB, 0));

      for (let s = 0; s <= 2 * (N - 1); s++) {
        for (let i = 0; i < N; i++) {
          const j = s - i;
          if (j < 0 || j >= N) continue;
          const u = i / (N - 1);
          const v = j / (N - 1);
          const h0 =
            5 +
            28 * Math.exp(-((u - 0.25) ** 2 + (v - 0.72) ** 2) / 0.08) +
            15 * Math.exp(-((u - 0.78) ** 2 + (v - 0.28) ** 2) / 0.045);
          const x0 = i * CELL + (CELL - FOOT) / 2;
          const y0 = j * CELL + (CELL - FOOT) / 2;
          const [ring, inner] = rings(x0, y0, x0 + FOOT, y0 + FOOT, 3.0, 1.0);
          cols.push({
            i,
            j,
            h0,
            ring,
            inner,
            sp: spring(h0, { eps: 0.04 }),
            el: solid(g),
            drawn: NaN,
          });
        }
      }

      const mark = mk('g', {}, g);
      const md = [];
      for (let k = 0; k < 9; k++) {
        md.push(flatDot(mark, C, 0.6, k === 4 ? 'dot' : 'dot m'));
      }
      const peak = cols.reduce((a, b) => (b.h0 > a.h0 ? b : a));
      const byCell = new Map();
      cols.forEach((c) => byCell.set(`${c.i},${c.j}`, c));

      let mc = null;
      let want = peak;

      function drawMark() {
        if (want !== mc) {
          mc = want;
          mc.el.g.after(mark);
        }
        const cx = (mc.i + 0.5) * CELL;
        const cy = (mc.j + 0.5) * CELL;
        const h = Math.max(0.8, mc.sp.x);
        md.forEach((el, k) => {
          place(el, P(cx + ((k % 3) - 1) * 2.8, cy + (Math.floor(k / 3) - 1) * 2.8, h));
        });
      }

      function drawCol(c) {
        const h = Math.max(0.8, c.sp.x);
        if (h === c.drawn) return;
        c.drawn = h;
        put(c.el, prism(P, front, c.ring, c.inner, 0, h));
        c.el.sil.classList.toggle('hi', c === want);
      }

      const B = register(stage, (dt) => {
        let moving = false;
        for (const c of cols) {
          if (stepS(c.sp, dt)) moving = true;
          drawCol(c);
        }
        drawMark();
        return moving;
      });
      bag.add(B.unregister);

      function retarget() {
        let focus = over;
        let label = '';

        if (!focus && pinnedSector && SECTOR_MAP[pinnedSector]) {
          const cfg = SECTOR_MAP[pinnedSector];
          focus = [(cfg.i + 0.5) * CELL, (cfg.j + 0.5) * CELL];
          label = cfg.label;
        }

        for (const c of cols) {
          if (!focus) {
            c.sp.t = c.h0;
            continue;
          }
          const dx = (c.i + 0.5) * CELL - focus[0];
          const dy = (c.j + 0.5) * CELL - focus[1];
          c.sp.t = HMAX * falloff(Math.hypot(dx, dy) / R);
        }

        if (over) {
          const ci = clamp(Math.floor(over[0] / CELL), 0, N - 1);
          const cj = clamp(Math.floor(over[1] / CELL), 0, N - 1);
          want = byCell.get(`${ci},${cj}`) || peak;
          const secKey = sectorFromCell(ci, cj);
          read.textContent = SECTOR_MAP[secKey]?.label || 'steel 7214';
        } else if (pinnedSector && SECTOR_MAP[pinnedSector]) {
          const cfg = SECTOR_MAP[pinnedSector];
          want = byCell.get(`${cfg.i},${cfg.j}`) || peak;
          read.textContent = label;
        } else {
          want = peak;
          read.textContent = '';
        }

        for (const c of cols) {
          c.el.sil.classList.toggle('hi', c === want);
        }
        B.wake();
      }

      bag.add(
        pointer(stage, {
          move: (p) => {
            over = unproj(C, p[0], p[1], 0);
            retarget();
          },
          down: (p) => {
            const w = unproj(C, p[0], p[1], 0);
            const ci = clamp(Math.floor(w[0] / CELL), 0, N - 1);
            const cj = clamp(Math.floor(w[1] / CELL), 0, N - 1);
            const secKey = sectorFromCell(ci, cj);
            pinnedSector = secKey;
            over = w;
            retarget();
            if (typeof onSelectRef.current === 'function') {
              onSelectRef.current(secKey);
            }
          },
          leave: () => {
            over = null;
            pinnedSector = null;
            retarget();
          },
        }),
      );

      bag.add(() => svg.replaceChildren());
      read.textContent = '';
      B.wake();

      return {
        tour: TOUR_STOPS,
        set: ({ sector, nextIntensity, sectorChanged }) => {
          R = clamp(Number(nextIntensity) || 2.6, 1.4, 4.2) * CELL;
          if (sectorChanged) {
            pinnedSector = SECTOR_MAP[sector] ? sector : null;
          }
          if (over || sectorChanged || pinnedSector) {
            retarget();
          }
        },
        destroy: bag.dispose,
      };
    },
    [],
  );

  useEffect(() => {
    const sectorChanged = activeSector !== mountedSectorRef.current;
    mountedSectorRef.current = activeSector;
    if (!ctrlRef.current?.set) return;
    if (sectorChanged || intensity !== initialIntensityRef.current) {
      initialIntensityRef.current = intensity;
      initialSectorRef.current = activeSector;
      ctrlRef.current.set({
        sector: activeSector,
        nextIntensity: intensity,
        sectorChanged,
      });
    }
  }, [activeSector, intensity, ctrlRef]);

  return (
    <div className={`hl-stage ${className}`.trim()} data-hairline="" ref={stageRef}>
      <svg
        viewBox="0 0 400 320"
        className="hl-svg"
        ref={svgRef}
        role="img"
        aria-label="Isometric CBAM carbon intensity terrain across industrial sectors"
      />
      <div className="hl-hud">
        <span className="hl-read" ref={readRef} aria-live="polite"></span>
        <button
          type="button"
          className="hl-play"
          onClick={togglePlay}
          aria-pressed={playing}
          aria-label={playing ? (isAr ? 'إيقاف الجولة' : 'Pause terrain tour') : (isAr ? 'تشغيل الجولة' : 'Play terrain tour')}
        >
          {playing ? (isAr ? 'إيقاف الجولة' : 'Pause tour') : (isAr ? 'تشغيل الجولة' : 'Play tour')}
        </button>
      </div>
    </div>
  );
}

export default CbamTerrainFigure;
