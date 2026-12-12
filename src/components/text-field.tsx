import Ionicons from '@expo/vector-icons/Ionicons'
import { useState, type ReactNode } from 'react'
import { StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native'

import { Label, Text } from '@/components/text'
import { colors, fontFamily } from '@/components/theme'

const FOCUSED_BORDER = '#4A4844'

export interface TextFieldProps extends TextInputProps {
  containerStyle?: StyleProp<ViewStyle>
  error?: string | null
  hint?: ReactNode
  label?: string
  prefix?: string
}

export function TextField({
  containerStyle,
  error,
  hint,
  label,
  onBlur,
  onFocus,
  prefix,
  style,
  ...props
}: TextFieldProps) {
  const [focused, setFocused] = useState(false)
  const borderColor = error ? colors.danger : focused ? FOCUSED_BORDER : colors.strong

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? <Label>{label}</Label> : null}
      <View style={[styles.field, { borderColor }]}>
        {prefix ? <Text color={colors.muted}>{prefix}</Text> : null}
        <TextInput
          cursorColor={colors.accent}
          onBlur={(event) => {
            setFocused(false)
            onBlur?.(event)
          }}
          onFocus={(event) => {
            setFocused(true)
            onFocus?.(event)
          }}
          placeholderTextColor={colors.faint}
          selectionColor={colors.accentLine}
          style={[styles.input, style]}
          {...props}
        />
      </View>
      {error ? (
        <View style={styles.error}>
          <Ionicons color={colors.danger} name="alert-circle-outline" size={16} />
          <Text color={colors.danger} size={13} style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : typeof hint === 'string' ? (
        <Text color={colors.muted} size={13}>
          {hint}
        </Text>
      ) : (
        hint
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  error: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  errorText: {
    flex: 1,
  },
  field: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 26,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    height: 52,
    paddingHorizontal: 20,
  },
  input: {
    color: colors.text,
    flex: 1,
    fontFamily,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    height: '100%',
    padding: 0,
  },
})
