import { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { addSubject, getActiveSubjectCount } from '../db/queries';
import { usePremium } from '../hooks/usePremium';
import { FREE_SUBJECT_LIMIT } from '../constants/offerings';
import type { Difficulty } from '../types';

function checkSubjectLimit(isPremium: boolean): 'allowed' | 'at_limit' | 'over_limit' {
  if (isPremium) return 'allowed';
  const count = getActiveSubjectCount();
  if (count < FREE_SUBJECT_LIMIT)   return 'allowed';
  if (count === FREE_SUBJECT_LIMIT) return 'at_limit';
  return 'over_limit';
}

function validateSubject(name: string, examDate: Date | null): string | null {
  if (!name.trim()) return 'Subject name is required';
  if (name.trim().length < 2) return 'Name must be at least 2 characters';
  if (name.trim().length > 60) return 'Name must be under 60 characters';
  if (!examDate) return 'Exam date is required';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (examDate < today) return 'Exam date cannot be in the past';
  const maxDate = new Date();
  maxDate.setFullYear(maxDate.getFullYear() + 2);
  if (examDate > maxDate) return 'Exam date is too far in the future';
  return null;
}

const DIFFICULTIES: { key: Difficulty; label: string; color: string }[] = [
  { key: 'easy', label: 'Easy', color: '#639922' },
  { key: 'medium', label: 'Medium', color: '#BA7517' },
  { key: 'hard', label: 'Hard', color: '#A32D2D' },
];

export default function AddSubjectScreen() {
  const router = useRouter();
  const { isPremium } = usePremium();
  const [name, setName] = useState('');
  const [examDate, setExamDate] = useState<Date | null>(null);
  const [showPicker, setShowPicker] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [error, setError] = useState<string | null>(null);

  // Gate check — redirect to paywall if free user is at their subject limit.
  // Uses router.replace (not push) to prevent Back → infinite redirect loop.
  useEffect(() => {
    const status = checkSubjectLimit(isPremium);
    if (status !== 'allowed') {
      router.replace({
        pathname: '/paywall',
        params: { trigger: 'subject_limit' },
      });
    }
  }, [isPremium]);

  const canSave = name.trim().length >= 2 && examDate !== null;

  function handleSave() {
    const err = validateSubject(name, examDate);
    if (err) {
      setError(err);
      return;
    }
    const isoDate = examDate!.toISOString().split('T')[0];
    addSubject(name.trim(), isoDate, difficulty);
    router.back();
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Subject name</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Biology, Calculus, History"
        placeholderTextColor={COLORS.textHint}
        value={name}
        onChangeText={setName}
        maxLength={60}
      />

      <Text style={styles.label}>Exam date</Text>
      <Pressable style={styles.input} onPress={() => setShowPicker(true)}>
        <Text style={{ color: examDate ? COLORS.textPrimary : COLORS.textHint }}>
          {examDate ? examDate.toISOString().split('T')[0] : 'Select a date'}
        </Text>
      </Pressable>
      {showPicker && (
        <DateTimePicker
          value={examDate ?? new Date()}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          onChange={(_, selectedDate) => {
            setShowPicker(false);
            if (selectedDate) setExamDate(selectedDate);
          }}
        />
      )}

      <Text style={styles.label}>Difficulty</Text>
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

      <Pressable
        style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
        disabled={!canSave}
        onPress={handleSave}
      >
        <Text style={styles.saveButtonText}>Save</Text>
      </Pressable>

      <Pressable onPress={() => router.back()}>
        <Text style={styles.cancel}>Cancel</Text>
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
  label: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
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
  },
  difficultyRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  difficultyButton: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  difficultyText: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
  error: {
    color: COLORS.danger,
    marginTop: SPACING.md,
    fontSize: FONT_SIZE.sm,
  },
  saveButton: {
    marginTop: SPACING.xl,
    backgroundColor: COLORS.primary,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: COLORS.border,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
  },
  cancel: {
    marginTop: SPACING.md,
    textAlign: 'center',
    color: COLORS.textSecondary,
    fontSize: FONT_SIZE.base,
  },
});
