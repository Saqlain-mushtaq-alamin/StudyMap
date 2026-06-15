import { useState, useEffect, useRef } from 'react';
import { View, Text, Pressable, StyleSheet, AccessibilityInfo } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { SCIENCE } from '../constants/science';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import type { PomodoroState } from '../types';

interface PomodoroTimerProps {
  onStudyPhaseEnd: (studySeconds: number) => void;
  onPhaseChange?: (phase: PomodoroState['phase']) => void;
}

const RING_SIZE = 240;
const RING_STROKE = 12;
const RADIUS = (RING_SIZE - RING_STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const PHASE_LABELS: Record<PomodoroState['phase'], string> = {
  study: 'FOCUS',
  short_break: 'SHORT BREAK',
  long_break: 'LONG BREAK',
};

const PHASE_COLORS: Record<PomodoroState['phase'], string> = {
  study: COLORS.primary,
  short_break: COLORS.restDayText,
  long_break: '#534AB7',
};

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PomodoroTimer({ onStudyPhaseEnd, onPhaseChange }: PomodoroTimerProps) {
  const [state, setState] = useState<PomodoroState>({
    phase: 'study',
    pomodoroCount: 0,
    phaseSeconds: 0,
    phaseDurationSeconds: SCIENCE.POMODORO.STUDY_SECONDS,
  });

  const startTimeRef = useRef(Date.now());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    startPhase('study', 0);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  function startPhase(phase: PomodoroState['phase'], pomodoroCount: number) {
    if (intervalRef.current) clearInterval(intervalRef.current);
    startTimeRef.current = Date.now();

    const duration =
      phase === 'study'
        ? SCIENCE.POMODORO.STUDY_SECONDS
        : phase === 'long_break'
        ? SCIENCE.POMODORO.LONG_BREAK_SECONDS
        : SCIENCE.POMODORO.SHORT_BREAK_SECONDS;

    const next: PomodoroState = { phase, phaseSeconds: 0, phaseDurationSeconds: duration, pomodoroCount };
    setState(next);
    onPhaseChange?.(phase);

    intervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);

      if (elapsed >= duration) {
        if (intervalRef.current) clearInterval(intervalRef.current);
        handlePhaseComplete(phase, pomodoroCount);
        return;
      }
      setState((prev) => ({ ...prev, phaseSeconds: elapsed }));
    }, 500);
  }

  function handlePhaseComplete(completedPhase: PomodoroState['phase'], currentCount: number) {
    if (completedPhase === 'study') {
      const newCount = currentCount + 1;
      onStudyPhaseEnd(SCIENCE.POMODORO.STUDY_SECONDS);

      const nextPhase: PomodoroState['phase'] =
        newCount % SCIENCE.POMODORO.LONG_BREAK_AFTER === 0 ? 'long_break' : 'short_break';

      startPhase(nextPhase, newCount);
    } else {
      // Break complete — auto-start next study phase.
      // Reset count after long break.
      const nextCount = completedPhase === 'long_break' ? 0 : currentCount;
      startPhase('study', nextCount);
    }
  }

  function handleSkipBreak() {
    if (state.phase !== 'study') {
      startPhase('study', state.pomodoroCount);
    }
  }

  const remaining = state.phaseDurationSeconds - state.phaseSeconds;
  const progress = state.phaseSeconds / state.phaseDurationSeconds;
  const phaseColor = PHASE_COLORS[state.phase];
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);

  return (
    <View style={styles.container}>
      <View style={{ width: RING_SIZE, height: RING_SIZE }}>
        <Svg width={RING_SIZE} height={RING_SIZE}>
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={COLORS.border}
            strokeWidth={RING_STROKE}
            fill="none"
          />
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            stroke={phaseColor}
            strokeWidth={RING_STROKE}
            fill="none"
            strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            rotation="-90"
            originX={RING_SIZE / 2}
            originY={RING_SIZE / 2}
          />
        </Svg>
        <View style={styles.ringCenter}>
          <Text style={[styles.phaseLabel, { color: phaseColor }]}>{PHASE_LABELS[state.phase]}</Text>
          <Text style={styles.timeText}>{formatTime(remaining)}</Text>
        </View>
      </View>

      <View style={styles.dotsRow}>
        {Array.from({ length: SCIENCE.POMODORO.LONG_BREAK_AFTER }, (_, i) => {
          const dotIndex = i + 1;
          const completed =
            state.phase === 'study'
              ? dotIndex <= state.pomodoroCount
              : dotIndex <= state.pomodoroCount;
          return (
            <View
              key={i}
              style={[
                styles.dot,
                completed ? { backgroundColor: phaseColor } : { backgroundColor: COLORS.border },
              ]}
            />
          );
        })}
      </View>

      {state.phase !== 'study' && (
        <Pressable style={styles.skipButton} onPress={handleSkipBreak}>
          <Text style={styles.skipButtonText}>Skip break</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phaseLabel: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: SPACING.xs,
  },
  timeText: {
    fontSize: FONT_SIZE.timer,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  dotsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  skipButton: {
    marginTop: SPACING.lg,
    minHeight: 44,
    paddingHorizontal: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipButtonText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
});
