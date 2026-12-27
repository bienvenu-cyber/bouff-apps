import React, { useContext } from 'react'
import { View, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { scale, verticalScale } from '../../../utils/scaling'

const SectionHeader = ({ title, containerStyle ,textStyle}) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  return (
    <View style={[styles(currentTheme).container, containerStyle]}>
      <TextDefault
        bolder
        textColor={currentTheme.colorTextMuted || currentTheme.fontSecondColor}
        style={[styles(currentTheme).title, textStyle]}
      >
        {title}
      </TextDefault>
    </View>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: scale(20),
      paddingTop: verticalScale(10),
      paddingBottom: verticalScale(10),
      backgroundColor: currentTheme?.themeBackground
    },
    title: {
      fontSize: scale(12),
      letterSpacing: 0.8,
      textTransform: 'uppercase'
    }
  })

export default SectionHeader
