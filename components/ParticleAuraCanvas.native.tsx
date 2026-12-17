import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Polygon } from 'react-native-svg';
import { Colors } from '@/src/constants/theme';

interface Star3D {
  x: number;
  y: number;
  z: number;
  r: number;
  color: string;
  phase: number;
}

interface Crystal3D {
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  speed: number;
  color: string;
}

const OCTA_VERTICES: Array<[number, number, number]> = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [-1, 0, 0],
  [0, 0, -1],
  [0, -1, 0],
];

const OCTA_FACES: Array<[number, number, number]> = [
  [0, 1, 2],
  [0, 2, 3],
  [0, 3, 4],
  [0, 4, 1],
  [5, 2, 1],
  [5, 3, 2],
  [5, 4, 3],
  [5, 1, 4],
];

function rotatePoint(
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number
): [number, number, number] {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

export function ParticleAuraCanvas() {
  const { width, height } = useWindowDimensions();
  const [time, setTime] = useState(0);

  useEffect(() => {
    let raf = 0;
    let lastTick = Date.now();
    let lastRender = lastTick;
    let elapsed = 0;

    const loop = () => {
      const now = Date.now();
      const dt = Math.min(0.1, (now - lastTick) / 1000);
      lastTick = now;
      elapsed += dt;

      // Throttle to ~30fps so React Native UI & scroll stay silky smooth
      if (now - lastRender >= 33) {
        lastRender = now;
        setTime(elapsed);
      }
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { stars, crystals } = useMemo(() => {
    const palette = ['#60A5FA', '#2DD4BF', '#818CF8', '#38BDF8', '#C084FC'];
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const starList: Star3D[] = [];
    for (let i = 0; i < 64; i++) {
      starList.push({
        x: (rand() - 0.5) * 14,
        y: (rand() - 0.5) * 24,
        z: (rand() - 0.5) * 10,
        r: 1.4 + rand() * 2.0,
        color: palette[i % palette.length],
        phase: rand() * Math.PI * 2,
      });
    }

    const crystalList: Crystal3D[] = [];
    for (let i = 0; i < 16; i++) {
      crystalList.push({
        x: (rand() - 0.5) * 11,
        y: (rand() - 0.5) * 19,
        z: (rand() - 0.5) * 8,
        size: 0.55 + rand() * 0.55,
        rx: rand() * Math.PI,
        ry: rand() * Math.PI,
        speed: 0.4 + rand() * 0.5,
        color: palette[i % palette.length],
      });
    }

    return { stars: starList, crystals: crystalList };
  }, []);

  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const cx = safeW / 2;
  const cy = safeH / 2;
  const fov = Math.min(safeW, safeH) * 0.85;
  const camDist = 13;
  const globalYaw = time * 0.08;

  const projectedStars = stars.map((s) => {
    const yBob = s.y + Math.sin(time * 0.7 + s.phase) * 0.35;
    const [rx, ry, rz] = rotatePoint(s.x, yBob, s.z, 0.08, globalYaw);
    const depth = camDist + rz;
    if (depth <= 1.5) return null;
    const scale = fov / depth;
    return {
      sx: cx + rx * scale,
      sy: cy + ry * scale,
      r: Math.max(1.0, s.r * (camDist / depth)),
      opacity: Math.max(0.25, Math.min(0.92, 1.2 - depth / 22)),
      color: s.color,
    };
  });

  const projectedCrystals = crystals.map((c) => {
    const bobY = c.y + Math.sin(time * c.speed + c.rx) * 0.45;
    const [wx, wy, wz] = rotatePoint(c.x, bobY, c.z, 0.06, globalYaw * 0.85);
    const depth = camDist + wz;
    const scale = fov / Math.max(2, depth);
    const screenX = cx + wx * scale;
    const screenY = cy + wy * scale;

    const verts2d = OCTA_VERTICES.map(([vx, vy, vz]) => {
      const [px, py, pz] = rotatePoint(
        vx * c.size,
        vy * c.size,
        vz * c.size,
        c.rx + time * c.speed * 0.65,
        c.ry + time * c.speed * 0.85
      );
      const pDepth = depth + pz;
      const pScale = fov / Math.max(2, pDepth);
      return [
        cx + (wx + px) * pScale,
        cy + (wy + py) * pScale,
        pz,
      ] as const;
    });

    const faces = OCTA_FACES.map(([a, b, d], faceIdx) => {
      const va = verts2d[a];
      const vb = verts2d[b];
      const vd = verts2d[d];
      const avgZ = (va[2] + vb[2] + vd[2]) / 3;
      return {
        points: `${va[0].toFixed(1)},${va[1].toFixed(1)} ${vb[0].toFixed(1)},${vb[1].toFixed(1)} ${vd[0].toFixed(1)},${vd[1].toFixed(1)}`,
        opacity: avgZ < 0 ? 0.5 : 0.22,
        key: `f-${faceIdx}`,
      };
    });

    return {
      screenX,
      screenY,
      wx,
      wy,
      wz,
      color: c.color,
      faces,
    };
  });

  return (
    <Svg
      width={safeW}
      height={safeH}
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      {projectedCrystals.map((a, i) =>
        projectedCrystals.slice(i + 1).map((b, j) => {
          const dist = Math.hypot(a.wx - b.wx, a.wy - b.wy, a.wz - b.wz);
          if (dist > 7.5) return null;
          return (
            <Line
              key={`fil-${i}-${j}`}
              x1={a.screenX}
              y1={a.screenY}
              x2={b.screenX}
              y2={b.screenY}
              stroke={Colors.sky}
              strokeOpacity={0.18}
              strokeWidth={1}
            />
          );
        })
      )}

      {projectedStars.map((st, idx) =>
        st ? (
          <Circle
            key={`s-${idx}`}
            cx={st.sx}
            cy={st.sy}
            r={st.r}
            fill={st.color}
            fillOpacity={st.opacity}
          />
        ) : null
      )}

      {projectedCrystals.map((c, idx) =>
        c.faces.map((f) => (
          <Polygon
            key={`c-${idx}-${f.key}`}
            points={f.points}
            fill={c.color}
            fillOpacity={f.opacity}
            stroke={c.color}
            strokeOpacity={0.68}
            strokeWidth={0.9}
          />
        ))
      )}
    </Svg>
  );
}
