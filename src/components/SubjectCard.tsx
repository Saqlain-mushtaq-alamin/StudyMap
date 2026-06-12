import { View, Text, StyleSheet, Pressable } from 'react-native';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import type { PlannedSubject } from '../types';

interface SubjectCardProps {
  subject: PlannedSubject;
  onStartPress: (subject: PlannedSubject) => void;
}

function getReadinessColor(percent: number): string {
  if (percent <= 25) return COLORS.readinessRed;
  if (percent <= 50) return COLORS.readinessAmber;
  if (percent <= 79) return COLORS.readinessBlue;
  return COLORS.readinessGreen;
}

function getReadinessLabel(percent: number): string {
  if (percent === 0) return 'Not started';
  if (percent >= 80) return 'Well prepared';
  return `${percent}% ready`;
}

export function SubjectCard({ subject, onStartPress }: SubjectCardProps) {
  const isUrgent = subject.days_until_exam <= 3;
  const isMedium = subject.days_until_exam > 3 && subject.days_until_exam <= 14;

  const borderColor = isUrgent
    ? COLORS.danger
    : isMedium
    ? COLORS.warning
    : COLORS.border;

  const readinessColor = subject.readiness_percent === 0
    ? COLORS.border
    : getReadinessColor(subject.readiness_percent);

  return (
    <View style={[styles.card, { borderLeftColor: borderColor }]}>
      <View style={styles.topRow}>
        <View style={styles.nameRow}>
          <View style={[styles.dot, { backgroundColor: subject.color }]} />
          <Text style={styles.name}>{subject.name}</Text>
          {isUrgent && (
            <View style={styles.urgentPill}>
              <Text style={styles.urgentText}>URGENT</Text>
            </View>
          )}
        </View>
        <Pressable style={styles.startButton} onPress={() => onStartPress(subject)}>
          <Text style={styles.startButtonText}>Study {subject.recommended_minutes} min</Text>
        </Pressable>
      </View>

      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            { width: `${Math.max(subject.readiness_percent, 2)}%`, backgroundColor: readinessColor },
          ]}
        />
      </View>
      <Text style={styles.readinessLabel}>{getReadinessLabel(subject.readiness_percent)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderLeftWidth: 4,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: SPACING.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  name: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  urgentPill: {
    backgroundColor: COLORS.danger,
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  urgentText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.xs,
    fontWeight: '700',
  },
  startButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
  },
  barTrack: {
    height: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  readinessLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
