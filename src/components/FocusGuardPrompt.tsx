import { View, Text, TouchableOpacity, Modal } from 'react-native';
import type { SelfReportReason } from '../types';

interface FocusGuardPromptProps {
  durationSeconds: number;
  onSelect: (reason: SelfReportReason) => void;
}

function formatAway(seconds: number): string {
  if (seconds < 60) return `${seconds} seconds`;
  const minutes = Math.round(seconds / 60);
  return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
}

export function FocusGuardPrompt({ durationSeconds, onSelect }: FocusGuardPromptProps) {
  return (
    <Modal transparent animationType="fade">
      <View style={{
        flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center', padding: 24,
      }}>
        <View style={{
          backgroundColor: '#FFFFFF', borderRadius: 16, padding: 24, width: '100%', maxWidth: 340,
        }}>
          <Text style={{ fontSize: 32, textAlign: 'center', marginBottom: 12 }}>{'\u{1F44B}'}</Text>
          <Text style={{ fontSize: 17, fontWeight: '500', textAlign: 'center', marginBottom: 8 }}>
            Welcome back
          </Text>
          <Text style={{ fontSize: 14, color: '#6B6B67', textAlign: 'center', marginBottom: 20, lineHeight: 20 }}>
            You were away for {formatAway(durationSeconds)}. Your timer is still running.
            No judgement — just checking in.
          </Text>

          <TouchableOpacity onPress={() => onSelect('distraction')}
            style={{ padding: 14, borderRadius: 10, backgroundColor: '#FAEEDA', marginBottom: 8 }}>
            <Text style={{ textAlign: 'center', fontSize: 14, color: '#854F0B' }}>
              I got distracted
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onSelect('brief_check')}
            style={{ padding: 14, borderRadius: 10, backgroundColor: '#F5F5F3', marginBottom: 8 }}>
            <Text style={{ textAlign: 'center', fontSize: 14, color: '#1A1A18' }}>
              Just a quick check, back to it
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => onSelect('emergency')}
            style={{ padding: 14, borderRadius: 10, backgroundColor: '#F5F5F3' }}>
            <Text style={{ textAlign: 'center', fontSize: 14, color: '#1A1A18' }}>
              Something important came up
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
