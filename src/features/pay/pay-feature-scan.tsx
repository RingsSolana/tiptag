import { CameraView, useCameraPermissions } from 'expo-camera'
import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { CenterBlock } from '@/components/center-block'
import { Screen } from '@/components/screen'
import { Text } from '@/components/text'
import { colors } from '@/components/theme'
import { parseTagLink, tagLinkParams } from '@/features/tag/util/tag-link'

export function PayFeatureScan() {
  const router = useRouter()
  const [permission, requestPermission] = useCameraPermissions()
  const [hint, setHint] = useState('Point the camera at a Tip Tag QR code')
  // The scanner fires many times a second; only the first good code counts.
  const handled = useRef(false)

  if (!permission) {
    return null
  }

  if (!permission.granted) {
    return (
      <Screen fill>
        <CenterBlock icon="camera-outline" title="Camera needed">
          Tip Tag uses the camera to scan tip codes.
        </CenterBlock>
        <Button onPress={() => void requestPermission()}>Allow camera</Button>
      </Screen>
    )
  }

  return (
    <View style={styles.screen}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        facing="back"
        onBarcodeScanned={({ data }) => {
          if (handled.current) {
            return
          }
          const tag = parseTagLink(data)
          if (!tag) {
            setHint("That code isn't a Tip Tag")
            return
          }
          handled.current = true
          router.replace({ params: tagLinkParams(tag), pathname: '/pay' })
        }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.overlay}>
        <View style={styles.frame}>
          <View style={[styles.corner, styles.topLeft]} />
          <View style={[styles.corner, styles.topRight]} />
          <View style={[styles.corner, styles.bottomLeft]} />
          <View style={[styles.corner, styles.bottomRight]} />
        </View>
        <View style={styles.hint}>
          <Text size={14} weight={500}>
            {hint}
          </Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  bottomLeft: {
    borderBottomLeftRadius: 22,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    bottom: 0,
    left: 0,
  },
  bottomRight: {
    borderBottomRightRadius: 22,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    bottom: 0,
    right: 0,
  },
  corner: {
    borderColor: colors.text,
    height: 44,
    position: 'absolute',
    width: 44,
  },
  frame: {
    height: 248,
    width: 248,
  },
  hint: {
    backgroundColor: colors.bg,
    borderColor: colors.strong,
    borderRadius: 22,
    borderWidth: 1,
    elevation: 8,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  overlay: {
    alignItems: 'center',
    flex: 1,
    gap: 32,
    justifyContent: 'center',
  },
  screen: {
    backgroundColor: '#1C1C1C',
    flex: 1,
  },
  topLeft: {
    borderLeftWidth: 3,
    borderTopLeftRadius: 22,
    borderTopWidth: 3,
    left: 0,
    top: 0,
  },
  topRight: {
    borderRightWidth: 3,
    borderTopRightRadius: 22,
    borderTopWidth: 3,
    right: 0,
    top: 0,
  },
})
