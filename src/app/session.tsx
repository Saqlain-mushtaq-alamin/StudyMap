import { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Alert, Animated } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { SCIENCE } from '../constants/science';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { TimerDisplay } from '../components/TimerDisplay';
import { PomodoroTimer } from '../components/PomodoroTimer';
import { FocusGuardPrompt } from '../components/FocusGuardPrompt';
import { getPomodoroEnabled, attachDistractionEventsToSession } from '../db/queries';
import { useFocusGuard } from '../hooks/useFocusGuard';
import type { PomodoroState } from '../types';

const MIN_SESSION_SECONDS = 60;

const PHASE_BACKGROUNDS: Record<PomodoroState['phase'], string> = {
  study: COLORS.pomodoroStudy,
  short_break: COLORS.pomodoroBreak,
  long_break: COLORS.pomodoroLongBreak,
};

export default function SessionScreen() {
  const router = useRouter();
  const { subjectId, subjectName, subjectColor, recommendedMinutes } = useLocalSearchParams<{
    subjectId: string;
    subjectName: string;
    subjectColor: string;
    recommendedMinutes: string;
  }>();

  const [seconds, setSeconds] = useState(0);
  const [showPomodoroCue, setShowPomodoroCue] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef(Date.now());
  const cueAnim = useRef(new Animated.Value(0)).current;

  const pomodoroEnabled = useRef(getPomodoroEnabled()).current;
  const [pomodoroTotalSeconds, setPomodoroTotalSeconds] = useState(0);
  const [pomodoroPhase, setPomodoroPhase] = useState<PomodoroState['phase']>('study');

  const { pendingPrompt, dismissPrompt, allEventIds } = useFocusGuard();

  useEffect(() => {
    activateKeepAwakeAsync();

    if (pomodoroEnabled) {
      return () => {
        deactivateKeepAwake();
      };
    }

    intervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setSeconds(elapsed);

      if (elapsed >= SCIENCE.POMODORO_PULSE_AT_SECONDS) {
        setShowPomodoroCue((prev) => {
          if (!prev) {
            Animated.timing(cueAnim, {
              toValue: 1,
              duration: 300,
              useNativeDriver: true,
            }).start();
          }
          return true;
        });
      }
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      deactivateKeepAwake();
    };
  }, []);

  function dismissPomodoroCue() {
    Animated.timing(cueAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowPomodoroCue(false));
  }

  function handleStop() {
    if (intervalRef.current) clearInterval(intervalRef.current);
    deactivateKeepAwake();

    const finalSeconds = pomodoroEnabled ? pomodoroTotalSeconds : seconds;

    if (finalSeconds < MIN_SESSION_SECONDS) {
      Alert.alert(
        'Session too short',
        "Study sessions under 1 minute aren't saved.",
        [{ text: 'OK', onPress: () => router.back() }]
      );
      return;
    }

    router.replace({
      pathname: '/session-end',
      params: {
        subjectId,
        subjectName,
        subjectColor,
        durationSeconds: String(finalSeconds),
        recommendedMinutes,
        eventIds: allEventIds.length > 0 ? JSON.stringify(allEventIds) : undefined,
      },
    });
  }

  function handleCancel() {
    const elapsedSeconds = pomodoroEnabled ? pomodoroTotalSeconds : seconds;

    if (elapsedSeconds > MIN_SESSION_SECONDS) {
      const minutes = Math.floor(elapsedSeconds / 60);
      const secs = elapsedSeconds % 60;
      const display = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

      Alert.alert(
        'Abandon session?',
        `Your ${display} of study will not be saved.`,
        [
          { text: 'Keep studying', style: 'default' },
          {
            text: 'Yes, cancel',
            style: 'destructive',
            onPress: () => {
              if (intervalRef.current) clearInterval(intervalRef.current);
              deactivateKeepAwake();
              router.back();
            },
          },
        ]
      );
      return;
    }

    if (intervalRef.current) clearInterval(intervalRef.current);
    deactivateKeepAwake();
    router.back();
  }

  return (
    <View
      style={[
        styles.container,
        pomodoroEnabled && { backgroundColor: PHASE_BACKGROUNDS[pomodoroPhase] },
      ]}
    >
      <View style={styles.header}>
        <Pressable onPress={handleCancel} style={styles.cancelButton}>
          <Text style={styles.cancelText}>← Cancel</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <View style={styles.subjectRow}>
          <View style={[styles.dot, { backgroundColor: subjectColor || COLORS.primary }]} />
          <Text style={styles.subjectName}>{(subjectName || '').toUpperCase()}</Text>
        </View>

        {pomodoroEnabled ? (
          <PomodoroTimer
            onStudyPhaseEnd={(secs) => setPomodoroTotalSeconds((t) => t + secs)}
            onPhaseChange={(phase) => setPomodoroPhase(phase)}
          />
        ) : (
          <TimerDisplay seconds={seconds} pulse={showPomodoroCue} />
        )}

        {recommendedMinutes && (
          <Text style={styles.goal}>Goal: {recommendedMinutes} min</Text>
        )}
      </View>

      {!pomodoroEnabled && showPomodoroCue && (
        <Animated.View
          style={[
            styles.cueCard,
            {
              opacity: cueAnim,
              transform: [
                {
                  translateY: cueAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [40, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.cueTitle}>🧠 25 minutes reached</Text>
          <Text style={styles.cueBody}>Consider a 5-minute break.{'\n'}Your brain will thank you.</Text>
          <Pressable onPress={dismissPomodoroCue}>
            <Text style={styles.cueDismiss}>Dismiss</Text>
          </Pressable>
        </Animated.View>
      )}

      <Pressable style={styles.stopButton} onPress={handleStop}>
        <Text style={styles.stopButtonText}>■ Stop &amp; Save</Text>
      </Pressable>

      {pendingPrompt && (
        <FocusGuardPrompt
          durationSeconds={pendingPrompt.durationSeconds}
          onSelect={(reason) => dismissPrompt(reason)}
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingRight: SPACING.md,
  },
  cancelText: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: BORDER_RADIUS.full,
  },
  subjectName: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: 1,
  },
  goal: {
    marginTop: SPACING.lg,
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  cueCard: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    bottom: 110,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cueTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  cueBody: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  cueDismiss: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.primary,
    textAlign: 'right',
  },
  stopButton: {
    minHeight: 56,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  stopButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
  },
});
