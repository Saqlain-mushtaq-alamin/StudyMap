import { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS } from '../constants/theme';
import { COMMON_DISTRACTION_APPS } from '../constants/distractionApps';
import { setDistractionAppList, getActiveDistractionApps, setPref } from '../db/queries';

export default function FocusGuardSetupScreen() {
  const router = useRouter();
  const existing = getActiveDistractionApps();

  const [selected, setSelected] = useState<Set<string>>(
    new Set(existing.map(a => a.label))
  );
  const [customLabel, setCustomLabel] = useState('');
  const [customApps, setCustomApps] = useState<string[]>(
    existing.filter(a => !COMMON_DISTRACTION_APPS.some(c => c.label === a.label))
            .map(a => a.label)
  );

  function toggle(label: string) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  function handleAddCustom() {
    if (!customLabel.trim()) return;
    setCustomApps(prev => [...prev, customLabel.trim()]);
    setSelected(prev => new Set(prev).add(customLabel.trim()));
    setCustomLabel('');
  }

  function handleSave() {
    const commonSelected = COMMON_DISTRACTION_APPS
      .filter(a => selected.has(a.label))
      .map(a => ({ label: a.label, category: a.category }));

    const customSelected = customApps
      .filter(label => selected.has(label))
      .map(label => ({ label, category: 'other' as const }));

    setDistractionAppList([...commonSelected, ...customSelected]);
    setPref('focus_guard_enabled', 'true');
    router.back();
  }

  return (
    <ScrollView contentContainerStyle={{ padding: SPACING.md }}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={{ flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg }}
      >
        <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        <Text style={{ fontSize: FONT_SIZE.base, color: COLORS.textPrimary, marginLeft: 4 }}>
          Focus Guard setup
        </Text>
      </TouchableOpacity>

      <Text style={{ fontSize: FONT_SIZE.xl, fontWeight: '600', color: COLORS.textPrimary, marginBottom: SPACING.sm }}>
        What tends to pull your attention away?
      </Text>
      <Text style={{ fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginBottom: SPACING.lg, lineHeight: 19 }}>
        Select the ones you want to be honest with yourself about.
        This isn't enforced — it's a commitment you're making to yourself.
      </Text>

      {COMMON_DISTRACTION_APPS.map(app => (
        <TouchableOpacity key={app.label} onPress={() => toggle(app.label)}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
            borderBottomWidth: 0.5, borderBottomColor: COLORS.border }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: selected.has(app.label) }}>
          <View style={{
            width: 20, height: 20, borderRadius: 5, marginRight: 12,
            borderWidth: 1.5, borderColor: selected.has(app.label) ? COLORS.primary : COLORS.border,
            backgroundColor: selected.has(app.label) ? COLORS.primary : 'transparent',
            alignItems: 'center', justifyContent: 'center',
          }}>
            {selected.has(app.label) && <Text style={{ color: '#FFF', fontSize: 12 }}>{'\u2713'}</Text>}
          </View>
          <Text style={{ fontSize: FONT_SIZE.base, color: COLORS.textPrimary }}>{app.label}</Text>
        </TouchableOpacity>
      ))}

      {customApps.map(label => (
        <TouchableOpacity key={label} onPress={() => toggle(label)}
          style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
            borderBottomWidth: 0.5, borderBottomColor: COLORS.border }}>
          <View style={{
            width: 20, height: 20, borderRadius: 5, marginRight: 12,
            borderWidth: 1.5, borderColor: selected.has(label) ? COLORS.primary : COLORS.border,
            backgroundColor: selected.has(label) ? COLORS.primary : 'transparent',
          }} />
          <Text style={{ fontSize: FONT_SIZE.base, color: COLORS.textPrimary }}>{label}</Text>
        </TouchableOpacity>
      ))}

      <View style={{ flexDirection: 'row', marginTop: SPACING.md, gap: SPACING.sm }}>
        <TextInput
          value={customLabel}
          onChangeText={setCustomLabel}
          placeholder="Add something else..."
          placeholderTextColor={COLORS.textHint}
          style={{ flex: 1, borderWidth: 1, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.sm, padding: 10, fontSize: FONT_SIZE.base, color: COLORS.textPrimary }}
        />
        <TouchableOpacity onPress={handleAddCustom}
          style={{ paddingHorizontal: SPACING.md, justifyContent: 'center' }}>
          <Text style={{ color: COLORS.primary, fontWeight: '600' }}>Add</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity onPress={handleSave}
        style={{ backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, padding: 16, marginTop: SPACING.lg }}>
        <Text style={{ color: '#FFF', textAlign: 'center', fontWeight: '600', fontSize: FONT_SIZE.base }}>
          Save my list
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
