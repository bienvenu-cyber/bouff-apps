import React from 'react'
import { View, FlatList, StyleSheet } from 'react-native'
import { useNavigation } from '@react-navigation/native'

import ProductCard from '../ProductCard'
import HorizontalProductsEmptyView from '../HorizontalProductsEmptyView'

// The parent supplies the complete BOUFF catalogue; no second query or
// pagination callback may replace this category's items during scrolling.
const ProductPage = ({ category }) => {
  const navigation = useNavigation()
  const items = category?.items ?? []
  // Nombre impair : une case vide garde la dernière carte à la bonne largeur.
  const products = items.length % 2 ? [...items, { id: '__spacer', spacer: true }] : items

  return (
    <View style={styles.page}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={{ paddingHorizontal: 4, paddingBottom: 100 }}
        removeClippedSubviews={false}
        renderItem={({ item }) => item.spacer
          ? <View style={styles.spacer} />
          : (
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
  spacer: { flex: 1, marginHorizontal: 6 },
  emptyContainer: { margin: 20 }
})
