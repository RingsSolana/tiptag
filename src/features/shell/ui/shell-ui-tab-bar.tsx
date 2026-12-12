import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { Pressable, StyleSheet, View } from 'react-native'

import { Text } from '@/components/text'
import { colors } from '@/components/theme'

export function ShellUiTabBar({ descriptors, emitter, insets, navigateToTab, state }: BottomTabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key]
        const focused = state.index === index
        const color = focused ? colors.text : colors.muted

        function onPress() {
          const event = emitter.emit({ canPreventDefault: true, target: route.key, type: 'tabPress' })
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key)
          }
        }

        return (
          <Pressable
            accessibilityLabel={options.title}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            key={route.key}
            onPress={onPress}
            style={styles.tab}
          >
            <View style={[styles.icon, { backgroundColor: focused ? '#1E1E1E' : colors.bg }]}>
              {options.tabBarIcon?.({ color, focused, size: 20 })}
            </View>
            <Text color={color} size={12} weight={focused ? 600 : 500}>
              {options.title}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.bg,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
  },
  icon: {
    alignItems: 'center',
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    width: 56,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    gap: 4,
    height: 64,
    justifyContent: 'center',
  },
})
