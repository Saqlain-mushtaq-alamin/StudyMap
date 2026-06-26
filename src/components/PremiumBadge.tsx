// components/PremiumBadge.tsx — 🆕 New file
// Small "PREMIUM" label shown next to locked section headers.

import { View, Text, StyleSheet } from 'react-native';
import { BORDER_RADIUS, FONT_SIZE } from '../constants/theme';

export function PremiumBadge() {
  return (
    <View style={styles.badge}>
      <Text style={styles.text}>PREMIUM</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: '#534AB7',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  text: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
});
