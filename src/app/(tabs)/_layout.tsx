import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'

import { colors } from '@/components/theme'
import { ShellUiTabBar } from '@/features/shell/ui/shell-ui-tab-bar'

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
      tabBar={(props) => <ShellUiTabBar {...props} />}
    >
      <Tabs.Screen
        name="(tip)"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Ionicons color={color as string} name={focused ? 'heart' : 'heart-outline'} size={20} />
          ),
          title: 'Tip',
        }}
      />
      <Tabs.Screen
        name="tags"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Ionicons color={color as string} name={focused ? 'pricetags' : 'pricetags-outline'} size={20} />
          ),
          title: 'My tags',
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Ionicons color={color as string} name={focused ? 'wallet' : 'wallet-outline'} size={20} />
          ),
          title: 'Wallet',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          tabBarIcon: ({ color, focused }) => (
            <Ionicons color={color as string} name={focused ? 'settings' : 'settings-outline'} size={20} />
          ),
          title: 'Settings',
        }}
      />
    </Tabs>
  )
}
