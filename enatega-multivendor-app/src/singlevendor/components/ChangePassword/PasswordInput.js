import { field, fieldLabel } from '../../../bouff/ui'
import React, { useState } from 'react'
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../../utils/scaling'

const PasswordInput = ({
  label,
  placeholder,
  value,
  onChangeText,
  currentTheme
}) => {
  const [isSecure, setIsSecure] = useState(true)

  return (
    <View style={styles(currentTheme).container}>
      <TextDefault
        style={styles(currentTheme).label}
        bolder
      >
        {label}
      </TextDefault>
      <View style={styles(currentTheme).inputContainer}>
        <TextInput
          style={styles(currentTheme).input}
          placeholder={placeholder}
          placeholderTextColor={currentTheme.fontSecondColor}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={isSecure}
          autoCapitalize="none"
        />
        <TouchableOpacity
          onPress={() => setIsSecure(!isSecure)}
          style={styles(currentTheme).eyeButton}
          accessibilityRole='button'
          accessibilityLabel={isSecure ? 'Afficher le mot de passe' : 'Masquer le mot de passe'}
        >
          <Ionicons
            name={isSecure ? 'eye-off-outline' : 'eye-outline'}
            size={scale(20)}
            color={currentTheme.fontSecondColor}
          />
        </TouchableOpacity>
      </View>
    </View>
  )
}

const styles = (props = null) =>
  StyleSheet.create({
    container: {
      marginBottom: verticalScale(4)
    },
    label: {
      ...fieldLabel(props),
      marginBottom: verticalScale(8)
    },
    inputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      ...field(props),
      paddingLeft: scale(16),
      paddingRight: scale(6)
    },
    input: {
      flex: 1,
      paddingVertical: verticalScale(14),
      fontSize: scale(16),
      color: props?.fontMainColor || '#000000'
    },
    eyeButton: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center'
    }
  })

export default PasswordInput
