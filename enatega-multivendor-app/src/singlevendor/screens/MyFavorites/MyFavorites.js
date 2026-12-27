import React, { useContext, useEffect, useState } from 'react'
import { SafeAreaView, View, StyleSheet, FlatList, ActivityIndicator, Text, TouchableOpacity } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { primaryButton } from '../../../bouff/ui'
import { tr } from '../../../utils/tr'
import { useNavigation, useFocusEffect } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import ConfigurationContext from '../../../context/Configuration'
import AccountSectionHeader from '../../components/AccountSectionHeader'
import CartItem from '../../components/Cart/CartItem'
import { scale, verticalScale } from '../../../utils/scaling'
import useFavoriteProducts from './useFavoriteProducts'
import FavoriteCartSkeleton from './FavoriteCartSkeleton'
import { getFirstAvailableVariation } from '../../utils/stock'
const PAGE_LIMIT = 10

const MyFavorites = () => {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const configuration = useContext(ConfigurationContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const [page, setPage] = useState(0)
  const { data: favoriteFoodsData, loading: favoriteFoodsLoading, refetch } = useFavoriteProducts({
    skip: 0,
    limit: PAGE_LIMIT,
    skipQuery: false
  })

  const [favoriteItems, setFavoriteItems] = useState([])
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // Refetch favorites when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      setPage(0)
      refetch({
        skip: 0,
        limit: PAGE_LIMIT
      })
    }, [refetch])
  )

  useEffect(() => {
    if (favoriteFoodsData?.getFavoriteFoodsSingleVendor?.data) {

      const transformedItems = favoriteFoodsData.getFavoriteFoodsSingleVendor.data.map((food, index) => {
        // Transform variations to include quantity property
        const transformedVariations = food.variations?.map(variation => ({
          ...variation,
          quantity: 1 // Default quantity for each variation
        })) || []

        // Calculate total price based on first available variation
        const availableVariation = getFirstAvailableVariation(transformedVariations) || transformedVariations[0]
        const foodTotal = availableVariation ? (availableVariation.price * availableVariation.quantity).toFixed(0) : '0.00'

        return {
          key: `${food._id}-${page}-${index}`, // Unique key combining id, page, and index
          _id: food._id,
          foodId: food._id,
          foodTitle: food.title,
          description: food.description || '',
          image: food.image || '',
          variations: transformedVariations,
          foodTotal,
          isOutOfStock: food.isOutOfStock,
          subCategory: food.subCategory,
          categoryId: food?.categoryId
        }
      })

      if (page === 0) {
        setFavoriteItems(transformedItems)
      } else {
        // Filter out duplicates when loading more
        setFavoriteItems(prev => {
          const existingIds = new Set(prev.map(item => item._id))
          const newItems = transformedItems.filter(item => !existingIds.has(item._id))
          return [...prev, ...newItems]
        })
      }
      setIsLoadingMore(false)
    }
  }, [favoriteFoodsData, page])

  const currencySymbol = configuration?.currencySymbol || 'FCFA'

  const handleLoadMore = async() => {
    if (isLoadingMore || favoriteFoodsLoading) return

    setIsLoadingMore(true)
    const nextPage = page + 1
    setPage(nextPage)

    await refetch({
      skip: nextPage * PAGE_LIMIT,
      limit: PAGE_LIMIT
    })
  }

  const handleAddToCart = (item, categoryId) => {
    // Navigate to ProductDetails screen to add item to cart
    navigation.navigate('ProductDetails', {
      productId: item.foodId || item._id,
      categoryId: item?.categoryId
    })
  }

  if (favoriteFoodsLoading && page === 0) {
    return (
      <SafeAreaView style={styles(currentTheme).container}>
        <AccountSectionHeader
          currentTheme={currentTheme}
          onBack={() => navigation.goBack()}
          headerText={t('My Favorites') || 'My Favorites'}
          includeSafeArea={false}
        />
        <View style={styles(currentTheme).listContent}>
          {Array.from({ length: 5 }).map((_, index) => (
            <FavoriteCartSkeleton key={index} />
          ))}
        </View>
      </SafeAreaView>
    )
  }

  const renderItem = ({ item, index }) => (
    <CartItem
      item={item}
      currencySymbol={currencySymbol}
      isLastItem={index === favoriteItems.length - 1}
      isFavourite={true}
      onAddToCart={handleAddToCart}
    />
  )

  const renderEmptyComponent = () => (
    <View style={styles(currentTheme).emptyContainer}>
      <View style={styles(currentTheme).emptyIcon}>
        <Ionicons name='heart-outline' size={scale(34)} color={currentTheme.singleVendorBrandForeground || '#FF7A1A'} />
      </View>
      <Text style={styles(currentTheme).emptyText}>
        {t('No favorite items yet') || 'No favorite items yet'}
      </Text>
      <Text style={styles(currentTheme).emptySubText}>
        {t('Add items to your favorites to see them here') || 'Add items to your favorites to see them here'}
      </Text>
      <TouchableOpacity style={styles(currentTheme).emptyButton} onPress={() => navigation.goBack()} activeOpacity={0.8} accessibilityRole='button'>
        <Text style={styles(currentTheme).emptyButtonText}>{tr('Retour', 'Back')}</Text>
      </TouchableOpacity>
    </View>
  )

  const keyExtractor = (item, index) => item.key || `favorite-${item._id}-${index}`

  return (
    <SafeAreaView style={styles(currentTheme).container}>
      <AccountSectionHeader
        currentTheme={currentTheme}
        onBack={() => navigation.goBack()}
        headerText={t('My Favorites') || 'My Favorites'}
        includeSafeArea={false}
      />
      <FlatList
        data={favoriteItems}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles(currentTheme).listContent,
          favoriteItems.length === 0 && styles(currentTheme).emptyListContent
        ]}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={!favoriteFoodsLoading ? renderEmptyComponent : null}
        ListFooterComponent={isLoadingMore ? <ActivityIndicator style={{ marginVertical: 20 }} color={currentTheme?.main} /> : null}
      />
    </SafeAreaView>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: currentTheme?.themeBackground || '#FFFFFF'
    },
    listContent: {
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(12)
    },
    emptyListContent: {
      flexGrow: 1,
      justifyContent: 'center',
      alignItems: 'center'
    },
    emptyContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: scale(32),
      paddingVertical: verticalScale(40)
    },
    emptyIcon: {
      width: scale(76),
      height: scale(76),
      borderRadius: scale(24),
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: verticalScale(18),
      backgroundColor: currentTheme?.singleVendorBrandSubtle
    },
    emptyButton: {
      ...primaryButton(currentTheme),
      alignSelf: 'stretch',
      marginTop: verticalScale(24)
    },
    emptyButtonText: {
      fontSize: scale(16),
      fontWeight: '700',
      color: currentTheme?.singleVendorOnBrand || '#000'
    },
    emptyText: {
      fontSize: scale(20),
      fontWeight: '700',
      color: currentTheme?.fontMainColor || '#333',
      textAlign: 'center',
      marginBottom: verticalScale(8)
    },
    emptySubText: {
      fontSize: scale(14),
      color: currentTheme?.fontSecondColor || '#666',
      textAlign: 'center',
      lineHeight: scale(20)
    }
  })

export default MyFavorites
