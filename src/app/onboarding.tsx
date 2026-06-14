import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Animated,
  Platform,
  AccessibilityInfo,
} from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, ANIMATION } from '../constants/theme';
import { setAppState, setPref, addSubject, getAllSubjects } from '../db/queries';
import { scheduleDailyReminder } from '../utils/notifications';
import type { Difficulty } from '../types';

function validateSubject(name: string, examDate: Date | null): string | null {
  if (!name.trim()) return 'Subject name is required';
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (name.trim().length > 60) return 'Name must be under 60 characters';
  if (!examDate) return 'Exam date is required';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (examDate < today) return 'Exam date cannot be in the past';
  return null;
}

function getIntentionSentence(h: number, m: number): string {
  const period = h >= 12 ? 'PM' : 'AM';
  const displayHour = h > 12 ? h - 12 : h === 0 ? 12 : h;
  const displayMinute = String(m).padStart(2, '0');
  return `I'll study at ${displayHour}:${displayMinute} ${period} every day.`;
}

const DIFFICULTIES: { key: Difficulty; label: string; color: string }[] = [
  { key: 'easy', label: 'Easy', color: '#639922' },
  { key: 'medium', label: 'Medium', color: '#BA7517' },
  { key: 'hard', label: 'Hard', color: '#A32D2D' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [screen, setScreen] = useState(1);

  // Screen 3 state
  const [hour, setHour] = useState(19);
  const [minute, setMinute] = useState(0);

  // Screen 4 state
  const [name, setName] = useState('');
  const [examDate, setExamDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [error, setError] = useState<string | null>(null);
  const [skipScreen4, setSkipScreen4] = useState(false);

  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion).catch(() => {});
    // If subjects already exist (e.g. upgrade from MVP), skip Screen 4
    if (getAllSubjects().length > 0) setSkipScreen4(true);
  }, []);

  function goToScreen(n: number) {
    setScreen(n);
  }

  async function handleReminderSet() {
    setPref('reminder_hour', String(hour));
    setPref('reminder_minute', String(minute));
    setPref('reminder_enabled', 'true');
    try {
      await scheduleDailyReminder(hour, minute);
    } catch (err) {
      console.error('[StudyMap] Failed to schedule notification during onboarding:', err);
    }

    if (skipScreen4) {
      setAppState('has_completed_onboarding', '1');
      router.replace('/(tabs)/');
      return;
    }
    goToScreen(4);
  }

  function handleFirstSubject() {
    const err = validateSubject(name, examDate);
    if (err) {
      setError(err);
      return;
    }

    const isoDate = examDate!.toISOString().split('T')[0];
    addSubject(name.trim(), isoDate, difficulty);
    setAppState('has_completed_onboarding', '1');
    router.replace('/(tabs)/');
  }

  return (
    <View style={styles.container}>
      {screen === 1 && <WelcomeScreen onNext={() => goToScreen(2)} />}
      {screen === 2 && <HowItWorksScreen onNext={() => goToScreen(3)} reduceMotion={reduceMotion} />}
      {screen === 3 && (
        <IntentionScreen
          hour={hour}
          minute={minute}
          setHour={setHour}
          setMinute={setMinute}
          onNext={handleReminderSet}
        />
      )}
      {screen === 4 && (
        <FirstSubjectScreen
          name={name}
          setName={setName}
          examDate={examDate}
          setExamDate={setExamDate}
          showDatePicker={showDatePicker}
          setShowDatePicker={setShowDatePicker}
          difficulty={difficulty}
          setDifficulty={setDifficulty}
          error={error}
          onSubmit={handleFirstSubject}
        />
      )}
    </View>
  );
}

// ─── SCREEN 1 ───────────────────────────────────────────────────────────────

function WelcomeScreen({ onNext }: { onNext: () => void }) {
  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Text style={styles.logo}>📍</Text>
        <Text style={styles.headline}>Study smarter,{'\n'}not longer.</Text>
        <Text style={styles.body}>
          StudyMap builds your daily study plan automatically based on your exams. No guessing.
          No overwhelm.
        </Text>
      </View>
      <Pressable style={styles.primaryButton} onPress={onNext}>
        <Text style={styles.primaryButtonText}>Let's go →</Text>
      </Pressable>
    </View>
  );
}

// ─── SCREEN 2 ───────────────────────────────────────────────────────────────

