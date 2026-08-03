import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, Modal, Animated, AccessibilityInfo } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, ANIMATION } from '../constants/theme';
import { addSession, updateSessionNote, getSubjectById, getStreak, attachDistractionEventsToSession, getDistractionEventsForSession } from '../db/queries';
import { calcReadiness } from '../utils/readiness';
import { updateStreakAfterSession, checkForMilestone } from '../utils/streak';
import { maybeRequestRating } from '../utils/ratingPrompt';
import { ReadinessBar } from '../components/ReadinessBar';
import type { StreakMilestone } from '../types';

function formatDuration(seconds: number): string {
  const hours   = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs    = seconds % 60;

  if (hours > 0)    return `${hours}h ${minutes}m`;
  if (minutes > 0)  return `${minutes} min ${secs > 0 ? secs + 's' : ''}`.trim();
  return `${secs} seconds`;
}

function getMotivationalMessage(seconds: number, readinessPercent: number): string {
  const minutes = Math.floor(seconds / 60);

  if (readinessPercent >= 100) return "You're fully prepared. Confidence well earned.";
  if (readinessPercent >= 80)  return "Excellent preparation. Keep this up.";
  if (minutes >= 45)           return "Deep work session. This is how exams are won.";
  if (minutes >= 25)           return "Great work. Consistency beats cramming every time.";
  if (minutes >= 10)           return "Every session counts. Good job showing up.";
  return                              "A short session is better than no session. Well done.";
}

