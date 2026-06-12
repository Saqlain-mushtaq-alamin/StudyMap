import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, Alert, Pressable, FlatList } from 'react-native';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../../constants/theme';
import { getSubjectById, getSessionsForSubject, getTotalSecondsForSubject, deleteSubject } from '../../db/queries';
import type { Subject, Session } from '../../types';

function formatHours(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function SubjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [totalSeconds, setTotalSeconds] = useState(0);

  useFocusEffect(
    useCallback(() => {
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
    }, [id])
  );

  if (!subject) return null;

  const examDate = new Date(subject.exam_date);
  examDate.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((examDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  function handleDelete() {
    Alert.alert(
      `Delete ${subject!.name}?`,
      'All study sessions for this subject will also be deleted. This cannot be undone.',
      [
        { text: 'Cancel', style: 'default' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteSubject(subject!.id);
            router.back();
          },
        },
      ]
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={{ padding: SPACING.lg }}
      data={sessions}
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={
        <View>
          <View style={styles.headerRow}>
            <View style={[styles.dot, { backgroundColor: subject.color }]} />
            <Text style={styles.title}>{subject.name}</Text>
          </View>
          <Text style={styles.difficulty}>{subject.difficulty.toUpperCase()}</Text>

          <Text style={styles.countdown}>
            {days <= 0 ? 'Exam is today' : `Exam in ${days} day${days === 1 ? '' : 's'}`}
          </Text>

          <View style={styles.readinessRow}>
            <Text style={styles.label}>Exam readiness</Text>
            <Text style={styles.label}>—%</Text>
          </View>

          <Text style={styles.label}>Total studied: {formatHours(totalSeconds)}</Text>

          <Text style={[styles.label, { marginTop: SPACING.lg }]}>Sessions</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.sessionRow}>
          <Text style={styles.sessionDate}>{item.studied_at}</Text>
          <Text style={styles.sessionDuration}>{Math.round(item.duration_seconds / 60)} min</Text>
          {item.note && <Text style={styles.sessionNote} numberOfLines={2}>{item.note}</Text>}
        </View>
      )}
      ListFooterComponent={
        <Pressable style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.deleteText}>Delete Subject</Text>
        </Pressable>
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs },
  dot: { width: 14, height: 14, borderRadius: BORDER_RADIUS.full, marginRight: SPACING.sm },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '700', color: COLORS.textPrimary },
  difficulty: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary, marginBottom: SPACING.md },
  countdown: { fontSize: FONT_SIZE.lg, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.md },
  readinessRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.sm },
  label: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  sessionRow: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.sm,
  },
  sessionDate: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  sessionDuration: { fontSize: FONT_SIZE.base, fontWeight: '600', color: COLORS.textPrimary },
  sessionNote: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: SPACING.xs },
  deleteButton: {
    marginTop: SPACING.xl,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: { color: '#FFFFFF', fontWeight: '700', fontSize: FONT_SIZE.base },
});
