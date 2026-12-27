import { backCircle } from '../../../bouff/ui'
import React from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { AntDesign } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../../utils/scaling'

const ChangePasswordHeader = ({ currentTheme, onBack }) => {
  const { t } = useTranslation()

  return (
    <View style={styles(currentTheme).header}>
      <TouchableOpacity
        onPress={onBack}
        style={styles(currentTheme).backButton}
        activeOpacity={0.7}
        accessibilityRole='button'
        accessibilityLabel='Retour'
      >
        <View style={styles(currentTheme).backButtonCircle}>
          <AntDesign
            name="arrowleft"
            size={20}
            color={currentTheme.fontMainColor}
          />
        </View>
      </TouchableOpacity>
      <View style={styles(currentTheme).titleContainer}>
        <TextDefault
          textColor={currentTheme.fontMainColor}
          style={styles(currentTheme).headerTitle}
          bolder
        >
          {t('changePassword')}
        </TextDefault>
        <TextDefault
          textColor={currentTheme.fontSecondColor}
          style={styles(currentTheme).headerSubtitle}
          bold
        >
          {t('changePasswordDescription', {
            defaultValue: 'Choose a strong password to keep your account secure.'
          })}
        </TextDefault>
      </View>
    </View>
  )
}

const styles = (props = null) =>
  StyleSheet.create({
    header: {
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(12),
      backgroundColor: props?.themeBackground
    },
    backButton: {
      width: scale(48),
      height: scale(48),
      justifyContent: 'center',
      alignItems: 'flex-start',
      marginBottom: verticalScale(16)
    },
    backButtonCircle: backCircle(props),
    titleContainer: {
      marginBottom: verticalScale(8)
    },
    headerTitle: {
      fontSize: scale(26),
      marginBottom: verticalScale(8)
    },
    headerSubtitle: {
      fontSize: scale(14)
    }
  })

export default ChangePasswordHeader
