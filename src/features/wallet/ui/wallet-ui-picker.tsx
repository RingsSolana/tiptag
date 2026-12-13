import Ionicons from '@expo/vector-icons/Ionicons'
import { Image, Pressable, StyleSheet, View } from 'react-native'

import { Button } from '@/components/button'
import { Label, Text } from '@/components/text'
import { colors } from '@/components/theme'
import type { WalletApp } from '@/features/wallet/data-access/wallet-apps'

export function WalletUiPicker({
  onCancel,
  onPick,
  wallets,
}: {
  onCancel: () => void
  onPick: (wallet: WalletApp) => void
  wallets: WalletApp[]
}) {
  return (
    <View style={styles.container}>
      <Label>Connect with</Label>
      <View style={styles.list}>
        {wallets.map((wallet, index) => (
          <Pressable
            accessibilityRole="button"
            key={wallet.id}
            onPress={() => onPick(wallet)}
            style={({ pressed }) => [styles.row, index > 0 && styles.divider, pressed && styles.pressed]}
          >
            <Image source={{ uri: wallet.icon }} style={styles.icon} />
            <Text numberOfLines={1} style={styles.name} weight={500}>
              {wallet.name}
            </Text>
            <Ionicons color={colors.faint} name="chevron-forward" size={18} />
          </Pressable>
        ))}
      </View>
      <Button kind="ghost" onPress={onCancel}>
        Cancel
      </Button>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  divider: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
  },
  icon: {
    borderRadius: 10,
    height: 36,
    width: 36,
  },
  list: {
    backgroundColor: colors.raised,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  name: {
    flex: 1,
  },
  pressed: {
    backgroundColor: colors.strong,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
  },
})
