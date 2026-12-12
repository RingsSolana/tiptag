import { Stack } from 'expo-router/stack'

import { stackScreenOptions } from '@/features/shell/ui/shell-ui-screen-options'

export default function TagsLayout() {
  return (
    <Stack screenOptions={stackScreenOptions}>
      <Stack.Screen name="index" options={{ title: 'My tags' }} />
      <Stack.Screen name="new" options={{ title: 'New tag' }} />
      <Stack.Screen name="[index]" options={{ title: 'Tag' }} />
    </Stack>
  )
}
