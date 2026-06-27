// app/archive.tsx — 🆕 New file
// Premium-only exam archive. View past exam cycles, their subjects and total study time.

import { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  Modal,
  TextInput,
  ScrollView,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import {
  getAllCycles,
  createCycle,
  archiveSubjectIntoCycle,
  deleteSubject,
  getArchivedSubjectsForCycle,
  deleteCycle,
  getActiveSubjects,
} from '../db/queries';
import { usePremium } from '../hooks/usePremium';
import type { ExamCycle } from '../types';

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString(undefined, {
    year: 'month', month: 'short', day: 'numeric',
  });
}

export default function ArchiveScreen() {
  const router = useRouter();
  const { isPremium, isLoading } = usePremium();

  const [cycles, setCycles] = useState<ExamCycle[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [expandedSubjects, setExpandedSubjects] = useState<any[]>([]);

  // New cycle modal
  const [showNewCycleModal, setShowNewCycleModal] = useState(false);
  const [cycleName, setCycleName] = useState('');
  const [cycleNameError, setCycleNameError] = useState<string | null>(null);

  // Archive existing subject modal
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [pendingCycleId, setPendingCycleId] = useState<number | null>(null);

  const load = useCallback(() => {
    setCycles(getAllCycles());
  }, []);

  useFocusEffect(load);

  // Gate — redirect free users to paywall
  if (!isLoading && !isPremium) {
    return (
      <View style={styles.gate}>
        <Text style={styles.gateEmoji}>🗂️</Text>
        <Text style={styles.gateTitle}>Exam Archive</Text>
        <Text style={styles.gateBody}>
          Archive past exam cycles and keep a permanent record of every hour you've studied.
          Available with StudyMap Premium.
        </Text>
        <Pressable
          style={styles.gateButton}
          onPress={() => router.push({ pathname: '/paywall', params: { trigger: 'archive' } })}
        >
          <Text style={styles.gateButtonText}>Unlock the Archive →</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.gateBack}>← Back</Text>
        </Pressable>
      </View>
    );
  }

  function handleExpandCycle(cycleId: number) {
    if (expandedId === cycleId) {
      setExpandedId(null);
      setExpandedSubjects([]);
      return;
    }
    setExpandedId(cycleId);
    setExpandedSubjects(getArchivedSubjectsForCycle(cycleId));
  }

  function handleCreateCycle() {
    const trimmed = cycleName.trim();
    if (trimmed.length < 2) {
      setCycleNameError('Name must be at least 2 characters');
      return;
    }
    if (trimmed.length > 60) {
      setCycleNameError('Name must be under 60 characters');
      return;
    }
    const cycleId = createCycle(trimmed);
    setCycleName('');
    setCycleNameError(null);
    setShowNewCycleModal(false);
    setPendingCycleId(cycleId);
    setShowArchiveModal(true);
    load();
  }

  function handleArchiveSubjects(cycleId: number, subjectIds: number[]) {
    const activeSubjects = getActiveSubjects();
    for (const subjectId of subjectIds) {
      const subject = activeSubjects.find(s => s.id === subjectId);
      if (!subject) continue;
      archiveSubjectIntoCycle(cycleId, subject);
      deleteSubject(subjectId);
    }
    setShowArchiveModal(false);
    setPendingCycleId(null);
    load();
  }

  function handleDeleteCycle(cycleId: number, cycleName: string) {
    Alert.alert(
      `Delete "${cycleName}"?`,
      'The archived subjects and their session history will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteCycle(cycleId);
            if (expandedId === cycleId) setExpandedId(null);
            load();
          },
        },
      ]
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={cycles}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ padding: SPACING.md }}
        ListHeaderComponent={
          cycles.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="archive-outline" size={48} color={COLORS.textHint} />
              <Text style={styles.emptyTitle}>No archived cycles yet</Text>
              <Text style={styles.emptyBody}>
                When an exam season ends, create a cycle to archive your subjects
                and keep a permanent record of your hard work.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item: cycle }) => (
          <View style={styles.cycleCard}>
            <Pressable
              style={styles.cycleHeader}
              onPress={() => handleExpandCycle(cycle.id)}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.cycleName}>{cycle.name}</Text>
                <Text style={styles.cycleMeta}>
                  {cycle.subject_count} subject{cycle.subject_count !== 1 ? 's' : ''} · {cycle.total_hours}h studied · {formatDate(cycle.archived_at)}
                </Text>
              </View>
              <Ionicons
                name={expandedId === cycle.id ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={COLORS.textSecondary}
              />
            </Pressable>

            {expandedId === cycle.id && (
              <View style={styles.subjectList}>
                {expandedSubjects.map(s => (
                  <View key={s.id} style={styles.archivedSubjectRow}>
                    <View style={[styles.dot, { backgroundColor: s.color }]} />
                    <Text style={styles.archivedSubjectName}>{s.name}</Text>
                    <Text style={styles.archivedSubjectTime}>
                      {Math.round(s.total_seconds / 3600 * 10) / 10}h
                    </Text>
                  </View>
                ))}
                {expandedSubjects.length === 0 && (
                  <Text style={styles.noSubjects}>No subjects in this cycle</Text>
                )}
                <Pressable
                  style={styles.deleteCycleButton}
                  onPress={() => handleDeleteCycle(cycle.id, cycle.name)}
                >
                  <Text style={styles.deleteCycleText}>Delete this cycle</Text>
                </Pressable>
              </View>
            )}
          </View>
        )}
      />

      {/* FAB — New Cycle */}
      <Pressable
        style={styles.fab}
        onPress={() => {
          setCycleName('');
          setCycleNameError(null);
          setShowNewCycleModal(true);
        }}
        accessibilityLabel="Create new exam cycle"
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Pressable>

      {/* New Cycle Name Modal */}
      <Modal visible={showNewCycleModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Name this exam cycle</Text>
            <Text style={styles.modalSubtitle}>
              e.g. "Summer 2025", "Year 1 Finals", "Mock Exams"
            </Text>
            <TextInput
              style={styles.modalInput}
              value={cycleName}
              onChangeText={setCycleName}
              placeholder="Exam cycle name"
              placeholderTextColor={COLORS.textHint}
              maxLength={60}
              autoFocus
            />
            {cycleNameError && <Text style={styles.modalError}>{cycleNameError}</Text>}
            <View style={styles.modalButtons}>
              <Pressable
                style={styles.modalCancelButton}
                onPress={() => setShowNewCycleModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveButton} onPress={handleCreateCycle}>
                <Text style={styles.modalSaveText}>Next →</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Archive Subjects Modal */}
      {pendingCycleId !== null && (
        <ArchiveSubjectsModal
          visible={showArchiveModal}
          cycleId={pendingCycleId}
          onConfirm={handleArchiveSubjects}
          onCancel={() => {
            setShowArchiveModal(false);
            setPendingCycleId(null);
          }}
        />
      )}
    </View>
  );
}

