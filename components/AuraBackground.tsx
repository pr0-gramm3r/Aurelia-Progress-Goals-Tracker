import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, Polygon, RadialGradient, Stop } from 'react-native-svg';
import { Colors } from '@/src/constants/theme';

export type AuraRouteKey = 'dashboard' | 'todos' | 'targets' | 'notes';

const ROUTE_PALETTES: Record<
  AuraRouteKey,
  { primary: string; secondary: string; tertiary: string }
> = {
  dashboard: {
    primary: '#38BDF8',
    secondary: '#8B5CF6',
    tertiary: '#14B8A6',
  },
  todos: {
    primary: '#14B8A6',
    secondary: '#3B82F6',
    tertiary: '#6366F1',
  },
  targets: {
    primary: '#6366F1',
    secondary: '#38BDF8',
    tertiary: '#F59E0B',
  },
  notes: {
    primary: '#A855F7',
    secondary: '#3B82F6',
    tertiary: '#2DD4BF',
  },
};

interface ParticleNode {
  x: number;
  y: number;
  r: number;
  color: string;
  opacity: number;
  isCrystal?: boolean;
}

export function AuraBackground({ route = 'dashboard' }: { route?: AuraRouteKey }) {
  const drift = useRef(new Animated.Value(0)).current;
  const { width, height } = Dimensions.get('window');
  const palette = ROUTE_PALETTES[route] ?? ROUTE_PALETTES.dashboard;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 14000,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 14000,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [drift]);

  const particles = useMemo<ParticleNode[]>(() => {
    const colors = ['#60A5FA', '#2DD4BF', '#818CF8', '#38BDF8', '#C084FC'];
    const nodes: ParticleNode[] = [];
    // Deterministic pseudo-random constellation so layout stays calm & consistent
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < 42; i++) {
      nodes.push({
        x: rand() * 400,
        y: rand() * 820,
        r: i % 5 === 0 ? 3.2 : 1.1 + rand() * 1.6,
        color: colors[i % colors.length],
        opacity: i % 5 === 0 ? 0.55 : 0.25 + rand() * 0.45,
        isCrystal: i % 5 === 0,
      });
    }
    return nodes;
  }, []);

  const orb1TranslateX = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 26],
  });
  const orb1TranslateY = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -24],
  });
  const orb2TranslateX = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [22, -26],
  });
  const orb2TranslateY = drift.interpolate({
    inputRange: [0, 1],
    outputRange: [-12, 24],
  });

  const crystalNodes = useMemo(
    () => particles.filter((p) => p.isCrystal),
    [particles]
  );

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.container]}>
      {/* Primary top-left aura orb */}
      <Animated.View
        style={[
          styles.orbTopLeft,
          {
            transform: [
              { translateX: orb1TranslateX },
              { translateY: orb1TranslateY },
            ],
          },
        ]}
      >
        <Svg width={420} height={420} viewBox="0 0 420 420">
          <Defs>
            <RadialGradient id="aura1" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.primary} stopOpacity={0.26} />
              <Stop offset="70%" stopColor={palette.primary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={210} cy={210} r={210} fill="url(#aura1)" />
        </Svg>
      </Animated.View>

      {/* Secondary mid-right aura orb */}
      <Animated.View
        style={[
          styles.orbMidRight,
          {
            top: Math.max(120, height * 0.24),
            transform: [
              { translateX: orb2TranslateX },
              { translateY: orb2TranslateY },
            ],
          },
        ]}
      >
        <Svg width={460} height={460} viewBox="0 0 460 460">
          <Defs>
            <RadialGradient id="aura2" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.secondary} stopOpacity={0.22} />
              <Stop offset="72%" stopColor={palette.secondary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={230} cy={230} r={230} fill="url(#aura2)" />
        </Svg>
      </Animated.View>

      {/* Tertiary bottom aura orb */}
      <View style={[styles.orbBottom, { left: Math.max(20, width * 0.12) }]}>
        <Svg width={380} height={380} viewBox="0 0 380 380">
          <Defs>
            <RadialGradient id="aura3" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.tertiary} stopOpacity={0.18} />
              <Stop offset="70%" stopColor={palette.tertiary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={190} cy={190} r={190} fill="url(#aura3)" />
        </Svg>
      </View>

      {/* Stardust & Faceted Crystal Constellation */}
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 400 820"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        {crystalNodes.map((a, idx) =>
          crystalNodes.slice(idx + 1).map((b, jdx) => {
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist > 155) return null;
            return (
              <Line
                key={`line-${idx}-${jdx}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={Colors.sky}
                strokeOpacity={0.12}
                strokeWidth={0.8}
              />
            );
          })
        )}

        {particles.map((p, i) =>
          p.isCrystal ? (
            <Polygon
              key={`crystal-${i}`}
              points={`${p.x},${p.y - p.r * 1.4} ${p.x + p.r},${p.y} ${p.x},${p.y + p.r * 1.4} ${p.x - p.r},${p.y}`}
              fill={p.color}
              fillOpacity={p.opacity}
            />
          ) : (
            <Circle
              key={`dot-${i}`}
              cx={p.x}
              cy={p.y}
              r={p.r}
              fill={p.color}
              fillOpacity={p.opacity}
            />
          )
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bg,
    overflow: 'hidden',
  },
  orbTopLeft: {
    position: 'absolute',
    top: -140,
    left: -100,
  },
  orbMidRight: {
    position: 'absolute',
    right: -150,
  },
  orbBottom: {
    position: 'absolute',
    bottom: -140,
  },
});
