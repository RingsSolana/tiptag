import { Stack } from 'expo-router/stack'

import { stackScreenOptions } from '@/features/shell/ui/shell-ui-screen-options'

// A Tip Tag link opens /pay straight away, so back still has the Tip screen under it.
export const unstable_settings = { anchor: 'index' }

export default function TipLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Tip' }} />
      <Stack.Screen name="pay" options={{ title: 'Tip' }} />
      <Stack.Screen name="scan" options={{ title: 'Scan a Tip Tag' }} />
    </Stack>
  )
}
