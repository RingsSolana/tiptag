import { StyleSheet, View } from 'react-native'
import QRCode from 'react-native-qrcode-svg'

// Always dark on white: phone scanners struggle with inverted codes.
export function TagUiQr({ value }: { value: string }) {
  return (
    <View style={styles.frame}>
      <QRCode backgroundColor="#FFFFFF" color="#000000" ecl="M" size={184} value={value} />
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
  },
})
