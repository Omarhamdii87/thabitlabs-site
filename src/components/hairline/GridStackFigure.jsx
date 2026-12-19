import { useEffect, useRef } from 'react';
import {
  Cam, clamp, disposer, facing, fit, flatDot, mk, place,
  pointer, prism, proj, put, register, rings, seg, solid,
  spring, stepS, tdone, tset, tval, tween,
} from './kernel.js';
import { useHairline } from './useHairline.js';

const PLATES = [
  { id: 'solar', label: 'spread +47.9%', baseZ: 4, thick: 5.2, half: 42 },
  { id: 'proxy', label: 'proxy 563.4', baseZ: 17, thick: 5.2, half: 40 },
  { id: 'ember', label: 'ember 490.2', baseZ: 30, thick: 5.4, half: 38 },
  { id: 'ifi', label: 'ifi 451.0', baseZ: 44, thick: 5.6, half: 36 },
  { id: 'eehc', label: 'eehc 380.86', baseZ: 59, thick: 6.4, half: 34 },
];

const STAGGER_MS = 45;
const TOUR_STOPS = [[200, 118], [200, 152], [200, 186], [200, 220], null];

export function GridStackFigure({
  activeSeries = 'eehc',
  onSelectSeries,
  className = '',
  lang = 'en',
}) {
  const isAr = lang === 'ar';
  const onSelectRef = useRef(onSelectSeries);
  onSelectRef.current = onSelectSeries;
  const mountedSeriesRef = useRef(activeSeries);

  const { stageRef, svgRef, readRef, ctrlRef, playing, togglePlay } = useHairline(
    ({ stage, svg, read }) => {
      const bag = disposer();
      const C = Cam(45, 0.5, 1.56);
      fit(
        C,
        [
          [-48, -48, -6],
          [48, 48, -6],
          [48, -48, 92],
          [-48, 48, 92],
        ],
        200,
        172,
      );
      const P = proj(C);
      const front = facing(C);

      const g = mk('g', {}, svg);

      // Base plinth
      const [pr, pi] = rings(-48, -48, 48, 48, 10, 2.0);
      put(solid(g), prism(P, front, pr, pi, -5, 0));

      // Vertical dashed calibration guides behind the plates (Rule 06)
      const guideCorners = [
        [-40, -40],
        [40, -40],
        [-40, 40],
      ];
      const guideD = guideCorners
        .map(([gx, gy]) => seg(P(gx, gy, 0), P(gx, gy, 84)))
        .join('');
      mk('path', { d: guideD, class: 'nf lo dash' }, g);

      // 5 plates painted strictly bottom-to-top for honest occlusion (Rule 06)
      const items = PLATES.map((cfg, idx) => {
        const [ring, inner] = rings(-cfg.half, -cfg.half, cfg.half, cfg.half, 7.5, 1.6);
        const el = solid(g);
        const dots = [];
        for (let k = 0; k < 5; k++) {
          dots.push(flatDot(el.g, C, 0.65, k === idx ? 'dot m' : 'dot off'));
        }
        return {
          ...cfg,
          idx,
          ring,
          inner,
          el,
          dots,
          tw: tween(0, 700),
          sp: spring(cfg.baseZ, { eps: 0.04 }),
          drawn: NaN,
        };
      });

      // Static rest screen-Y bands for flicker-free hit testing (Rule 01)
      const restY = items.map((it) => P(0, 0, it.baseZ + it.thick * 0.5)[1]);
      const restTop = restY[items.length - 1] - 26;
      const restBottom = restY[0] + 26;

      function hit([sx, sy]) {
        if (sx < 84 || sx > 316 || sy < restTop || sy > restBottom) return -1;
        let best = -1;
        let bestDist = Infinity;
        for (let i = 0; i < restY.length; i++) {
          const d = Math.abs(sy - restY[i]);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        }
        return best;
      }

      function drawItem(it) {
        const z = it.sp.x;
        if (z === it.drawn) return;
        it.drawn = z;
        put(it.el, prism(P, front, it.ring, it.inner, z, z + it.thick));
        const dotX = it.half - 8;
        const dotZ = z + it.thick;
        it.dots.forEach((dot, k) => {
          place(dot, P(dotX, (k - 2) * 6.5, dotZ));
        });
      }

      let activeIdx = -1;

      function applyHighlight(idx) {
        const lit = idx >= 0 ? idx : items.length - 1;
        items.forEach((it, i) => {
          const isLit = i === lit;
          it.el.sil.classList.toggle('hi', isLit);
          it.dots.forEach((dot, k) => {
            if (k === i) {
              dot.setAttribute('class', isLit ? 'dot' : 'dot m');
            } else {
              dot.setAttribute('class', 'dot off');
            }
          });
        });
      }

      const B = register(stage, (dt, now) => {
        let moving = false;
        for (const it of items) {
          const targetZ = it.baseZ + tval(it.tw, now);
          it.sp.t = targetZ;
          if (!tdone(it.tw, now)) moving = true;
          if (stepS(it.sp, dt)) moving = true;
          drawItem(it);
        }
        return moving;
      });
      bag.add(B.unregister);

      function setActive(nextIdx, showCaption) {
        if (nextIdx === activeIdx && !showCaption) return;
        const now = performance.now();
        const origin = nextIdx >= 0 ? nextIdx : Math.max(0, activeIdx);
        activeIdx = nextIdx;

        items.forEach((it, i) => {
          const delay = Math.abs(i - origin) * STAGGER_MS;
          let dz = 0;
          if (nextIdx >= 0) {
            if (i > nextIdx) dz = 13;
            else if (i === nextIdx) dz = 5;
            else dz = -3;
          }
          tset(it.tw, clamp(dz, -4, 15), now, delay);
        });

        applyHighlight(nextIdx);
        read.textContent = nextIdx >= 0 ? items[nextIdx].label : '';
        B.wake();
      }

      bag.add(
        pointer(stage, {
          move: (p) => {
            setActive(hit(p), false);
          },
          down: (p) => {
            const idx = hit(p);
            if (idx >= 0) {
              setActive(idx, true);
              if (typeof onSelectRef.current === 'function') {
                onSelectRef.current(items[idx].id);
              }
            }
          },
          leave: () => {
            setActive(-1, false);
          },
        }),
      );

      bag.add(() => svg.replaceChildren());
      applyHighlight(-1);
      read.textContent = '';
      B.wake();

      return {
        tour: TOUR_STOPS,
        set: (seriesId) => {
          const idx = items.findIndex((it) => it.id === seriesId);
          setActive(idx, true);
        },
        destroy: bag.dispose,
      };
    },
    [],
  );

  useEffect(() => {
    if (activeSeries === mountedSeriesRef.current) return;
    mountedSeriesRef.current = activeSeries;
    ctrlRef.current?.set?.(activeSeries);
  }, [activeSeries, ctrlRef]);

  return (
    <div className={`hl-stage ${className}`.trim()} data-hairline="" ref={stageRef}>
      <svg
        viewBox="0 0 400 320"
        className="hl-svg"
        ref={svgRef}
        role="img"
        aria-label="Isometric five-plate grid emission factor reconciliation monolith"
      />
      <div className="hl-hud">
        <span className="hl-read" ref={readRef} aria-live="polite"></span>
        <button
          type="button"
          className="hl-play"
          onClick={togglePlay}
          aria-pressed={playing}
          aria-label={playing ? (isAr ? 'إيقاف الجولة' : 'Pause reconciliation tour') : (isAr ? 'تشغيل الجولة' : 'Play reconciliation tour')}
        >
          {playing ? (isAr ? 'إيقاف الجولة' : 'Pause tour') : (isAr ? 'تشغيل الجولة' : 'Play tour')}
        </button>
      </div>
    </div>
  );
}

export default GridStackFigure;
