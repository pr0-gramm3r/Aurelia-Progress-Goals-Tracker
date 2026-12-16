import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { Colors } from '@/src/constants/theme';
import { ParticleAuraCanvas } from './ParticleAuraCanvas';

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

      {/* 3D Stardust, Crystals & Constellation Layer */}
      <ParticleAuraCanvas />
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
