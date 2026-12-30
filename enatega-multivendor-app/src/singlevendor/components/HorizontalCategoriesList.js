import { View, Text, FlatList, StyleSheet } from 'react-native'
import React, { useContext } from 'react'
import { theme } from '../../utils/themeColors'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { useTranslation } from 'react-i18next'
import RenderCategoryCard from './RenderCategoryCard'
import { useNavigation } from '@react-navigation/native'
import { scale } from '../../utils/scaling'

const HorizontalCategoriesList = ({ categoriesData = [], premium = false }) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const navigation = useNavigation()
  const handleCategoryPress = (categoryViewType, categoryId) => {
    if (categoryViewType === 'see-all') {
      // navigation.navigate('ProductExplorer')
      navigation.navigate('ProductExplorer', {
        categoryId
      })
    } else {
      navigation.navigate('ProductsList', {
        categoryId

      })
    }
  }

  if (!categoriesData.length) {
    return null
  }

  return (
    <View style={[styles(currentTheme).container, premium && { marginTop: 20, marginBottom: 4 }]}>
      {premium && <Text style={{ color: currentTheme.fontSecondColor, fontSize: 11, fontWeight: '700', letterSpacing: 1.5, marginHorizontal: 16, marginBottom: 16 }}>À CHAQUE ENVIE, SON PLAT</Text>}
      <FlatList
        data={categoriesData}
        horizontal
        removeClippedSubviews={false}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles(currentTheme).scrollContent, premium && { paddingLeft: 16, paddingRight: 4 }]}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <RenderCategoryCard
            premium={premium}
            item={item}
            currentTheme={currentTheme}
            handleCategoryPress={handleCategoryPress}
          />
        )}
      />
    </View>
  )
}

const styles = (currentTheme) => StyleSheet.create({
  container: {
    marginTop: 20,
    marginBottom: 10
  },
  scrollContent: {
    paddingLeft: scale(12),
    paddingRight: scale(4)
  }
})

export default HorizontalCategoriesList
