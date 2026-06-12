import { View, Text, StyleSheet, FlatList } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { getActiveSubjects } from '../../db/queries';
import type { Subject } from '../../types';

function daysUntil(examDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate);
  exam.setHours(0, 0, 0, 0);
  return Math.round((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function ExamsScreen() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const router = useRouter();

  useFocusEffect(
    useCallback(() => {
      setSubjects(getActiveSubjects());
    }, [])
  );

  if (subjects.length === 0) {
    return (
      <View style={styles.empty}>
        <Ionicons name="calendar-outline" size={48} color={COLORS.textHint} />
        <Text style={styles.emptyTitle}>No exams yet</Text>
        <Text style={styles.emptySubtitle}>Tap + to add your first subject</Text>
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      data={subjects}
      keyExtractor={(item) => String(item.id)}
      contentContainerStyle={{ padding: SPACING.md }}
      renderItem={({ item }) => {
        const days = daysUntil(item.exam_date);
        const label = days === 0 ? 'TODAY' : days === 1 ? 'TOMORROW' : `in ${days} days`;
        return (
          <View
            style={styles.row}
            onTouchEnd={() => router.push(`/subject/${item.id}`)}
          >
            <View style={[styles.dot, { backgroundColor: item.color }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
            </View>
            <Text style={[styles.days, days <= 0 && { color: COLORS.danger }]}>{label}</Text>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
  },
  emptySubtitle: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    minHeight: 44,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: BORDER_RADIUS.full,
    marginRight: SPACING.sm,
  },
  name: {
    fontSize: FONT_SIZE.base,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  days: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
});
