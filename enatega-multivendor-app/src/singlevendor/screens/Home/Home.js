import { View, Text, ActivityIndicator, Animated, Platform, StatusBar, FlatList, RefreshControl } from 'react-native'
import { Feather } from '@expo/vector-icons'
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
  // Une actualisation ratée (réseau faible) ne doit jamais vider un menu déjà affiché.
  const menuFailed = !!error && !categoriesData.length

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
  const [headerHeight, setHeaderHeight] = useState(130)
  // Tout l'en-tête (logo, quartier, recherche) part avec la page quand on
  // descend et revient dès qu'on remonte, même au milieu de la page.
  const headerShift = useMemo(
    () => Animated.multiply(
      Animated.diffClamp(scrollY.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolateLeft: 'clamp' }), 0, headerHeight),
      -1
    ),
    [scrollY, headerHeight]
  )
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
            <View style={styles(currentTheme).serviceLine}>
              <Feather name='map-pin' size={14} color={currentTheme.singleVendorBrandForeground} />
              <Text style={styles(currentTheme).serviceText}>Parakou</Text>
              <View style={styles(currentTheme).serviceDivider} />
              <Text style={styles(currentTheme).serviceText}>Livraison <Text style={styles(currentTheme).servicePrice}>500 F</Text></Text>
            </View>
            {orderConfirmation}
          </>
            )
          : (
          <OfflineBanner currentTheme={currentTheme} t={t} />
            )}
        {loading && !categoriesData.length
          ? <HomeCategoriesSkeleton />
          : menuFailed
            ? (
            <SectionErrorCard
              title={t('categories', { defaultValue: 'Categories' })}
              onRetry={refetch}
            />
              )
            : <HorizontalCategoriesList categoriesData={categoriesData} premium />}
        <DiscoveryDeals premium />
      </View>
    ),
    [isConnected, bannersData, bannersLoading, bannersError, orderConfirmation, currentTheme, t, categoriesData, loading, menuFailed, refetch, refetchBanners]
  )
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={styles(currentTheme).container}
    >
      <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.FlatList
        ref={listRef}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps='handled'
        keyboardDismissMode='on-drag'
        data={searching ? results : (menuFailed ? [] : categoriesData)}
        removeClippedSubviews={false}
        renderItem={({ item }) => searching
          ? <ProductCard premium product={item} containerStyles={{ width: 'auto', marginHorizontal: 16, marginBottom: 14 }} onCardPress={(productId, categoryId) => navigation.navigate('ProductDetails', { productId, categoryId })} />
          : <WrapperHorizontalProductsList premium data={item} listTitle={item?.name} />}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 100 }}
        ListHeaderComponent={searching ? <View style={{ padding: 16 }}><Text accessibilityLiveRegion='polite' style={{ color: currentTheme.fontMainColor, fontWeight: '700' }}>{results.length} résultat{results.length > 1 ? 's' : ''}</Text></View> : listHeader}
        ListEmptyComponent={searching ? <View style={{ padding: 24 }}>
          {catalog.loading && !allProducts.length ? <ActivityIndicator color='#FF7A1A' /> : <Text style={{ color: currentTheme.fontMainColor }}>{catalog.error && !allProducts.length ? 'Le menu ne peut pas être chargé. Tire vers le bas pour réessayer.' : 'Aucun plat trouvé. Essaie un autre mot, comme panini ou poulet.'}</Text>}
        </View> : null}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { handleRefresh(); catalog.refetch().catch(() => {}) }} tintColor={spinnerColor} colors={[spinnerColor]} progressViewOffset={headerHeight} />}
      />
      {/* Pendant une recherche, le champ reste visible pour voir ce qu'on tape. */}
      <Animated.View
        onLayout={event => setHeaderHeight(Math.round(event.nativeEvent.layout.height))}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, transform: [{ translateY: searching ? 0 : headerShift }] }}
      >
        <SmartHomeHeader currentTheme={currentTheme} dark={themeContext.ThemeValue === 'Dark'} location={location} onOpen={onOpen} query={query} onChangeText={onSearchChange} />
      </Animated.View>
      </View>

      <FloatingCartButton inTab />

      <MainModalize modalRef={modalRef} currentTheme={currentTheme} isLoggedIn={isLoggedIn} addressIcons={addressIcons} modalHeader={modalHeader} modalFooter={modalFooter} setAddressLocation={setAddressLocation} profile={profile} location={location} />
    </SafeAreaView>
  )
}

export default Home
