import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogIn, User, X } from 'lucide-react-native';
import { Colors, Fonts } from '@/src/constants/theme';
import { useWorkspace } from './WorkspaceProvider';

export function AppHeader({ breadcrumb }: { breadcrumb: string }) {
  const insets = useSafeAreaInsets();
  const { user, stats, error, clearError, openAuthModal } = useWorkspace();
  const weeklyHorizon = stats.horizons.find((h) => h.timeframe === 'week');

  return (
    <View style={[styles.wrapper, { paddingTop: Math.max(12, insets.top + 6) }]}>
      <View style={styles.bar}>
        <View style={styles.brandGroup}>
          <Text style={styles.brand}>Aurelia</Text>
          <Text style={styles.slash}>/</Text>
          <Text style={styles.breadcrumb} numberOfLines={1}>
            {breadcrumb}
          </Text>
        </View>

        <View style={styles.rightGroup}>
          <View style={styles.rhythmPill}>
            <Text style={styles.rhythmLabel}>Week</Text>
            <Text style={styles.rhythmValue}>
              {weeklyHorizon?.avgProgress ?? 0}%
            </Text>
          </View>

          <Pressable
            onPress={openAuthModal}
            accessibilityLabel={user ? 'Open account settings' : 'Sign in'}
            style={({ pressed }) => [
              styles.accountBtn,
              user && styles.accountBtnActive,
              pressed && { opacity: 0.8 },
            ]}
          >
            {user ? (
              <>
                <User size={14} color={Colors.teal} />
                <Text style={styles.accountText} numberOfLines={1}>
                  {user.displayName?.split(' ')[0] || 'Account'}
                </Text>
              </>
            ) : (
              <>
                <LogIn size={14} color={Colors.sky} />
                <Text style={styles.accountText}>Sign in</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText} numberOfLines={2}>
            {error}
          </Text>
          <Pressable
            onPress={clearError}
            accessibilityLabel="Dismiss error"
            style={styles.dismissBtn}
          >
            <X size={14} color="#FECDD3" />
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(8, 13, 27, 0.82)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  brand: {
    fontFamily: Fonts.displayBold,
    fontSize: 19,
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  slash: {
    fontFamily: Fonts.sans,
    fontSize: 14,
    color: Colors.textDim,
  },
  breadcrumb: {
    fontFamily: Fonts.sansMedium,
    fontSize: 13,
    color: Colors.textSecondary,
    flexShrink: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 0,
  },
  rhythmPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  rhythmLabel: {
    fontFamily: Fonts.sans,
    fontSize: 11,
    color: Colors.textMuted,
  },
  rhythmValue: {
    fontFamily: Fonts.monoSemiBold,
    fontSize: 11,
    color: Colors.sky,
  },
  accountBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.30)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    maxWidth: 115,
  },
  accountBtnActive: {
    backgroundColor: 'rgba(45, 212, 191, 0.12)',
    borderColor: 'rgba(45, 212, 191, 0.28)',
  },
  accountText: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: Colors.text,
  },
  errorBanner: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.roseBg,
    borderWidth: 1,
    borderColor: Colors.roseBorder,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  errorText: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 12,
    color: '#FFE4E6',
  },
  dismissBtn: {
    padding: 4,
  },
});
