// components/InsightCard.tsx — 🆕 New file

import { View, Text, StyleSheet } from 'react-native';
import { FONT_SIZE, BORDER_RADIUS, SPACING } from '../constants/theme';

interface InsightCardProps {
  icon:    string;  // emoji
  label:   string;  // "Best study hour"
  value:   string;  // "7 PM – 8 PM"
  insight: string;  // full insight sentence
  color:   string;  // background tint hex
}

export function InsightCard({ icon, label, value, insight, color }: InsightCardProps) {
  return (
    <View style={[styles.card, { backgroundColor: color }]}>
      <View style={styles.headerRow}>
        <Text style={styles.icon}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{label}</Text>
          <Text style={styles.value}>{value}</Text>
        </View>
      </View>
      <Text style={styles.insight}>{insight}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  icon: {
    fontSize: 24,
  },
  label: {
    fontSize: FONT_SIZE.xs,
    color: '#6B6B67',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: '#1A1A18',
  },
  insight: {
    fontSize: FONT_SIZE.sm,
    color: '#4A4A47',
    lineHeight: 18,
  },
});
