import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Pressable,
  FlatList,
  TextInput,
  Modal,
  Platform,
  ActionSheetIOS,
} from 'react-native';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import {
  getSubjectById,
  getSessionsForSubject,
  getTotalSecondsForSubject,
  deleteSubject,
  updateSubjectName,
  updateSubjectExamDate,
  updateSubjectDifficulty,
  getActiveSubjects,
} from '../../db/queries';
import { calcReadiness } from '../../utils/readiness';
import { buildDailyPlan } from '../../utils/planner';
import { ReadinessBar } from '../../components/ReadinessBar';
import type { Subject, Session, Difficulty } from '../../types';

function formatTotal(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatSessionDate(isoString: string): string {
  const date = new Date(isoString);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const dateOnly = new Date(date);
  dateOnly.setHours(0, 0, 0, 0);

  if (dateOnly.getTime() === today.getTime()) return 'Today';
  if (dateOnly.getTime() === yesterday.getTime()) return 'Yesterday';

  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

const DIFFICULTIES: { key: Difficulty; label: string; color: string }[] = [
  { key: 'easy', label: 'Easy', color: '#639922' },
  { key: 'medium', label: 'Medium', color: '#BA7517' },
  { key: 'hard', label: 'Hard', color: '#A32D2D' },
];

export default function SubjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [readiness, setReadiness] = useState(0);
  const [recommendedToday, setRecommendedToday] = useState(0);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [tooltipOpen, setTooltipOpen] = useState(false);

  // Edit modal state
  const [editField, setEditField] = useState<'name' | 'date' | 'difficulty' | null>(null);
  const [editName, setEditName] = useState('');
  const [editDate, setEditDate] = useState<Date>(new Date());
  const [editDifficulty, setEditDifficulty] = useState<Difficulty>('medium');
  const [editError, setEditError] = useState<string | null>(null);

  const load = useCallback(() => {
    const subjectIdNum = parseInt(id, 10);
    if (isNaN(subjectIdNum)) {
      console.error('[StudyMap] Invalid subjectId param:', id);
      router.back();
      return;
    }
    const s = getSubjectById(subjectIdNum);
    if (!s) {
      router.back();
      return;
    }
    setSubject(s);
    setSessions(getSessionsForSubject(subjectIdNum));
    setTotalSeconds(getTotalSecondsForSubject(subjectIdNum));
    setReadiness(calcReadiness(s));

    const plan = buildDailyPlan(getActiveSubjects());
    const planned = plan.find((p) => p.id === subjectIdNum);
    setRecommendedToday(planned?.recommended_minutes ?? 0);
  }, [id]);

  useFocusEffect(load);

  if (!subject) return null;

  const examDate = new Date(subject.exam_date);
  examDate.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  const daysLabel = days <= 0 ? 'Exam today' : days === 1 ? 'Exam tomorrow' : `Exam in ${days} days`;

  function toggleExpanded(sessionId: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(sessionId)) next.delete(sessionId);
      else next.add(sessionId);
      return next;
    });
  }

  function handleDelete() {
    Alert.alert(
      `Delete ${subject!.name}?`,
      'All study sessions for this subject will also be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSubject(subject!.id);
            router.replace('/(tabs)/exams');
          },
        },
      ]
    );
  }

  function openOptionsMenu() {
    const options = ['Edit subject name', 'Change exam date', 'Change difficulty', 'Delete subject', 'Cancel'];
    const destructiveIndex = 3;
    const cancelIndex = 4;

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, destructiveButtonIndex: destructiveIndex, cancelButtonIndex: cancelIndex },
        (index) => handleMenuSelect(index)
      );
    } else {
      Alert.alert('Subject options', undefined, [
        { text: options[0], onPress: () => handleMenuSelect(0) },
        { text: options[1], onPress: () => handleMenuSelect(1) },
        { text: options[2], onPress: () => handleMenuSelect(2) },
        { text: options[3], style: 'destructive', onPress: () => handleMenuSelect(3) },
        { text: options[4], style: 'cancel' },
      ]);
    }
  }

  function handleMenuSelect(index: number) {
    if (index === 0) {
      setEditName(subject!.name);
      setEditError(null);
      setEditField('name');
    } else if (index === 1) {
      setEditDate(new Date(subject!.exam_date));
      setEditError(null);
      setEditField('date');
    } else if (index === 2) {
      setEditDifficulty(subject!.difficulty);
      setEditField('difficulty');
    } else if (index === 3) {
      handleDelete();
    }
  }

  function saveEditName() {
    const trimmed = editName.trim();
    if (trimmed.length < 2) {
      setEditError('Name must be at least 2 characters');
      return;
    }
    if (trimmed.length > 60) {
      setEditError('Name must be under 60 characters');
      return;
    }
    updateSubjectName(subject!.id, trimmed);
    setEditField(null);
    load();
  }

  function saveEditDate(date: Date) {
    const cutoff = new Date();
    cutoff.setHours(0, 0, 0, 0);
    if (date < cutoff) {
      setEditError('Exam date cannot be in the past');
      return;
    }
    const iso = date.toISOString().split('T')[0];
    updateSubjectExamDate(subject!.id, iso);
    setEditField(null);
    load();
  }

  function saveEditDifficulty(diff: Difficulty) {
    updateSubjectDifficulty(subject!.id, diff);
    setEditField(null);
    load();
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={[styles.dot, { backgroundColor: subject.color }]} />
          <Text style={styles.title}>{subject.name}</Text>
        </View>
        <Pressable onPress={openOptionsMenu} accessibilityLabel="Subject options" style={styles.optionsButton}>
          <Ionicons name="ellipsis-vertical" size={20} color={COLORS.textSecondary} />
        </Pressable>
      </View>
      <Text style={styles.meta}>
        {subject.difficulty.charAt(0).toUpperCase() + subject.difficulty.slice(1)} · {daysLabel}
      </Text>

      <View style={styles.readinessBlock}>
        <ReadinessBar percent={readiness} animated={false} />
        <Pressable onPress={() => setTooltipOpen(!tooltipOpen)}>
          <Text style={styles.tooltipToggle}>
            Why does this number change? {tooltipOpen ? '▲' : '▼'}
          </Text>
        </Pressable>
        {tooltipOpen && (
          <Text style={styles.tooltipBody}>
            Your readiness is based on how recently you studied, not just total time. Sessions
            from over two weeks ago carry less weight — your brain naturally forgets without
            review. Keep studying to maintain your score.
          </Text>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statBlock}>
          <Text style={styles.statValue}>{formatTotal(totalSeconds)}</Text>
          <Text style={styles.statLabel}>Total studied</Text>
        </View>
        <View style={styles.statBlock}>
          <Text style={styles.statValue}>{recommendedToday > 0 ? `${recommendedToday} min` : '—'}</Text>
          <Text style={styles.statLabel}>Recommended today</Text>
        </View>
      </View>

      <FlatList
        style={styles.list}
        data={sessions}
        keyExtractor={(item) => String(item.id)}
        ListHeaderComponent={
          <Text style={styles.sectionTitle}>Study sessions ({sessions.length})</Text>
        }
        renderItem={({ item }) => {
          const isExpanded = expandedIds.has(item.id);
          const minutes = Math.round(item.duration_seconds / 60);
          return (
            <Pressable style={styles.sessionRow} onPress={() => toggleExpanded(item.id)}>
              <View style={styles.sessionHeaderRow}>
                <Ionicons name={isExpanded ? 'chevron-down' : 'chevron-forward'} size={16} color={COLORS.textSecondary} />
                <Text style={styles.sessionDate}>{formatSessionDate(item.studied_at)}</Text>
                <Text style={styles.sessionDuration}>{minutes} min</Text>
              </View>
              {isExpanded && (
                item.note ? (
                  <Text style={styles.sessionNote}>"{item.note}"</Text>
                ) : (
                  <Text style={styles.sessionNoteEmpty}>No note added</Text>
                )
              )}
            </Pressable>
          );
        }}
        ListFooterComponent={
          <Pressable style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteText}>Delete Subject</Text>
          </Pressable>
        }
      />

      {/* Edit Name Modal */}
      <Modal visible={editField === 'name'} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit subject name</Text>
            <TextInput
              style={styles.modalInput}
              value={editName}
              onChangeText={setEditName}
              maxLength={60}
              autoFocus
            />
            {editError && <Text style={styles.modalError}>{editError}</Text>}
            <View style={styles.modalButtonRow}>
              <Pressable style={styles.modalCancelButton} onPress={() => setEditField(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveButton} onPress={saveEditName}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Date Modal */}
      <Modal visible={editField === 'date'} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change exam date</Text>
            <DateTimePicker
              value={editDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={(_, selectedDate) => {
                if (selectedDate) {
                  setEditDate(selectedDate);
                  setEditError(null);
                }
              }}
            />
            {editError && <Text style={styles.modalError}>{editError}</Text>}
            <View style={styles.modalButtonRow}>
              <Pressable style={styles.modalCancelButton} onPress={() => setEditField(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveButton} onPress={() => saveEditDate(editDate)}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Difficulty Modal */}
      <Modal visible={editField === 'difficulty'} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Change difficulty</Text>
            <View style={styles.difficultyRow}>
              {DIFFICULTIES.map((d) => (
                <Pressable
                  key={d.key}
                  style={[
                    styles.difficultyButton,
                    editDifficulty === d.key && { backgroundColor: d.color + '33', borderColor: d.color },
                  ]}
                  onPress={() => setEditDifficulty(d.key)}
                >
                  <Text
                    style={[
                      styles.difficultyText,
                      editDifficulty === d.key && { color: d.color, fontWeight: '700' },
                    ]}
                  >
                    {d.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalButtonRow}>
              <Pressable style={styles.modalCancelButton} onPress={() => setEditField(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveButton} onPress={() => saveEditDifficulty(editDifficulty)}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: SPACING.lg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: SPACING.sm,
  },
  dot: { width: 14, height: 14, borderRadius: BORDER_RADIUS.full },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '700', color: COLORS.textPrimary, flexShrink: 1 },
  optionsButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  meta: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: SPACING.xs, marginBottom: SPACING.md },
  readinessBlock: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    marginBottom: SPACING.md,
  },
  tooltipToggle: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: SPACING.sm,
  },
  tooltipBody: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    lineHeight: 20,
    marginTop: SPACING.xs,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  statBlock: { alignItems: 'flex-start' },
  statValue: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: COLORS.textPrimary },
  statLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary },
  list: { flex: 1 },
  sectionTitle: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  sessionRow: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  sessionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sessionDate: { fontSize: FONT_SIZE.base, fontWeight: '600', color: COLORS.textPrimary, flex: 1 },
  sessionDuration: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  sessionNote: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
    paddingLeft: SPACING.lg,
    lineHeight: 20,
  },
  sessionNoteEmpty: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textHint,
    marginTop: SPACING.sm,
    paddingLeft: SPACING.lg,
  },
  deleteButton: {
    marginTop: SPACING.lg,
    marginBottom: SPACING.xl,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { color: '#FFFFFF', fontWeight: '700', fontSize: FONT_SIZE.base },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    width: '100%',
    maxWidth: 360,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  modalInput: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
  modalError: {
    color: COLORS.danger,
    fontSize: FONT_SIZE.sm,
    marginTop: SPACING.sm,
  },
  modalButtonRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
  },
  modalCancelButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { fontSize: FONT_SIZE.base, color: COLORS.textPrimary, fontWeight: '600' },
  modalSaveButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: { fontSize: FONT_SIZE.base, color: '#FFFFFF', fontWeight: '700' },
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
  difficultyText: { fontSize: FONT_SIZE.base, color: COLORS.textPrimary },
});
