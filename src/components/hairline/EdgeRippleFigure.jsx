import { useEffect, useRef } from 'react';
import {
  Cam, clamp, disposer, facing, fit, flatDot, mk, place,
  pointer, prism, proj, put, register, rings, seg, solid,
  spring, stepS, tdone, tset, tval, tween, unproj,
} from './kernel.js';
import { useHairline } from './useHairline.js';

const NODE_COUNT = 12;
const RING_R = 44;
const NODE_HALF = 5.8;
const CORE_HALF = 14.5;
const PB = 5;
const STAGGER_MS = 45;
const PULSE_HOLD_MS = 260;

const ENDPOINT_LABELS = ['cbam', 'grid', 'regs', 'edge 13ms'];
const ENDPOINT_TO_IDX = {
  health: -1,
  cbam: 2,
  grid: 6,
  regulations: 10,
  regs: 10,
  manifest: 0,
};

const TOUR_STOPS = [[200, 158], [134, 148], [264, 148], [200, 212], null];

function ringDist(a, b) {
  const d = Math.abs(a - b);
  return Math.min(d, NODE_COUNT - d);
}

export function EdgeRippleFigure({
  pulseTick = 0,
  activeEndpoint = 'health',
  className = '',
  lang = 'en',
}) {
  const isAr = lang === 'ar';
  const prevTickRef = useRef(pulseTick);
  const prevEndpointRef = useRef(activeEndpoint);

  const { stageRef, svgRef, readRef, ctrlRef, playing, togglePlay } = useHairline(
    ({ stage, svg, read }) => {
      const bag = disposer();
      const C = Cam(45, 0.5, 1.58);
      fit(
        C,
        [
          [-64, -64, -PB],
          [64, 64, -PB],
          [64, -64, 48],
          [-64, 64, 48],
        ],
        200,
        168,
      );
      const P = proj(C);
      const front = facing(C);

      const g = mk('g', {}, svg);

      // Edge plinth
      const [pr, pi] = rings(-62, -62, 62, 62, 14, 2.2);
      put(solid(g), prism(P, front, pr, pi, -PB, 0));

      // Radial ground spokes behind solids (Rule 06)
      const spokes = [];
      for (let i = 0; i < NODE_COUNT; i++) {
        const a = (i * 2 * Math.PI) / NODE_COUNT;
        spokes.push(seg(P(0, 0, 0), P(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0)));
      }
      mk('path', { d: spokes.join(''), class: 'nf lo dash' }, g);

      // Build descriptors for 12 ring nodes + 1 central core, then sort back-to-front by cx + cy (Rule 06)
      const specs = [];
      for (let i = 0; i < NODE_COUNT; i++) {
        const a = (i * 2 * Math.PI) / NODE_COUNT;
        const cx = Math.cos(a) * RING_R;
        const cy = Math.sin(a) * RING_R;
        const h0 = 9 + 7 * Math.sin(a * 2 + 0.6) + 4 * Math.cos(a - 0.8);
        specs.push({
          isCore: false,
          idx: i,
          cx,
          cy,
          h0,
          label: ENDPOINT_LABELS[i % ENDPOINT_LABELS.length],
          pair: rings(cx - NODE_HALF, cy - NODE_HALF, cx + NODE_HALF, cy + NODE_HALF, 2.8, 0.9),
        });
      }
      specs.push({
        isCore: true,
        idx: -1,
        cx: 0,
        cy: 0,
        h0: 25,
        label: 'edge 13ms',
        pair: rings(-CORE_HALF, -CORE_HALF, CORE_HALF, CORE_HALF, 5.2, 1.3),
      });

      specs.sort((a, b) => a.cx + a.cy - (b.cx + b.cy));

      const nodes = [];
      let core = null;
      const allSolids = specs.map((sp) => {
        const el = solid(g);
        const item = {
          ...sp,
          ring: sp.pair[0],
          inner: sp.pair[1],
          el,
          tw: tween(sp.h0, 620),
          sp: spring(sp.h0, { eps: 0.04 }),
          drawn: NaN,
          dots: null,
        };
        if (sp.isCore) {
          item.dots = [];
          for (let k = 0; k < 9; k++) {
            item.dots.push(flatDot(el.g, C, 0.62, k === 4 ? 'dot' : 'dot m'));
          }
          core = item;
        } else {
          nodes[sp.idx] = item;
        }
        return item;
      });

      let active = -2; // -2 = rest (core lit), -1 = core hovered, 0..11 = ring node
      let pulseReturnAt = 0;

      function applyHighlight(sel) {
        const coreLit = sel < 0;
        core.el.sil.classList.toggle('hi', coreLit);
        nodes.forEach((n) => {
          n.el.sil.classList.toggle('hi', !coreLit && n.idx === sel);
        });
      }

      function drawItem(it) {
        const h = Math.max(1.2, it.sp.x);
        if (h === it.drawn) return;
        it.drawn = h;
        put(it.el, prism(P, front, it.ring, it.inner, 0, h));
        if (it.dots) {
          it.dots.forEach((dot, k) => {
            place(dot, P(((k % 3) - 1) * 4.0, (Math.floor(k / 3) - 1) * 4.0, h));
          });
        }
      }

      function triggerRipple(sel, isPulse) {
        const now = performance.now();
        active = sel;
        pulseReturnAt = isPulse ? now + PULSE_HOLD_MS : 0;

        if (sel === -2) {
          tset(core.tw, core.h0, now, 0);
          nodes.forEach((n, i) => {
            tset(n.tw, n.h0, now, (i % 4) * 35);
          });
          applyHighlight(-2);
          read.textContent = '';
        } else if (sel === -1) {
          tset(core.tw, isPulse ? 44 : 38, now, 0);
          nodes.forEach((n, i) => {
            const delay = (i % 6) * STAGGER_MS;
            tset(n.tw, clamp(n.h0 + (isPulse ? 18 : 11), 4, 44), now, delay);
          });
          applyHighlight(-1);
          read.textContent = 'edge 13ms';
        } else {
          tset(core.tw, isPulse ? 36 : 29, now, STAGGER_MS);
          nodes.forEach((n) => {
            const d = ringDist(n.idx, sel);
            const boost = d === 0 ? (isPulse ? 28 : 22) : d === 1 ? 14 : d === 2 ? 7 : 1;
            tset(n.tw, clamp(n.h0 + boost, 4, 46), now, d * STAGGER_MS);
          });
          applyHighlight(sel);
          read.textContent = nodes[sel]?.label || 'edge 13ms';
        }
        B.wake();
      }

      const B = register(stage, (dt, now) => {
        if (pulseReturnAt > 0 && now >= pulseReturnAt) {
          pulseReturnAt = 0;
          const restSel = active;
          tset(core.tw, restSel === -1 ? 33 : core.h0, now, 0);
          nodes.forEach((n) => {
            const d = restSel >= 0 ? ringDist(n.idx, restSel) : (n.idx % 4);
            const settled = restSel === n.idx ? clamp(n.h0 + 12, 4, 42) : n.h0;
            tset(n.tw, settled, now, d * STAGGER_MS);
          });
        }

        let moving = pulseReturnAt > 0;
        for (const it of allSolids) {
          it.sp.t = tval(it.tw, now);
          if (!tdone(it.tw, now)) moving = true;
          if (stepS(it.sp, dt)) moving = true;
          drawItem(it);
        }
        return moving;
      });
      bag.add(B.unregister);

      function hitGround(p) {
        const w = unproj(C, p[0], p[1], 0);
        const r = Math.hypot(w[0], w[1]);
        if (r > 66) return -2;
        if (r <= 21) return -1;
        let best = 0;
        let bestDist = Infinity;
        for (const n of nodes) {
          const d = Math.hypot(w[0] - n.cx, w[1] - n.cy);
          if (d < bestDist) {
            bestDist = d;
            best = n.idx;
          }
        }
        return best;
      }

      bag.add(
        pointer(stage, {
          move: (p) => {
            const sel = hitGround(p);
            if (sel !== active) triggerRipple(sel, false);
          },
          down: (p) => {
            const sel = hitGround(p);
            triggerRipple(sel === -2 ? -1 : sel, true);
          },
          leave: () => {
            if (active !== -2) triggerRipple(-2, false);
          },
        }),
      );

      bag.add(() => svg.replaceChildren());
      applyHighlight(-2);
      read.textContent = '';
      B.wake();

      return {
        tour: TOUR_STOPS,
        pulse: (endpoint) => {
          const key = String(endpoint || 'health').toLowerCase();
          const idx = key in ENDPOINT_TO_IDX ? ENDPOINT_TO_IDX[key] : -1;
          triggerRipple(idx, true);
        },
        destroy: bag.dispose,
      };
    },
    [],
  );

  useEffect(() => {
    const tickChanged = pulseTick !== prevTickRef.current;
    const epChanged = activeEndpoint !== prevEndpointRef.current;
    prevTickRef.current = pulseTick;
    prevEndpointRef.current = activeEndpoint;
    if ((tickChanged || epChanged) && ctrlRef.current?.pulse) {
      ctrlRef.current.pulse(activeEndpoint);
    }
  }, [pulseTick, activeEndpoint, ctrlRef]);

  return (
    <div className={`hl-stage ${className}`.trim()} data-hairline="" ref={stageRef}>
      <svg
        viewBox="0 0 400 320"
        className="hl-svg"
        ref={svgRef}
        role="img"
        aria-label="Isometric global edge verification core and twelve node ripple ring"
      />
      <div className="hl-hud">
        <span className="hl-read" ref={readRef} aria-live="polite"></span>
        <button
          type="button"
          className="hl-play"
          onClick={togglePlay}
          aria-pressed={playing}
          aria-label={playing ? (isAr ? 'إيقاف الجولة' : 'Pause edge ripple tour') : (isAr ? 'تشغيل الجولة' : 'Play edge ripple tour')}
        >
          {playing ? (isAr ? 'إيقاف الجولة' : 'Pause tour') : (isAr ? 'تشغيل الجولة' : 'Play tour')}
        </button>
      </div>
    </div>
  );
}

export default EdgeRippleFigure;
