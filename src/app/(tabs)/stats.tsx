import { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, ScrollView } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { getStreak, getTotalSessionCount, getAllDailyTotals } from '../../db/queries';
import { useRestDay } from '../../utils/streak';
import { buildWeeklyStats, formatMinutes, weekLabel, getInsight } from '../../utils/weeklyStats';
import { buildInsightData, getBestHourInsight, getBestDayInsight, getStreakInsight } from '../../utils/insights';
import { WeeklyChart } from '../../components/WeeklyChart';
import { HeatmapCalendar } from '../../components/HeatmapCalendar';
import { InsightCard } from '../../components/InsightCard';
import { PremiumBadge } from '../../components/PremiumBadge';
import { UpgradePrompt } from '../../components/UpgradePrompt';
import { usePremium } from '../../hooks/usePremium';

const MAX_WEEKS_BACK = 4;

export default function StatsScreen() {
  const router = useRouter();
  const [weeksBack, setWeeksBack] = useState(0);
  const [streak, setStreak] = useState(0);
  const [restDaysUsed, setRestDaysUsed] = useState(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [hasAnySessions, setHasAnySessions] = useState(true);

  useFocusEffect(
    useCallback(() => {
      const record = getStreak();
      setStreak(record.current_streak);
      setRestDaysUsed(record.rest_days_used_this_week);
      setHasAnySessions(getTotalSessionCount() > 0);
      setRefreshTick((t) => t + 1);
    }, [])
  );

  const stats = useMemo(() => buildWeeklyStats(weeksBack), [weeksBack, refreshTick]);
  const { isPremium } = usePremium();
  const insights     = useMemo(() => buildInsightData(), [refreshTick]);
  const dailyTotals  = useMemo(() => getAllDailyTotals(), [refreshTick]);

  function handleRestDay() {
    const result = useRestDay();
    Alert.alert(result.success ? 'Rest day taken' : 'Rest day', result.message);
    const record = getStreak();
    setStreak(record.current_streak);
    setRestDaysUsed(record.rest_days_used_this_week);
  }

  const isBestWeek = stats.totalMinutesThisWeek > 0 && stats.totalMinutesThisWeek >= stats.bestWeekMinutes;

  if (!hasAnySessions) {
    return (
      <View style={styles.empty}>
        <Ionicons name="bar-chart-outline" size={48} color={COLORS.textHint} />
        <Text style={styles.emptyTitle}>No study sessions yet</Text>
        <Text style={styles.emptySubtitle}>
          Complete your first session to see your progress here.
        </Text>
        <Pressable style={styles.startButton} onPress={() => router.push('/(tabs)/')}>
          <Text style={styles.startButtonText}>Start studying →</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: SPACING.md }}>
      <View style={styles.weekNavRow}>
        <Pressable
          onPress={() => setWeeksBack((w) => Math.min(w + 1, MAX_WEEKS_BACK))}
          disabled={weeksBack >= MAX_WEEKS_BACK}
          style={styles.weekNavButton}
        >
          <Ionicons
            name="chevron-back"
            size={20}
            color={weeksBack >= MAX_WEEKS_BACK ? COLORS.textHint : COLORS.textPrimary}
          />
        </Pressable>
        <Text style={styles.weekLabel}>{weekLabel(weeksBack)}</Text>
        <Pressable
          onPress={() => setWeeksBack((w) => Math.max(w - 1, 0))}
          disabled={weeksBack <= 0}
          style={styles.weekNavButton}
        >
          <Ionicons
            name="chevron-forward"
            size={20}
            color={weeksBack <= 0 ? COLORS.textHint : COLORS.textPrimary}
          />
        </Pressable>
      </View>

      <View style={styles.card}>
        <WeeklyChart bars={stats.bars} />
        <Text style={styles.totalLine}>Total: {formatMinutes(stats.totalMinutesThisWeek)}</Text>
        {isBestWeek && weeksBack === 0 && (
          <Text style={styles.bestWeekBadge}>🏆 Personal best week!</Text>
        )}
      </View>

      {stats.perSubject.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>This week by subject</Text>
          {stats.perSubject.map((s) => {
            const maxMinutes = Math.max(...stats.perSubject.map((p) => p.totalMinutesThisWeek), 1);
            const widthPercent = Math.max((s.totalMinutesThisWeek / maxMinutes) * 100, 4);
            return (
              <View key={s.subject_id} style={styles.subjectRow}>
                <View style={[styles.dot, { backgroundColor: s.color }]} />
                <Text style={styles.subjectName}>{s.subject_name}</Text>
                <View style={styles.subjectBarTrack}>
                  <View style={[styles.subjectBarFill, { width: `${widthPercent}%`, backgroundColor: s.color }]} />
                </View>
                <Text style={styles.subjectMinutes}>{formatMinutes(s.totalMinutesThisWeek)}</Text>
              </View>
            );
          })}
        </View>
      )}

      <Text style={styles.sectionTitle}>Your records</Text>
      <View style={styles.recordsGrid}>
        <View style={styles.recordCard}>
          <Text style={styles.recordEmoji}>🔥</Text>
          <Text style={styles.recordValue}>{streak} {streak === 1 ? 'day' : 'days'}</Text>
          <Text style={styles.recordLabel}>Streak</Text>
        </View>
        <View style={styles.recordCard}>
          <Text style={styles.recordEmoji}>📚</Text>
          <Text style={styles.recordValue}>{formatMinutes(stats.totalMinutesAllTime)}</Text>
          <Text style={styles.recordLabel}>All time</Text>
        </View>
        <View style={styles.recordCard}>
          <Text style={styles.recordEmoji}>⚡</Text>
          <Text style={styles.recordValue}>{formatMinutes(stats.bestWeekMinutes)}</Text>
          <Text style={styles.recordLabel}>Best week</Text>
        </View>
        <View style={styles.recordCard}>
          <Text style={styles.recordEmoji}>✅</Text>
          <Text style={styles.recordValue}>{stats.totalSessionsAllTime}</Text>
          <Text style={styles.recordLabel}>Sessions</Text>
        </View>
      </View>

      <Text style={styles.insight}>{getInsight(stats.bars)}</Text>

      {/* Premium: Deep Insights Section */}
      <View style={styles.premiumSectionHeader}>
        <Text style={styles.sectionTitle}>Deep insights</Text>
        {!isPremium && <PremiumBadge />}
      </View>

      {isPremium ? (
        <>
          <Text style={styles.heatmapLabel}>Study history — last 6 months</Text>
          <View style={styles.card}>
            <HeatmapCalendar data={dailyTotals} weeksToShow={26} />
          </View>

          <InsightCard
            icon="⏰"
            label="Best study hour"
            value={insights.bestHourLabel}
            insight={getBestHourInsight(insights, stats.totalSessionsAllTime)}
            color="#EEF6FF"
          />
          <InsightCard
            icon="📅"
            label="Best study day"
            value={insights.bestDayLabel}
            insight={getBestDayInsight(insights, stats.totalSessionsAllTime)}
            color="#F0FDF4"
          />
          <InsightCard
            icon="🔥"
            label="Longest streak"
            value={`${insights.longestStreak} day${insights.longestStreak !== 1 ? 's' : ''}`}
            insight={getStreakInsight(insights)}
            color="#FFF7ED"
          />
        </>
      ) : (
        <UpgradePrompt
          trigger="stats_insights"
          previewLabel="Heatmap calendar + best hour, best day, streak history"
        />
      )}

      {weeksBack === 0 && restDaysUsed < 1 && (
        <Pressable style={styles.restButton} onPress={handleRestDay}>
          <Ionicons name="moon-outline" size={18} color="#FFFFFF" />
          <Text style={styles.restButtonText}>Take a Rest Day</Text>
        </Pressable>
      )}
    </ScrollView>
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
    textAlign: 'center',
  },
  startButton: {
    marginTop: SPACING.lg,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.lg,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: FONT_SIZE.base,
  },
  weekNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  weekNavButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekLabel: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    minWidth: 110,
    textAlign: 'center',
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  totalLine: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  bestWeekBadge: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.warning,
    marginTop: SPACING.xs,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  subjectName: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textPrimary,
    width: 80,
  },
  subjectBarTrack: {
    flex: 1,
    height: 8,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.border,
    overflow: 'hidden',
  },
  subjectBarFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  subjectMinutes: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
    width: 50,
    textAlign: 'right',
  },
  recordsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  recordCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  recordEmoji: {
    fontSize: 24,
    marginBottom: SPACING.xs,
  },
  recordValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  recordLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textSecondary,
  },
  insight: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  premiumSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  heatmapLabel: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  restButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    minHeight: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    marginBottom: SPACING.lg,
  },
  restButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
  },
});
