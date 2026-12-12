import '../global.css'

import { Stack } from 'expo-router/stack'

import { AppProviders } from '@/features/core/data-access/app-providers'
import { stackScreenOptions } from '@/features/shell/ui/shell-ui-screen-options'

export default function Layout() {
  return (
    <AppProviders>
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="top-up" options={{ title: 'Top up' }} />
      </Stack>
    </AppProviders>
  )
}
