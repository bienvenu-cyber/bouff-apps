import React from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../../utils/scaling'

const SettingsMenuItem = ({ title, subtitle, onPress, currentTheme, icon }) => {
  return (
    <TouchableOpacity
      style={styles(currentTheme).container}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole='button'
      accessibilityLabel={title}
    >
      {icon && (
        <View style={styles(currentTheme).iconWrap}>
          <Ionicons name={icon} size={scale(19)} color={currentTheme.singleVendorBrandForeground || currentTheme.fontMainColor} />
        </View>
      )}
      <View style={styles(currentTheme).textContainer}>
        <TextDefault
          textColor={currentTheme.fontMainColor}
          style={styles(currentTheme).title}
          bold
        >
          {title}
        </TextDefault>
        {subtitle && (
          <TextDefault
            textColor={currentTheme.colorTextMuted}
            style={styles(currentTheme).subtitle}
          >
            {subtitle}
          </TextDefault>
        )}
      </View>
      <Ionicons
        name={currentTheme.isRTL ? 'chevron-back' : 'chevron-forward'}
        size={scale(18)}
        color={currentTheme.colorTextMuted || currentTheme.iconColor}
      />
    </TouchableOpacity>
  )
}

const styles = (props = null) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: verticalScale(64),
      paddingVertical: verticalScale(10),
      paddingHorizontal: scale(14),
      backgroundColor: props?.cardBackground || '#FFFFFF'
    },
    iconWrap: {
      width: scale(38),
      height: scale(38),
      borderRadius: scale(12),
      alignItems: 'center',
      justifyContent: 'center',
      marginRight: scale(14),
      backgroundColor: props?.singleVendorBrandSubtle
    },
    textContainer: {
      flex: 1
    },
    title: {
      fontSize: scale(15),
      marginBottom: verticalScale(2)
    },
    subtitle: {
      fontSize: scale(13)
    }
  })

export default SettingsMenuItem
