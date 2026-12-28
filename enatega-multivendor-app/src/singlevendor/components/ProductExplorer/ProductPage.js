import React from 'react'
import { View, StyleSheet } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { useNavigation } from '@react-navigation/native'

import ProductCard from '../ProductCard'
import HorizontalProductsEmptyView from '../HorizontalProductsEmptyView'

// The parent supplies the complete BOUFF catalogue; no second query or
// pagination callback may replace this category's items during scrolling.
const ProductPage = ({ category }) => {
  const navigation = useNavigation()
  const products = category?.items ?? []

  return (
    <View style={styles.page}>
      <FlashList
        data={products}
        keyExtractor={(item) => item.id}
        numColumns={2}
        estimatedItemSize={236}
        contentContainerStyle={{ paddingHorizontal: 4, paddingBottom: 100 }}
        removeClippedSubviews={false}
        renderItem={({ item }) => (
          <ProductCard
            product={{ ...item, categoryId: item?.categoryId || category?.categoryId }}
            onCardPress={() => navigation.navigate('ProductDetails', { productId: item?.id, categoryId: category?.categoryId })}
            layout='grid'
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <HorizontalProductsEmptyView />
          </View>
        }
        showsVerticalScrollIndicator={false}
      />
    </View>
  )
}

export default ProductPage

const styles = StyleSheet.create({
  page: { flex: 1 },
  emptyContainer: { margin: 20 }
})
