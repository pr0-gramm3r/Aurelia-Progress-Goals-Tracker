import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Colors } from '@/src/constants/theme';

export function SkeletonScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoPlaceholder} />
          <View style={styles.titlePlaceholder} />
        </View>
        <View style={styles.avatarPlaceholder} />
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.cardTitlePlaceholder} />
          <View style={styles.cardSubtitlePlaceholder} />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statPlaceholder} />
          <View style={styles.statPlaceholder} />
          <View style={styles.statPlaceholder} />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitlePlaceholder} />
        </View>
        <View style={styles.list}>
          <View style={styles.itemPlaceholder} />
          <View style={styles.itemPlaceholder} />
          <View style={styles.itemPlaceholder} />
        </View>
      </View>

      <View style={styles.tabBarPlaceholder}>
        <View style={styles.tabPlaceholder} />
        <View style={styles.tabPlaceholder} />
        <View style={styles.tabPlaceholder} />
        <View style={styles.tabPlaceholder} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logoPlaceholder: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.glassInput,
  },
  titlePlaceholder: {
    width: 120,
    height: 22,
    borderRadius: 6,
    backgroundColor: Colors.glassInput,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.glassInput,
  },
  card: {
    backgroundColor: Colors.glassInput,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 20,
    marginBottom: 24,
  },
  cardHeader: {
    marginBottom: 16,
  },
  cardTitlePlaceholder: {
    width: '60%',
    height: 20,
    borderRadius: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 6,
  },
  cardSubtitlePlaceholder: {
    width: '40%',
    height: 14,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statPlaceholder: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitlePlaceholder: {
    width: '30%',
    height: 18,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  list: {
    gap: 10,
  },
  itemPlaceholder: {
    height: 64,
    borderRadius: 12,
    backgroundColor: Colors.glassInput,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  tabBarPlaceholder: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    height: 84,
    backgroundColor: 'rgba(8, 13, 27, 0.96)',
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingBottom: 24,
  },
  tabPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
});