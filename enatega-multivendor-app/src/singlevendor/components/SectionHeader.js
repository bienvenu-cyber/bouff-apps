import { radius } from '../../bouff/ui'
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native'
import React, { useContext } from 'react'
import { theme } from '../../utils/themeColors'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { useTranslation } from 'react-i18next'
import { scale } from '../../utils/scaling'

const SectionHeader = ({ title, onSeeAll, containerStyles, showSeeAll = true, premium = false }) => {
  const { i18n, t } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }

  return (
    <View style={[styles(currentTheme).header, premium && { paddingHorizontal: 16, marginBottom: 4, gap: 12 }, containerStyles]}>
      <Text style={[styles(currentTheme).title, premium && { flex: 1, fontSize: 21, lineHeight: 27, letterSpacing: -0.5, fontWeight: '800' }]}>{t(title)}</Text>
      {showSeeAll &&
      <TouchableOpacity accessibilityRole='button' accessibilityLabel={`${t('SeeAll')} · ${t(title)}`} onPress={onSeeAll} style={[styles(currentTheme).seeAllButton, premium && { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 16, borderColor: currentTheme.singleVendorBrandSubtle }]}>
          <Text style={[styles(currentTheme).seeAllText, premium && { fontSize: 12, fontWeight: '700' }]}>{t('SeeAll')}</Text>
      </TouchableOpacity>}
    </View>
  )
}

const styles = (currentTheme) => StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(12),
    marginBottom: 15
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: currentTheme.fontMainColor
  },
  seeAllButton: {
    backgroundColor: currentTheme.singleVendorBrandSubtle,
    borderWidth: 1,
    borderColor: currentTheme.colorBorder,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: radius.button
  },
  seeAllText: {
    fontSize: 14,
    color: currentTheme.singleVendorBrandForeground,
    fontWeight: '500'
  }
})

export default SectionHeader
