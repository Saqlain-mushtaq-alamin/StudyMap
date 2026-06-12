import { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { addSession, updateSessionNote, getSubjectById } from '../db/queries';
import { calcReadiness } from '../utils/readiness';
import { updateStreakAfterSession } from '../utils/streak';
import { ReadinessBar } from '../components/ReadinessBar';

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
  const { subjectId, subjectName, subjectColor, durationSeconds } = useLocalSearchParams<{
    subjectId: string;
    subjectName: string;
    subjectColor: string;
    durationSeconds: string;
  }>();

  const [note, setNote] = useState('');
  const [readinessPercent, setReadinessPercent] = useState(0);
  const [prevReadinessPercent, setPrevReadinessPercent] = useState(0);
  const sessionIdRef = useRef<number | null>(null);
  const hasRunRef = useRef(false);

  const subjectIdNum = parseInt(subjectId, 10);
  const seconds = parseInt(durationSeconds, 10) || 0;

  useEffect(() => {
    if (hasRunRef.current) return;
    hasRunRef.current = true;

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

      // 2. Update streak
      updateStreakAfterSession();

      // 3. Calculate new readiness
      const after = calcReadiness(subject);
      setReadinessPercent(after);
    } catch (error) {
      console.error('[StudyMap] Failed to save session:', error);
    }
  }, []);

  function handleDone() {
    if (note.trim().length > 0 && sessionIdRef.current !== null) {
      try {
        updateSessionNote(sessionIdRef.current, note.trim());
      } catch (error) {
        console.error('[StudyMap] Failed to save note:', error);
      }
    }
    router.replace('/(tabs)/');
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
});
