import React, { useContext } from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { scale, verticalScale } from '../../../utils/scaling'

const MenuListItem = ({ icon, title, onPress, rightElement, danger = false }) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  return (
    <TouchableOpacity
      style={styles(currentTheme).container}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole='button'
      accessibilityLabel={title}
    >
      <View style={styles(currentTheme).leftContent}>
        <View style={[styles(currentTheme).iconWrap, danger && styles(currentTheme).iconWrapDanger]}>
          <Ionicons
            name={icon}
            size={scale(19)}
            color={danger ? '#DC2626' : (currentTheme.singleVendorBrandForeground || currentTheme.fontMainColor)}
          />
        </View>
        <TextDefault
          numberOfLines={1}
          textColor={danger ? '#DC2626' : currentTheme.fontMainColor}
          style={styles(currentTheme).title}
        >
          {title}
        </TextDefault>
      </View>
      {rightElement || (
        <Ionicons
          name={currentTheme.isRTL ? 'chevron-back' : 'chevron-forward'}
          size={scale(18)}
          color={currentTheme.colorTextMuted || currentTheme.iconColor}
        />
      )}
    </TouchableOpacity>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: verticalScale(60),
      paddingVertical: verticalScale(10),
      paddingHorizontal: scale(14),
      backgroundColor: currentTheme?.cardBackground || '#FFFFFF'
    },
    leftContent: {
      flexDirection: 'row',
      alignItems: 'center',
      flex: 1
    },
    iconWrap: {
      width: scale(38),
      height: scale(38),
      borderRadius: scale(12),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: currentTheme.singleVendorBrandSubtle
    },
    iconWrapDanger: { backgroundColor: 'rgba(220, 38, 38, 0.12)' },
    title: {
      flex: 1,
      marginLeft: scale(14),
      fontSize: scale(15),
      fontWeight: '600'
    }
  })

export default MenuListItem