function HowItWorksScreen({ onNext, reduceMotion }: { onNext: () => void; reduceMotion: boolean }) {
  const rows = [
    { emoji: '📅', text: 'Add your subjects and exam dates' },
    { emoji: '🧠', text: 'Get a science-backed daily plan' },
    { emoji: '✅', text: 'Study. Track. Get exam-ready.' },
  ];

  const anims = useRef(rows.map(() => new Animated.Value(reduceMotion ? 1 : 0))).current;

  useEffect(() => {
    if (reduceMotion) return;
    const animations = anims.map((val, i) =>
      Animated.timing(val, {
        toValue: 1,
        duration: ANIMATION.normal,
        delay: i * 150,
        useNativeDriver: true,
      })
    );
    Animated.stagger(0, animations).start();
  }, []);

  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Text style={styles.headline}>How it works</Text>
        <View style={{ marginTop: SPACING.lg, width: '100%' }}>
          {rows.map((row, i) => (
            <Animated.View
              key={i}
              style={[
                styles.howItWorksRow,
                {
                  opacity: anims[i],
                  transform: [
                    {
                      translateY: anims[i].interpolate({
                        inputRange: [0, 1],
                        outputRange: [12, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.howItWorksEmoji}>{row.emoji}</Text>
              <Text style={styles.howItWorksText}>{row.text}</Text>
            </Animated.View>
          ))}
        </View>
      </View>
      <Pressable style={styles.primaryButton} onPress={onNext}>
        <Text style={styles.primaryButtonText}>Sounds good →</Text>
      </Pressable>
    </View>
  );
}

// ─── SCREEN 3 ───────────────────────────────────────────────────────────────

interface IntentionScreenProps {
  hour: number;
  minute: number;
  setHour: (h: number) => void;
  setMinute: (m: number) => void;
  onNext: () => void;
}

function IntentionScreen({ hour, minute, setHour, setMinute, onNext }: IntentionScreenProps) {
  const pickerDate = new Date();
  pickerDate.setHours(hour, minute, 0, 0);

  const isLateNight = hour >= 22;

  return (
    <View style={styles.screen}>
      <View style={styles.center}>
        <Text style={styles.headline}>When do you usually{'\n'}have time to study?</Text>

        <DateTimePicker
          value={pickerDate}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(_, selectedDate) => {
            if (selectedDate) {
              setHour(selectedDate.getHours());
              setMinute(selectedDate.getMinutes());
            }
          }}
          style={{ marginVertical: SPACING.md }}
        />

        <Text style={styles.intentionSentence}>{getIntentionSentence(hour, minute)}</Text>

        {isLateNight && (
          <Text style={styles.lateNightWarning}>
            Late-night study reduces memory consolidation. Morning or evening works best.
          </Text>
        )}

        <Text style={styles.smallNote}>
          We'll remind you at this time. You can change it anytime in Settings.
        </Text>
      </View>
      <Pressable style={styles.primaryButton} onPress={onNext}>
        <Text style={styles.primaryButtonText}>Set my reminder →</Text>
      </Pressable>
    </View>
  );
}

// ─── SCREEN 4 ───────────────────────────────────────────────────────────────

interface FirstSubjectScreenProps {
  name: string;
  setName: (s: string) => void;
  examDate: Date | null;
  setExamDate: (d: Date | null) => void;
  showDatePicker: boolean;
  setShowDatePicker: (b: boolean) => void;
  difficulty: Difficulty;
  setDifficulty: (d: Difficulty) => void;
  error: string | null;
  onSubmit: () => void;
}

function FirstSubjectScreen({
  name,
  setName,
  examDate,
  setExamDate,
  showDatePicker,
  setShowDatePicker,
  difficulty,
  setDifficulty,
  error,
  onSubmit,
}: FirstSubjectScreenProps) {
  return (
    <View style={styles.screen}>
      <View style={{ flex: 1 }}>
        <Text style={styles.headline}>Let's add your{'\n'}first exam.</Text>
        <Text style={styles.body}>What subject do you have coming up?</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Biology, Calculus, History"
          placeholderTextColor={COLORS.textHint}
          value={name}
          onChangeText={setName}
          maxLength={60}
          autoFocus
        />

        <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
          <Text style={{ color: examDate ? COLORS.textPrimary : COLORS.textHint }}>
            {examDate ? examDate.toISOString().split('T')[0] : 'Select exam date'}
          </Text>
        </Pressable>
        {showDatePicker && (
          <DateTimePicker
            value={examDate ?? new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'inline' : 'default'}
            onChange={(_, selectedDate) => {
              setShowDatePicker(false);
              if (selectedDate) setExamDate(selectedDate);
            }}
          />
        )}

        <View style={styles.difficultyRow}>
          {DIFFICULTIES.map((d) => (
            <Pressable
              key={d.key}
              style={[
                styles.difficultyButton,
                difficulty === d.key && { backgroundColor: d.color + '33', borderColor: d.color },
              ]}
              onPress={() => setDifficulty(d.key)}
            >
              <Text
                style={[
                  styles.difficultyText,
                  difficulty === d.key && { color: d.color, fontWeight: '700' },
                ]}
              >
                {d.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {error && <Text style={styles.error}>{error}</Text>}
      </View>

      <Pressable style={styles.primaryButton} onPress={onSubmit}>
        <Text style={styles.primaryButtonText}>Done — show me my plan</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.onboardingBackground,
  },
  screen: {
    flex: 1,
    padding: SPACING.lg,
    paddingTop: SPACING.xl * 2,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    fontSize: 64,
    marginBottom: SPACING.lg,
  },
  headline: {
    fontSize: FONT_SIZE.xl + 6,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  body: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.md,
  },
  primaryButton: {
    minHeight: 56,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
  },
  howItWorksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md,
  },
  howItWorksEmoji: {
    fontSize: 28,
  },
  howItWorksText: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
    fontWeight: '600',
    flexShrink: 1,
  },
  intentionSentence: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginVertical: SPACING.md,
  },
  lateNightWarning: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.warning,
    textAlign: 'center',
    marginBottom: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  smallNote: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    justifyContent: 'center',
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
    backgroundColor: COLORS.background,
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  difficultyButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  difficultyText: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
  error: {
    color: COLORS.danger,
    fontSize: FONT_SIZE.sm,
  },
});
