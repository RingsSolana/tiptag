import { Stack } from 'expo-router/stack'

import { stackScreenOptions } from '@/features/shell/ui/shell-ui-screen-options'

export default function WalletLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'Wallet' }} />
      <Stack.Screen name="activity" options={{ title: 'Activity' }} />
    </Stack>
  )
}