// ─── Archive Subjects Picker Modal ───────────────────────────────────────────

interface ArchiveSubjectsModalProps {
  visible:   boolean;
  cycleId:   number;
  onConfirm: (cycleId: number, subjectIds: number[]) => void;
  onCancel:  () => void;
}

function ArchiveSubjectsModal({ visible, cycleId, onConfirm, onCancel }: ArchiveSubjectsModalProps) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const activeSubjects = getActiveSubjects();

  function toggleSubject(id: number) {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalCard, { maxHeight: '70%' }]}>
          <Text style={styles.modalTitle}>Which subjects to archive?</Text>
          <Text style={styles.modalSubtitle}>
            Archived subjects are removed from your active plan and stored in this cycle.
          </Text>

          <ScrollView style={{ maxHeight: 280 }}>
            {activeSubjects.map(s => (
              <Pressable
                key={s.id}
                style={styles.subjectPickerRow}
                onPress={() => toggleSubject(s.id)}
              >
                <View style={[styles.dot, { backgroundColor: s.color }]} />
                <Text style={styles.subjectPickerName}>{s.name}</Text>
                <Ionicons
                  name={selected.has(s.id) ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={selected.has(s.id) ? COLORS.primary : COLORS.textHint}
                />
              </Pressable>
            ))}
            {activeSubjects.length === 0 && (
              <Text style={styles.noSubjects}>No active subjects to archive.</Text>
            )}
          </ScrollView>

          <View style={styles.modalButtons}>
            <Pressable style={styles.modalCancelButton} onPress={onCancel}>
              <Text style={styles.modalCancelText}>Skip</Text>
            </Pressable>
            <Pressable
              style={[styles.modalSaveButton, selected.size === 0 && { opacity: 0.5 }]}
              disabled={selected.size === 0}
              onPress={() => onConfirm(cycleId, Array.from(selected))}
            >
              <Text style={styles.modalSaveText}>Archive {selected.size > 0 ? selected.size : ''}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  gateEmoji: { fontSize: 56, marginBottom: SPACING.md },
  gateTitle: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  gateBody: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: SPACING.lg,
  },
  gateButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    paddingHorizontal: SPACING.xl,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  gateButtonText: { color: '#FFFFFF', fontWeight: '700', fontSize: FONT_SIZE.lg },
  gateBack: { color: COLORS.textSecondary, fontSize: FONT_SIZE.base },
  empty: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  emptyBody: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  cycleCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  cycleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    minHeight: 64,
  },
  cycleName: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cycleMeta: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  subjectList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  archivedSubjectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
    gap: SPACING.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  archivedSubjectName: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
  archivedSubjectTime: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  noSubjects: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textHint,
    paddingVertical: SPACING.sm,
  },
  deleteCycleButton: {
    marginTop: SPACING.sm,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  deleteCycleText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.danger,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: SPACING.xl,
    right: SPACING.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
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
    maxWidth: 380,
  },
  modalTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  modalSubtitle: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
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
    marginBottom: SPACING.xs,
  },
  modalError: {
    color: COLORS.danger,
    fontSize: FONT_SIZE.sm,
    marginBottom: SPACING.sm,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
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
  modalCancelText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalSaveButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  subjectPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  subjectPickerName: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    color: COLORS.textPrimary,
  },
});
