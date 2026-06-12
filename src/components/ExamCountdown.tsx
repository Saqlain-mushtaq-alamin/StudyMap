import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import type { Subject } from '../types';

interface ExamCountdownProps {
  subject: Subject;
  daysUntil: number;
}

export function ExamCountdown({ subject, daysUntil }: ExamCountdownProps) {
  let label: string;
  let bgColor: string;
  let textColor: string;

  if (daysUntil === 0) {
    label = `${subject.name} exam TODAY`;
    bgColor = COLORS.danger;
    textColor = '#FFFFFF';
  } else if (daysUntil === 1) {
    label = `${subject.name} exam TOMORROW`;
    bgColor = COLORS.warning;
    textColor = '#FFFFFF';
  } else if (daysUntil <= 7) {
    label = `${subject.name} exam in ${daysUntil} days`;
    bgColor = COLORS.warning;
    textColor = '#FFFFFF';
  } else {
    label = `${subject.name} exam in ${daysUntil} days`;
    bgColor = COLORS.primary;
    textColor = '#FFFFFF';
  }

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={[styles.text, { color: textColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  text: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
  },
});
