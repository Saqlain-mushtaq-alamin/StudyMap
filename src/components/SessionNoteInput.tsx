import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';

interface SessionNoteInputProps {
  onNoteChange: (note: string) => void;
  onSkip: () => void;
  subjectName: string;
}

const MAX_CHARS = 500;

export function SessionNoteInput({ onNoteChange, onSkip, subjectName }: SessionNoteInputProps) {
  const [note, setNote] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [expanded, setExpanded] = useState(false);

  function handleChange(text: string) {
    if (text.length > MAX_CHARS) return;
    setNote(text);
    onNoteChange(text);
  }

  function handleSkip() {
    setNote('');
    onSkip();
  }

  const charCount = note.length;

  return (
    <View>
      <Text style={styles.promptLine1}>Without looking at your notes —</Text>
      <Text style={styles.promptLine2}>
        What are the most important things you covered in {subjectName}?
      </Text>

      <Pressable onPress={() => setExpanded(!expanded)} style={styles.calloutToggle}>
        <Text style={styles.calloutToggleText}>Why write it down? {expanded ? '▲' : '▼'}</Text>
      </Pressable>
      {expanded && (
        <Text style={styles.calloutBody}>
          Writing what you remember — without looking — is called retrieval practice. Research
          shows it produces 50% better retention after one week compared to re-reading notes.
          This 2-minute step is worth more than an extra 30 minutes of passive review.
        </Text>
      )}

      <TextInput
        value={note}
        onChangeText={handleChange}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder="Write what you remember…"
        placeholderTextColor={COLORS.textHint}
        multiline
        maxLength={MAX_CHARS}
        returnKeyType="done"
        blurOnSubmit
        textAlignVertical="top"
        style={[styles.input, isFocused && styles.inputFocused]}
        accessibilityLabel="Session note — write what you remember from this study session"
      />

      <View style={styles.bottomRow}>
        <Pressable onPress={handleSkip}>
          <Text style={styles.skipText}>Skip — I'll recall it mentally</Text>
        </Pressable>
        <Text style={[styles.charCount, charCount > MAX_CHARS * 0.9 && styles.charCountWarning]}>
          {charCount}/{MAX_CHARS}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  promptLine1: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  promptLine2: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  calloutToggle: {
    marginBottom: SPACING.sm,
  },
  calloutToggleText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontWeight: '600',
  },
  calloutBody: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginBottom: SPACING.sm,
  },
  input: {
    minHeight: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
  inputFocused: {
    borderColor: COLORS.primary,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs,
  },
  skipText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  charCount: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textHint,
  },
  charCountWarning: {
    color: COLORS.warning,
  },
});
