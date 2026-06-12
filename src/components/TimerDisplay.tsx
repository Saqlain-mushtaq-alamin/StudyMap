import { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import { COLORS, FONT_SIZE } from '../constants/theme';

interface TimerDisplayProps {
  seconds: number;
  pulse?: boolean; // true at Pomodoro cue moment
}

export function TimerDisplay({ seconds, pulse }: TimerDisplayProps) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!pulse) return;

    const sequence = Animated.sequence([
      Animated.timing(scale, { toValue: 1.03, duration: 400, useNativeDriver: true }),
      Animated.timing(scale, { toValue: 1.0, duration: 400, useNativeDriver: true }),
    ]);

    const loop = Animated.loop(sequence, { iterations: 3 });
    loop.start();

    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.Text style={[styles.timer, { transform: [{ scale }] }]}>
      {display}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  timer: {
    fontSize: FONT_SIZE.timer,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
});
