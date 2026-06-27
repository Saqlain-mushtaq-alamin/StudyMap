// components/PlanOverrideSheet.tsx — 🆕 New file
// Premium-only bottom sheet for adjusting today's auto-generated study plan.
// Overrides are in-memory only — they reset every app relaunch.

import { useState } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import type { PlannedSubject, PlanOverride } from '../types';

const DAILY_CAP_MINUTES = 180;
const MIN_MINUTES = 0;
const MAX_MINUTES = 90;
const STEP_MINUTES = 5;

interface PlanOverrideSheetProps {
  plan:      PlannedSubject[];
  overrides: PlanOverride[];
  onSave:    (overrides: PlanOverride[]) => void;
  onDismiss: () => void;
  visible:   boolean;
}

export function PlanOverrideSheet({
  plan, overrides, onSave, onDismiss, visible,
}: PlanOverrideSheetProps) {
  // Local state — confirmed only when user taps "Save plan"
  const [local, setLocal] = useState<PlanOverride[]>(
    plan.map(s => {
      const existing = overrides.find(o => o.subjectId === s.id);
      return existing ?? {
        subjectId:       s.id,
        adjustedMinutes: s.recommended_minutes,
        isSkipped:       false,
      };
    })
  );

  function updateMinutes(subjectId: number, delta: number) {
    setLocal(prev => prev.map(o =>
      o.subjectId !== subjectId ? o : {
        ...o,
        adjustedMinutes: Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, o.adjustedMinutes + delta)),
        isSkipped: false,
      }
    ));
  }

  function toggleSkip(subjectId: number) {
    setLocal(prev => prev.map(o => {
      if (o.subjectId !== subjectId) return o;
      const willSkip = !o.isSkipped;
      return {
        ...o,
        isSkipped:       willSkip,
        // Restore original recommended minutes when un-skipping
        adjustedMinutes: willSkip
          ? 0
          : plan.find(s => s.id === subjectId)?.recommended_minutes ?? 30,
      };
    }));
  }

  function handleReset() {
    setLocal(plan.map(s => ({
      subjectId:       s.id,
      adjustedMinutes: s.recommended_minutes,
      isSkipped:       false,
    })));
  }

  const totalMinutes = local
    .filter(o => !o.isSkipped)
    .reduce((sum, o) => sum + o.adjustedMinutes, 0);

  const overCapacity = totalMinutes > DAILY_CAP_MINUTES;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onDismiss}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Adjust today's plan</Text>
          <Pressable onPress={onDismiss} style={styles.cancelButton}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        {/* Science reminder */}
        <View style={styles.scienceNote}>
          <Text style={styles.scienceNoteText}>
            The auto-plan is based on urgency and difficulty. Adjust only if you have a specific
            reason — the algorithm usually knows best.
          </Text>
        </View>

        {/* Subject rows */}
        <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
          {plan.map(subject => {
            const override = local.find(o => o.subjectId === subject.id);
            if (!override) return null;

            return (
              <View
                key={subject.id}
                style={[styles.row, override.isSkipped && styles.rowSkipped]}
              >
                {/* Colour dot + name */}
                <View style={[styles.dot, { backgroundColor: subject.color }]} />
                <Text style={styles.subjectName} numberOfLines={1}>
                  {subject.name}
                </Text>

                {/* Stepper: − [value] + */}
                <Pressable
                  onPress={() => updateMinutes(subject.id, -STEP_MINUTES)}
                  disabled={override.isSkipped}
                  style={styles.stepperButton}
                  accessibilityLabel={`Decrease ${subject.name} by 5 minutes`}
                >
                  <Text style={styles.stepperIcon}>−</Text>
                </Pressable>

                <Text style={styles.minuteLabel}>
                  {override.isSkipped ? 'Skip' : `${override.adjustedMinutes}m`}
                </Text>

                <Pressable
                  onPress={() => updateMinutes(subject.id, STEP_MINUTES)}
                  disabled={override.isSkipped}
                  style={styles.stepperButton}
                  accessibilityLabel={`Increase ${subject.name} by 5 minutes`}
                >
                  <Text style={styles.stepperIcon}>+</Text>
                </Pressable>

                {/* Skip/undo toggle */}
                <Pressable
                  onPress={() => toggleSkip(subject.id)}
                  style={styles.skipButton}
                >
                  <Text style={[
                    styles.skipButtonText,
                    override.isSkipped && styles.skipButtonTextActive,
                  ]}>
                    {override.isSkipped ? 'Undo' : 'Skip'}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>

        {/* Daily total */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Total today</Text>
          <Text style={[styles.totalValue, overCapacity && styles.totalValueOver]}>
            {totalMinutes} min
            {overCapacity ? `  (${DAILY_CAP_MINUTES}m recommended max)` : ''}
          </Text>
        </View>

        {/* Reset */}
        <Pressable onPress={handleReset} style={styles.resetButton}>
          <Text style={styles.resetText}>Reset to auto-plan</Text>
        </Pressable>

        {/* Save */}
        <Pressable onPress={() => onSave(local)} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save plan</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.lg,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  headerTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cancelButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingLeft: SPACING.md,
  },
  cancelText: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  scienceNote: {
    backgroundColor: '#E1F5EE',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  scienceNoteText: {
    fontSize: FONT_SIZE.sm,
    color: '#085041',
    lineHeight: 18,
  },
  list: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
    gap: SPACING.xs,
  },
  rowSkipped: {
    opacity: 0.5,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: BORDER_RADIUS.full,
  },
  subjectName: {
    flex: 1,
    fontSize: FONT_SIZE.base,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  stepperButton: {
    minWidth: 36,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperIcon: {
    fontSize: 20,
    color: COLORS.primary,
    fontWeight: '700',
  },
  minuteLabel: {
    minWidth: 48,
    textAlign: 'center',
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  skipButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.xs,
  },
  skipButtonText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.textHint,
    fontWeight: '600',
  },
  skipButtonTextActive: {
    color: COLORS.primary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.border,
    marginTop: SPACING.sm,
  },
  totalLabel: {
    fontSize: FONT_SIZE.base,
    color: COLORS.textSecondary,
  },
  totalValue: {
    fontSize: FONT_SIZE.base,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  totalValueOver: {
    color: COLORS.danger,
  },
  resetButton: {
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  resetText: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.textSecondary,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.lg,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
  },
});
