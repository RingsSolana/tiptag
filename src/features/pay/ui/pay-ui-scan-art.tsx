import Ionicons from '@expo/vector-icons/Ionicons'
import { StyleSheet, View } from 'react-native'

import { colors } from '@/components/theme'

export function PayUiScanArt() {
  return (
    <View style={[styles.ring, styles.outer]}>
      <View style={[styles.ring, styles.middle]}>
        <View style={[styles.ring, styles.inner]}>
          <Ionicons color={colors.text} name="qr-code-outline" size={24} />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  inner: {
    backgroundColor: colors.raised,
    borderColor: colors.strong,
    borderRadius: 28,
    height: 56,
    width: 56,
  },
  middle: {
    borderColor: '#262626',
    borderRadius: 40,
    height: 80,
    width: 80,
  },
  outer: {
    borderColor: '#1C1C1C',
    borderRadius: 52,
    height: 104,
    width: 104,
  },
  ring: {
    alignItems: 'center',
    borderWidth: 1,
    justifyContent: 'center',
  },
})
