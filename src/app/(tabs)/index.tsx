import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import {
  getActiveSubjects,
  getTodaysTotalStudySeconds,
  getStreak,
  hasStudiedToday,
} from '../../db/queries';
import { buildDailyPlan, getNearestExam, hasHitDailyLimit } from '../../utils/planner';
import { ExamCountdown } from '../../components/ExamCountdown';
import { SubjectCard } from '../../components/SubjectCard';
import { StreakBadge } from '../../components/StreakBadge';
import { RestDayButton } from '../../components/RestDayButton';
import { PlanOverrideSheet } from '../../components/PlanOverrideSheet';
import { usePremium } from '../../hooks/usePremium';
import type { PlannedSubject, Subject, PlanOverride } from '../../types';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning, let's study";
  if (hour < 17) return "Good afternoon, let's study";
  if (hour < 21) return "Good evening, let's study";
  return "Studying late? Keep it short"; // After 9 PM, gentle nudge
}

function daysUntil(examDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate);
  exam.setHours(0, 0, 0, 0);
  return Math.round((exam.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export default function TodayScreen() {
  const router = useRouter();
  const [plan, setPlan] = useState<PlannedSubject[]>([]);
  const [nearestExam, setNearestExam] = useState<Subject | null>(null);
  const [todaySeconds, setTodaySeconds] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hasSubjects, setHasSubjects] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [overrides, setOverrides] = useState<PlanOverride[]>([]);
  const [showOverrideSheet, setShowOverrideSheet] = useState(false);
  const { isPremium } = usePremium();

  const refreshStreak = useCallback(() => {
    setStreak(getStreak().current_streak);
    setRefreshKey((k) => k + 1);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const subjects = getActiveSubjects();
      setHasSubjects(subjects.length > 0);
      setPlan(buildDailyPlan(subjects));
      setNearestExam(getNearestExam(subjects));
      setTodaySeconds(getTodaysTotalStudySeconds());
      setStreak(getStreak().current_streak);
    }, [])
  );

  function handleStart(subject: PlannedSubject) {
    router.push({
      pathname: '/session',
      params: {
        subjectId: subject.id,
        subjectName: subject.name,
        subjectColor: subject.color,
        recommendedMinutes: subject.recommended_minutes,
      },
    });
  }

  const dailyLimitHit = hasHitDailyLimit(todaySeconds);

  // Apply user overrides on top of auto-plan (premium feature)
  const effectivePlan = plan
    .map(s => {
      const override = overrides.find(o => o.subjectId === s.id);
      if (!override) return s;
      return { ...s, recommended_minutes: override.adjustedMinutes, _isSkipped: override.isSkipped };
    })
    .filter(s => !(s as any)._isSkipped);

  if (!hasSubjects) {
    return (
      <View style={styles.empty}>
        <Ionicons name="calendar-outline" size={48} color={COLORS.textHint} />
        <Text style={styles.emptyTitle}>Nothing to study yet</Text>
        <Text style={styles.emptySubtitle}>
          Add your subjects and exam dates to get your personalised daily study plan.
        </Text>
        <Pressable style={styles.addButton} onPress={() => router.push('/add-subject')}>
          <Text style={styles.addButtonText}>Add your first subject</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: SPACING.md }}
      data={effectivePlan}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <View style={styles.headerRow}>
            <Text style={styles.greeting}>{getGreeting()}</Text>
            <View style={styles.headerRight}>
              <StreakBadge streak={streak} />
              <Pressable onPress={() => router.push('/settings')} accessibilityLabel="Open settings" style={styles.settingsButton}>
                <Ionicons name="settings-outline" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>
          </View>

          {nearestExam && (
            <View style={{ marginBottom: SPACING.md }}>
              <ExamCountdown subject={nearestExam} daysUntil={daysUntil(nearestExam.exam_date)} />
            </View>
          )}

          {dailyLimitHit && (
            <View style={styles.limitCard}>
              <Text style={styles.limitTitle}>🎉 You've studied 3 hours today.</Text>
              <Text style={styles.limitBody}>That's your brain's optimal daily limit.</Text>
              <Text style={styles.limitBody}>
                Rest now — memory consolidates during sleep. Come back tomorrow with a fresh mind.
              </Text>
              <Pressable onPress={() => router.push('/(tabs)/stats')}>
                <Text style={styles.limitLink}>Tap to see your progress</Text>
              </Pressable>
            </View>
          )}

          <View style={styles.planHeaderRow}>
            <Text style={styles.sectionTitle}>Today's plan</Text>
            {isPremium && plan.length > 0 && !dailyLimitHit && (
              <Pressable
                onPress={() => setShowOverrideSheet(true)}
                style={styles.adjustPlanButton}
                accessibilityLabel="Adjust today's plan"
              >
                <Text style={styles.adjustPlanText}>🎛️  Adjust</Text>
              </Pressable>
            )}
          </View>

          {dailyLimitHit && (
            <Text style={styles.moreTomorrow}>More study tomorrow.</Text>
          )}
        </View>
      }
      renderItem={({ item }) => (
        <View style={dailyLimitHit ? { opacity: 0.5 } : undefined}>
          <SubjectCard subject={item} onStartPress={handleStart} />
        </View>
      )}
      ListFooterComponent={
        <View>
          {streak > 0 && !dailyLimitHit && (
            <RestDayButton key={refreshKey} onUsed={refreshStreak} />
          )}
          <Pressable style={styles.addSubjectButton} onPress={() => router.push('/add-subject')}>
            <Text style={styles.addSubjectText}>+ Add subject</Text>
          </Pressable>
        </View>
      }
    />

    {isPremium && (
      <PlanOverrideSheet
        plan={plan}
        overrides={overrides}
        onSave={(saved) => { setOverrides(saved); setShowOverrideSheet(false); }}
        onDismiss={() => setShowOverrideSheet(false)}
        visible={showOverrideSheet}
      />
    )}
    </>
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
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  addButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: FONT_SIZE.base,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  greeting: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  settingsButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  planHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  adjustPlanButton: {
    minHeight: 36,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adjustPlanText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  limitCard: {
    backgroundColor: '#E1F5EE',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  limitTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  limitBody: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  limitLink: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontWeight: '700',
    marginTop: SPACING.xs,
  },
  moreTomorrow: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  addSubjectButton: {
    marginTop: SPACING.md,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addSubjectText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