export default function SessionEndScreen() {
  const router = useRouter();
  const { subjectId, subjectName, subjectColor, durationSeconds, eventIds } = useLocalSearchParams<{
    subjectId: string;
    subjectName: string;
    subjectColor: string;
    durationSeconds: string;
    eventIds?: string;
  }>();

  const [note, setNote] = useState('');
  const [readinessPercent, setReadinessPercent] = useState(0);
  const [prevReadinessPercent, setPrevReadinessPercent] = useState(0);
  const [milestone, setMilestone] = useState<StreakMilestone | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [distractionSummary, setDistractionSummary] = useState<{ total: number; distractionCount: number } | null>(null);
  const sessionIdRef = useRef<number | null>(null);
  const hasRunRef = useRef(false);
  const emojiScale = useRef(new Animated.Value(1)).current;

  const subjectIdNum = parseInt(subjectId, 10);
  const seconds = parseInt(durationSeconds, 10) || 0;

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});

    if (isNaN(subjectIdNum)) {
      console.error('[StudyMap] Invalid subjectId param:', subjectId);
      router.back();
      return;
    }

    const subject = getSubjectById(subjectIdNum);
    if (!subject) {
      router.back();
      return;
    }

    // Calculate readiness BEFORE saving the new session
    const before = calcReadiness(subject);
    setPrevReadinessPercent(before);

    try {
      // 1. Save session
      sessionIdRef.current = addSession(subjectIdNum, seconds, null);

      // 1b. Attach distraction events if any
      if (eventIds) {
        try {
          const parsedIds: number[] = JSON.parse(eventIds);
          if (parsedIds.length > 0 && sessionIdRef.current !== null) {
            attachDistractionEventsToSession(sessionIdRef.current, parsedIds);
          }
        } catch (e) {
          console.error('[StudyMap] Failed to attach distraction events:', e);
        }
      }

      // 2. Update streak
      updateStreakAfterSession();

      // 3. Calculate new readiness
      const after = calcReadiness(subject);
      setReadinessPercent(after);

      // 4. Check for streak milestone (marks as shown immediately to prevent double-show)
      const updatedStreak = getStreak();
      const hitMilestone = checkForMilestone(updatedStreak.current_streak);
      if (hitMilestone) {
        setMilestone(hitMilestone);
      }

      // 5. Request rating at the right moment (after positive session end)
      maybeRequestRating(after, updatedStreak.current_streak);

      // 6. Show distraction summary if any events were logged
      if (sessionIdRef.current !== null && eventIds) {
        try {
          const parsedIds: number[] = JSON.parse(eventIds);
          if (parsedIds.length > 0) {
            const events = getDistractionEventsForSession(sessionIdRef.current);
            const distractionCount = events.filter(e => e.self_reported === 'distraction').length;
            setDistractionSummary({ total: events.length, distractionCount });
          }
        } catch (e) {
          // ignore — summary is non-critical
        }
      }
    } catch (error) {
      console.error('[StudyMap] Failed to save session:', error);
    }
  }, []);

  useEffect(() => {
    if (!milestone || reduceMotion) return;
    Animated.sequence([
      Animated.timing(emojiScale, { toValue: 1.3, duration: 200, useNativeDriver: true }),
      Animated.timing(emojiScale, { toValue: 1.0, duration: 200, useNativeDriver: true }),
    ]).start();
  }, [milestone]);

  function handleDone() {
    if (note.trim().length > 0 && sessionIdRef.current !== null) {
      try {
        updateSessionNote(sessionIdRef.current, note.trim());
      } catch (error) {
        console.error('[StudyMap] Failed to save note:', error);
      }
    }
    router.replace("/");
  }

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark-circle" size={48} color={COLORS.success} />
        </View>
        <Text style={styles.title}>Session complete</Text>

        <View style={styles.subjectRow}>
          <View style={[styles.dot, { backgroundColor: subjectColor || COLORS.primary }]} />
          <Text style={styles.subjectName}>{subjectName}</Text>
        </View>

        <Text style={styles.duration}>{formatDuration(seconds)} studied</Text>
        <Text style={styles.motivation}>{getMotivationalMessage(seconds, readinessPercent)}</Text>
      </View>

      <View style={styles.readinessSection}>
        <ReadinessBar percent={readinessPercent} prevPercent={prevReadinessPercent} animated />
      </View>

      {distractionSummary && distractionSummary.total > 0 && (
        <View style={styles.distractionSummary}>
          <Text style={styles.distractionSummaryText}>
            {distractionSummary.distractionCount === 0
              ? `You left the app ${distractionSummary.total} time${distractionSummary.total > 1 ? 's' : ''}, but stayed on track.`
              : `You got distracted ${distractionSummary.distractionCount} time${distractionSummary.distractionCount > 1 ? 's' : ''} this session. That's honest — and honesty is how you improve.`}
          </Text>
        </View>
      )}

      <Text style={styles.noteLabel}>What did you cover?</Text>
      <TextInput
        style={styles.noteInput}
        placeholder="Summarise what you covered in your own words…"
        placeholderTextColor={COLORS.textHint}
        value={note}
        onChangeText={setNote}
        multiline
        numberOfLines={3}
        textAlignVertical="top"
      />

      <Pressable style={styles.doneButton} onPress={handleDone}>
        <Text style={styles.doneButtonText}>Done</Text>
      </Pressable>

      {milestone && (
        <Modal visible transparent animationType="fade">
          <View style={[styles.modalBackdrop, { backgroundColor: (subjectColor || COLORS.primary) + '1A' }]}>
            <View style={styles.modalCard}>
              <Animated.Text style={[styles.modalEmoji, { transform: [{ scale: emojiScale }] }]}>
                {milestone.emoji}
              </Animated.Text>
              <Text style={styles.modalTitle}>{milestone.title}</Text>
              <Text style={styles.modalMessage}>{milestone.message}</Text>
              <Pressable style={styles.modalButton} onPress={() => setMilestone(null)}>
                <Text style={styles.modalButtonText}>Keep it going →</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
  },
  center: {
    alignItems: 'center',
    marginTop: SPACING.xl,
    marginBottom: SPACING.lg,
  },
  successIcon: {
    marginBottom: SPACING.sm,
  },
  title: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  subjectName: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  duration: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  motivation: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  readinessSection: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  noteLabel: {
    fontSize: FONT_SIZE.base,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  noteInput: {
    minHeight: 80,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  doneButton: {
    minHeight: 56,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  modalEmoji: {
    fontSize: 72,
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  modalMessage: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  modalButton: {
    minHeight: 48,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
  },
  distractionSummary: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  distractionSummaryText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
});
