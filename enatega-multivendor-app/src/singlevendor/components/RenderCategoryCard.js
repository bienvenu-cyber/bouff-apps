import { StyleSheet, Text, TouchableOpacity, View, Image } from 'react-native'
import React from 'react'
import { normalizeSingleVendorMediaUrl } from '../../utils/mediaUrl'

const RenderCategoryCard = ({ item: category, currentTheme, handleCategoryPress, widthSize, premium = false }) => {
  return (
    <TouchableOpacity accessibilityRole='button' accessibilityLabel={category.name} style={[styles(currentTheme).categoryCard, { width: widthSize || (premium ? 76 : 80) }]} onPress={() => handleCategoryPress(category?.viewType, category?.id)} activeOpacity={0.7}>
      <View style={[styles(currentTheme).imageContainer, { width: widthSize || (premium ? 72 : 80), height: widthSize || (premium ? 72 : 80) }, premium && { borderRadius: 22, borderWidth: 1, borderColor: currentTheme.colorBorder, padding: 4, elevation: 0, shadowOpacity: 0 }]}>
        <Image source={{ uri: normalizeSingleVendorMediaUrl(category?.image) }} style={[styles(currentTheme).categoryImage, premium && { borderRadius: 17 }]} resizeMode='cover' />
      </View>
      <Text numberOfLines={premium ? 2 : undefined} style={[styles(currentTheme).categoryLabel, premium && { fontSize: 12, lineHeight: 17, fontWeight: '600' }]}>{category.name}</Text>
    </TouchableOpacity>
  )
}

export default RenderCategoryCard

const styles = (currentTheme) =>
  StyleSheet.create({
    categoryCard: {
      marginRight: 16,
      alignItems: 'center',
    },
    imageContainer: {
      backgroundColor: currentTheme.cardBackground,
      borderRadius: 999, // BOUFF : catégories en ronds avec photo
      overflow: 'hidden',
      marginBottom: 8,
      shadowColor: currentTheme.shadowColor,
      shadowOffset: {
        width: 0,
        height: 2
      },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3
    },
    categoryImage: {
      width: '100%',
      height: '100%'
    },
    categoryLabel: {
      fontSize: 14,
      fontWeight: '500',
      color: currentTheme.fontMainColor,
      textAlign: 'center'
    }
  })
