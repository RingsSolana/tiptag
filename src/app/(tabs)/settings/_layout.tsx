import { Stack } from 'expo-router/stack'

import { stackScreenOptions } from '@/features/shell/ui/shell-ui-screen-options'

export default function SettingsLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Settings' }} />
      <Stack.Screen name="network" options={{ title: 'Network' }} />
    </Stack>
  )
}
