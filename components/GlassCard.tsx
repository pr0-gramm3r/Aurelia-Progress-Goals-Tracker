import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { Colors } from '@/src/constants/theme';

interface GlassCardProps extends ViewProps {
  children: React.ReactNode;
  padded?: boolean;
}

export function GlassCard({
  children,
  style,
  padded = true,
  ...rest
}: GlassCardProps) {
  return (
    <View style={[styles.card, padded && styles.padded, style]} {...rest}>
      <View pointerEvents="none" style={styles.topHighlight} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.glassBg,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
    shadowColor: '#020617',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 6,
  },
  padded: {
    padding: 18,
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
});
