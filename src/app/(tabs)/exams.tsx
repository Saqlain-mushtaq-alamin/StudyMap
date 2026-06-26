import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useState, useCallback } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { getActiveSubjects, getActiveSubjectCount } from '../../db/queries';
import { usePremium } from '../../hooks/usePremium';
import { FREE_SUBJECT_LIMIT } from '../../constants/offerings';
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
  const [activeCount, setActiveCount] = useState(0);
  const router = useRouter();
  const { isPremium } = usePremium();

  useFocusEffect(
    useCallback(() => {
      setSubjects(getActiveSubjects());
      setActiveCount(getActiveSubjectCount());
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
      ListFooterComponent={
        !isPremium && activeCount > 0 ? (
          <View style={[
            styles.limitBanner,
            activeCount >= FREE_SUBJECT_LIMIT && styles.limitBannerFull,
          ]}>
            {activeCount < FREE_SUBJECT_LIMIT ? (
              <Text style={styles.limitText}>
                {FREE_SUBJECT_LIMIT - activeCount} subject slot{FREE_SUBJECT_LIMIT - activeCount !== 1 ? 's' : ''} remaining on free plan
              </Text>
            ) : (
              <Text style={styles.limitText}>
                You've reached the free plan limit.{' '}
                <Text
                  style={styles.limitLink}
                  onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'subject_limit' } })}
                >
                  Upgrade to add more →
                </Text>
              </Text>
            )}
          </View>
        ) : null
      }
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
  limitBanner: {
    marginTop: SPACING.sm,
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
  },
  limitBannerFull: {
    backgroundColor: '#FFF3CD',
  },
  limitText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  limitLink: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
