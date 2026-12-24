import { View, Text, ActivityIndicator, Animated, Platform, StatusBar, FlatList, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React, { useLayoutEffect, useContext, useMemo, useRef, useState } from 'react'

import { useFocusEffect, useNavigation } from '@react-navigation/native'
import HorizontalCategoriesList from '../../components/HorizontalCategoriesList'
import HomeBanner from '../../components/Home/HomeBanner'
import OfflineBanner from '../../components/Home/OfflineBanner'
import useHome from './useHome'
import WrapperHorizontalProductsList from '../../components/WrapperHorizontalProductsList'

import { useQuery } from '@apollo/client'
import { GET_ALL_CATEGORIES_WITH_SUBCATEGORIES_DATA } from '../../apollo/queries'
import { searchMenu } from '../../../bouff/menuSearch'
import SmartHomeHeader from '../../components/Home/SmartHomeHeader'
import ProductCard from '../../components/ProductCard'
import MainModalize from '../../../components/Main/Modalize/MainModalize'
import styles from './Styles'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'

import useCart from '../Cart/useCart'
import AddressModalHeader from '../../components/Home/AddressModalHeader'
import AddressModalFooter from '../../components/Home/AddressModalFooter'
import OrderConfirmation from '../Checkout/OrderConfirmation'
import { usePullToRefresh } from '../../hooks/usePullToRefresh'
import useAutoLocation from '../../hooks/useAutoLocation'
import SectionErrorCard from '../../components/SectionErrorCard'
import DiscoveryDeals from '../../components/Home/DiscoveryDeals'
import FloatingCartButton from '../../components/Cart/FloatingCartButton'
import { HomeBannerSkeleton, HomeCategoriesSkeleton } from '../../components/Home/HomeSectionSkeletons'

const Home = () => {
  const {
    data,
    error,
    currentTheme,
    t,
    isLoggedIn,
    profile,
    addressIcons,
    location,
    setAddressLocation,
    onOpen,
    modalRef,
    loading,
    bannersData,
    bannersLoading,
    bannersError,
    isConnected,
    refetch,
    refetchBanners
  } = useHome()
  const { refreshing, handleRefresh, spinnerColor } = usePullToRefresh([refetch])
  useCart()
  useAutoLocation()
  const categoriesData = data?.getRestaurantCategoriesSingleVendor ?? []

  const navigation = useNavigation()
  const themeContext = useContext(ThemeContext)

  useFocusEffect(() => {
    if (Platform.OS === 'android') {
      StatusBar.setBackgroundColor(currentTheme.themeBackground)
    }
    StatusBar.setBarStyle(themeContext.ThemeValue === 'Dark' ? 'light-content' : 'dark-content')
  })

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false })
  }, [navigation])

  const [query, setQuery] = useState('')
  const listRef = useRef(null)
  const scrollY = useRef(new Animated.Value(0)).current
  // diffClamp follows direction: compact down, reveal up, including mid-page.
  const collapse = useMemo(() => Animated.diffClamp(scrollY, 0, 64), [scrollY])
  const catalog = useQuery(GET_ALL_CATEGORIES_WITH_SUBCATEGORIES_DATA, {
    fetchPolicy: 'cache-and-network', nextFetchPolicy: 'cache-first'
  })
  const allProducts = useMemo(() => {
    const seen = new Set()
    return (catalog.data?.getAllCategoriesWithSubCategoriesDataSeeAllSingleVendor || []).flatMap(category =>
      (category.items || []).filter(item => {
        if (seen.has(item.id)) return false
        seen.add(item.id)
        return true
      }).map(item => ({ ...item, categoryId: category.categoryId, categoryName: category.categoryName }))
    )
  }, [catalog.data])
  const results = useMemo(() => searchMenu(allProducts, query), [allProducts, query])
  const searching = !!query.trim()
  const onSearchChange = text => {
    setQuery(text)
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
    scrollY.setValue(0)
  }

  const modalHeader = () => <AddressModalHeader onClose={() => modalRef.current.close()}></AddressModalHeader>

  const modalFooter = () => <AddressModalFooter onClose={() => modalRef.current.close()}></AddressModalFooter>

  const orderConfirmation = useMemo(() => <OrderConfirmation isHome={true} />, [])
  const listHeader = useMemo(
    () => (
      <View style={styles(currentTheme).listHeader}>
        {isConnected
          ? (
          <>
            {/* BOUFF : la bannière principale reste visible même si les pubs ne chargent pas. */}
            <HomeBanner banners={bannersError ? [] : (bannersData?.banners || [])} />
            {orderConfirmation}
          </>
            )
          : (
          <OfflineBanner currentTheme={currentTheme} t={t} />
            )}
        {loading && !categoriesData.length
          ? <HomeCategoriesSkeleton />
          : error
            ? (
            <SectionErrorCard
              title={t('categories', { defaultValue: 'Categories' })}
              onRetry={refetch}
            />
              )
            : <HorizontalCategoriesList categoriesData={categoriesData} />}
        <DiscoveryDeals />
      </View>
    ),
    [isConnected, bannersData, bannersLoading, bannersError, orderConfirmation, currentTheme, t, categoriesData, loading, error, refetch, refetchBanners]
  )
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles(currentTheme).container}
    >
      <SmartHomeHeader currentTheme={currentTheme} location={location} onOpen={onOpen} query={query} onChangeText={onSearchChange} collapse={collapse} />
      <FlatList
        ref={listRef}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: false })}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps='handled'
        keyboardDismissMode='on-drag'
        data={searching ? results : (error ? [] : categoriesData)}
        renderItem={({ item }) => searching
          ? <ProductCard product={item} containerStyles={{ width: 'auto', marginHorizontal: 16, marginBottom: 14 }} onCardPress={(productId, categoryId) => navigation.navigate('ProductDetails', { productId, categoryId })} />
          : <WrapperHorizontalProductsList data={item} listTitle={item?.name} />}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 80 }}
        ListHeaderComponent={searching ? <View style={{ padding: 16 }}><Text accessibilityLiveRegion='polite' style={{ color: currentTheme.fontMainColor, fontWeight: '700' }}>{results.length} résultat{results.length > 1 ? 's' : ''}</Text></View> : listHeader}
        ListEmptyComponent={searching ? <View style={{ padding: 24 }}>
          {catalog.loading && !allProducts.length ? <ActivityIndicator color='#FF7A1A' /> : <Text style={{ color: currentTheme.fontMainColor }}>{catalog.error && !allProducts.length ? 'Le menu ne peut pas être chargé. Tire vers le bas pour réessayer.' : 'Aucun plat trouvé. Essaie un autre mot, comme panini ou poulet.'}</Text>}
        </View> : null}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { handleRefresh(); catalog.refetch().catch(() => {}) }} tintColor={spinnerColor} colors={[spinnerColor]} />}
      />

      <FloatingCartButton inTab />

      <MainModalize modalRef={modalRef} currentTheme={currentTheme} isLoggedIn={isLoggedIn} addressIcons={addressIcons} modalHeader={modalHeader} modalFooter={modalFooter} setAddressLocation={setAddressLocation} profile={profile} location={location} />
    </SafeAreaView>
  )
}

export default Home
