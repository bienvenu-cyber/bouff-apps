import React from 'react'
import { backCircle } from '../../bouff/ui'
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native'
import { AntDesign } from '@expo/vector-icons'
import TextDefault from '../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../utils/scaling'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const AccountSectionHeader = ({ currentTheme, onBack, headerText, includeSafeArea = true }) => {
  const insets = useSafeAreaInsets()
  return (
    <View style={[styles(currentTheme).header, { paddingTop: Platform.OS === 'ios' && includeSafeArea ? insets.top : 0 }]}> 
      <TouchableOpacity onPress={onBack} style={styles(currentTheme).backButton} activeOpacity={0.7} accessibilityRole='button' accessibilityLabel='Retour'>
        <View style={styles(currentTheme).backButtonCircle}>
          <AntDesign name='arrowleft' size={20} color={currentTheme.fontMainColor} />
        </View>
      </TouchableOpacity>
      <TextDefault textColor={currentTheme.fontMainColor} style={styles(currentTheme).headerTitle} bolder>
        {headerText}
      </TextDefault>
      <View style={styles(currentTheme).headerRight} />
    </View>
  )
}

const styles = (props = null) =>
  StyleSheet.create({
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(12),
      backgroundColor: props?.themeBackground
    },
    backButton: {
      width: scale(48),
      height: scale(48),
      justifyContent: 'center',
      alignItems: 'flex-start'
    },
    backButtonCircle: backCircle(props),
    headerTitle: {
      fontSize: scale(18),
      flex: 1,
      textAlign: 'center'
    },
    headerRight: {
      width: scale(48)
    }
  })

export default AccountSectionHeader
