import React, { useState, useContext, useLayoutEffect, useMemo, useEffect, useRef } from 'react'
import { View, ScrollView, TouchableOpacity, Platform, StatusBar, ActivityIndicator, RefreshControl } from 'react-native'
import { AntDesign, Feather } from '@expo/vector-icons'
import { useFocusEffect, useIsFocused, useNavigation } from '@react-navigation/native'
import { HeaderBackButton } from '@react-navigation/elements'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import ConfigurationContext from '../../../context/Configuration'
import { theme } from '../../../utils/themeColors'
import { scale } from '../../../utils/scaling'
import { textStyles } from '../../../utils/textStyles'

import { OrderStatusTimeline, OrderItemsSection, OrderStatusHero, OrderPlaceCard, OrderReceiptCard } from '../../components/Checkout/OrderConfirmation'

import OrderSummary from '../../components/Checkout/OrderSummary'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import styles from './OrderConfirmationStyles'

import useOrderConfirmation from './useOrderConfirmation'
import useOrderTracking from './useOrderTracking' // ✅ NEW
import { ORDER_STATUS_ENUM } from '../../../utils/enums'
import useAddToCart from '../ProductDetails/useAddToCart'
import OrderSummarySkeleton from './OrderSummarySkeleton'
import OrderStatusSkeleton from '../../components/Checkout/OrderConfirmation/OrderStatusSkeleton'
import { LocationContext } from '../../../context/Location'
import HomeCart from './HomeCart'
import { usePullToRefresh } from '../../hooks/usePullToRefresh'
import { isSingleVendorPickupOrder } from '../../utils/orderTrackingStatus'
import { tr } from '../../../utils/tr'
import { orderCardState, orderStepTimes, receiptActions } from '../../../bouff/orderCard'
import { confirmReceived, reportNotReceived } from '../../../bouff/orders'
import { loadMenu } from '../../../bouff/catalog'
import UserContext from '../../../context/User'
import { primaryButton } from '../../../bouff/ui'
// import { ORDER_STATUS_ENUM } from '../../utils/enums'

const OrderConfirmationScreen = (props) => {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()

  const orderId = props?.route?.params?.orderId
  const orderData = props?.route?.params?.orderData || {}

  const configuration = useContext(ConfigurationContext)
  const themeContext = useContext(ThemeContext)

  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const currencySymbol = configuration?.currencySymbol || 'FCFA'

  // Add to cart hook – navigate to cart once when reorder succeeds (callback avoids navigation during render)
  const { addItemToCart, updateUserCartLoading } = useAddToCart({
    foodId: null,
    onCartUpdateSuccess: () => navigation.navigate('Cart')
  })

  // ----------------------------------
  // 1️⃣ Base order fetch (REST-like)
  // ----------------------------------
  const {
    loading,
    error,
    refetch,

    subtotal,
    deliveryFee,
    serviceFee,
    minimumOrderFee,
    total,

    deliveryDiscount,
    originalDeliveryCharges,
    freeDeliveriesRemaining,
    couponDiscountAmount,
    couponApplied,
    priorityDeliveryFee,
    isPriority,
    tipAmount,

    addressLabel: userAddressLabel,
    address: userAddress,
    customerLocation,
    orderItems,
    initialOrder,
    orderNo,
    creditsUsed,
    scheduledAt,
    reviewRating
    // riderPhone
  } = useOrderConfirmation({ orderId })

  // ----------------------------------
  // 2️⃣ Real-time tracking (SUBSCRIPTION)
  // ----------------------------------
  const { order: liveOrder, tracking } = useOrderTracking({
    orderId,
    initialOrder
  })

  const orderStatus = liveOrder?.orderStatus || initialOrder?.orderStatus || orderData?.orderStatus
  const { profile } = useContext(UserContext)
  // BOUFF : une commande Mobile Money non payée se règle par FeexPay depuis le suivi.
  const openPayment = () => {
    const source = { ...(orderData || {}), ...(initialOrder || {}), ...(liveOrder || {}) }
    navigation.navigate('FeexPay', {
      doneRoute: 'OrderConfirmation',
      order: {
        _id: source._id,
        orderId: source.orderId || orderNo,
        orderAmount: source.orderAmount ?? total,
        paymentDeadline: source.paymentDeadline,
        user: { name: source.user?.name || profile?.name, phone: source.user?.phone || profile?.phone }
      }
    })
  }
  const currentReviewRating = liveOrder?.reviewRating ?? reviewRating ?? initialOrder?.reviewRating ?? null
  const currentScheduledAt = liveOrder?.scheduledAt ?? scheduledAt ?? initialOrder?.scheduledAt ?? null
  const publicOrderId = liveOrder?.orderId || initialOrder?.orderId || orderData?.orderId || orderNo
  const routeOrderId = typeof orderId === 'string' && !/^[a-f\d]{24}$/i.test(orderId)
    ? orderId
    : null
  const displayOrderId = String(publicOrderId || routeOrderId || '').replace(/^#/, '')
  const fulfillmentOrder = liveOrder || initialOrder || orderData
  const isPickUpOrder = isSingleVendorPickupOrder(fulfillmentOrder)
  const eta = tracking?.eta || liveOrder?.eta || initialOrder?.eta || (
    isPickUpOrder && fulfillmentOrder?.completionTime
      ? { windowStartAt: fulfillmentOrder.completionTime, windowEndAt: fulfillmentOrder.completionTime }
      : null
  )
  // const riderLocation =
  //   {
  //     longitude: parseFloat(liveOrder?.rider?.location?.coordinates[0]) ?? undefined,
  //     latitude: parseFloat(liveOrder?.rider?.location?.coordinates[1]) ?? undefined
  //   }
  const { refreshing, handleRefresh, spinnerColor } = usePullToRefresh([refetch])

  const restaurantName = fulfillmentOrder?.restaurant?.name || 'BOUFF'
  const place = isPickUpOrder ? restaurantName : (userAddress || userAddressLabel || tr('Ton adresse', 'Your address'))
  const placeDetails = isPickUpOrder ? (fulfillmentOrder?.restaurant?.address || '') : (userAddress && userAddressLabel ? userAddressLabel : '')

  // Téléphone du restaurant (fiche BOUFF) pour le bouton d'appel.
  const [restaurantPhone, setRestaurantPhone] = useState('0199927442')
  useEffect(() => {
    let active = true
    loadMenu()
      .then((menu) => { if (active && menu?.restaurant?.phone) setRestaurantPhone(menu.restaurant.phone) })
      .catch(() => {})
    return () => { active = false }
  }, [])
  // ----------------------------------
  // 3️⃣ Derived UI states
  // ----------------------------------
  const isDelivered = useMemo(() => orderStatus === ORDER_STATUS_ENUM.DELIVERED || orderStatus === ORDER_STATUS_ENUM.COMPLETED, [orderStatus])

  const isCancelled = useMemo(() => orderStatus === ORDER_STATUS_ENUM.CANCELLED || orderStatus === ORDER_STATUS_ENUM.CANCELLEDBYREST, [orderStatus])

  const [summaryExpanded, setSummaryExpanded] = useState(false)
  const hasNavigatedRef = useRef(false)

  // La page suit la commande toute seule : relecture toutes les 30 s tant
  // qu'elle n'est pas terminée, et le temps restant avance avec l'horloge.
  const [now, setNow] = useState(Date.now())
  const isFocused = useIsFocused()
  useEffect(() => {
    if (!isFocused || isDelivered || isCancelled) return undefined
    const id = setInterval(() => {
      setNow(Date.now())
      refetch?.().catch(() => {})
    }, 30000)
    return () => clearInterval(id)
  }, [isFocused, isDelivered, isCancelled, refetch])

  const autoClosedAt = liveOrder?.autoClosedAt ?? initialOrder?.autoClosedAt ?? null
  // Réception dite par le client : la fin automatique n'est qu'une estimation
  // tant qu'il ne l'a pas confirmée.
  const [receipt, setReceipt] = useState({ confirmedAt: null, issueAt: null })
  const deliveredAt = receipt.confirmedAt ?? liveOrder?.deliveredAt ?? initialOrder?.deliveredAt ?? null
  const issueAt = receipt.issueAt ?? liveOrder?.customerIssueAt ?? initialOrder?.customerIssueAt ?? null
  const awaitingReceipt = !!autoClosedAt && !deliveredAt
  const cardState = orderCardState({ status: receipt.confirmedAt ? 'DELIVERED' : orderStatus, isPickup: isPickUpOrder, eta, autoClosedAt, deliveredAt, now })
  const actions = receiptActions({ status: receipt.confirmedAt ? 'DELIVERED' : orderStatus, isPickup: isPickUpOrder, autoClosedAt, deliveredAt, issueAt })
  const receiptOrderNumber = publicOrderId || orderNo
  const confirmReceipt = async () => {
    await confirmReceived(receiptOrderNumber)
    setReceipt((current) => ({ ...current, confirmedAt: new Date().toISOString() }))
    refetch?.().catch(() => {})
  }
  const reportReceipt = async () => {
    await reportNotReceived(receiptOrderNumber)
    setReceipt((current) => ({ ...current, issueAt: new Date().toISOString() }))
    refetch?.().catch(() => {})
  }
  const stepTimes = orderStepTimes({ ...(initialOrder || {}), ...(liveOrder || {}), orderStatus }, isPickUpOrder)

  // ----------------------------------
  // 4️⃣ Navigate to FeedBack when delivered
  // ----------------------------------
  useEffect(() => {
    if ((isDelivered || receipt.confirmedAt) && !awaitingReceipt && currentReviewRating == null && !hasNavigatedRef.current) {
      hasNavigatedRef.current = true
      const timeoutId = setTimeout(() => {
        navigation.navigate('FeedBack', { isDelivered: true, orderId: publicOrderId || orderNo })
      }, 3000)

      return () => {
        clearTimeout(timeoutId)
      }
    }
  }, [isDelivered, receipt.confirmedAt, awaitingReceipt, currentReviewRating, navigation, orderId, publicOrderId, orderNo])

  // ----------------------------------
  // 5️⃣ StatusBar handling
  // ----------------------------------
  useFocusEffect(
    React.useCallback(() => {
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor(currentTheme.menuBar)
      }
      StatusBar.setBarStyle(themeContext.ThemeValue === 'Dark' ? 'light-content' : 'dark-content')
    }, [currentTheme, themeContext])
  )

  // ----------------------------------
  // 6️⃣ Header config
  // ----------------------------------
  useLayoutEffect(() => {
    props?.navigation.setOptions({
      title: isDelivered ? tr('Ta commande', 'Your order') : tr('Suivi de commande', 'Order tracking'),

      headerRight: isDelivered
        ? null
        : () => (
            <TouchableOpacity onPress={() => navigation.navigate('CustomerSupport')} hitSlop={12} style={styles(currentTheme).helpButton}>
              <Feather name='help-circle' size={24} color={currentTheme.fontMainColor} />
            </TouchableOpacity>
          ),

      headerTitleAlign: 'center',
      headerTitleStyle: {
        color: currentTheme.newFontcolor,
        ...textStyles.H4,
        ...textStyles.Bolder
      },

      headerStyle: {
        backgroundColor: currentTheme.newheaderBG,
        shadowColor: 'transparent',
        elevation: 0,
        borderBottomWidth: 0,
        height: scale(100)
      },

      headerLeft: () => (
        <HeaderBackButton
          truncatedLabel=''
          backImage={() => (
            <View style={{ marginLeft: scale(8) }}>
              <View style={styles(currentTheme).backButton}>{isDelivered ? <Feather name='x' size={20} color={currentTheme.fontMainColor} /> : <AntDesign name='arrowleft' size={20} color={currentTheme.fontMainColor} />}</View>
            </View>
          )}
          onPress={() => {
            if (navigation.canGoBack()) navigation.goBack()
            else navigation.navigate('Cart')
          }}
        />
      )
    })
  }, [currentTheme, isDelivered])

  const handleOrderAgain = () => {
    if (!orderItems || orderItems.length === 0) {
      return
    }

    // Build array of items in the required format
    const itemsArray = orderItems
      .filter((item) => item.food && item.variation?._id)
      .map((item) => {
        const foodId = item.food
        const variationId = item.variation?._id
        const quantity = item.quantity || item.foodQuantity || 1
        const addons = item.addons || []

        return {
          _id: foodId,
          categoryId: '123',
          variation: {
            _id: variationId,
            addons,
            count: quantity
          }
        }
      })

    // Add all items to cart at once if we have valid items
    if (itemsArray.length > 0) {
      // Use the first item's data for the function signature, but pass the full array
      const firstItem = orderItems.find((item) => item.food && item.variation?._id)
      if (firstItem) {
        const foodId = firstItem.food
        const variationId = firstItem.variation?._id
        const quantity = firstItem.quantity || firstItem.foodQuantity || 1
        const addons = firstItem.addons || []
        addItemToCart(foodId, '', variationId, addons, quantity, itemsArray)
      }
    }

    // Navigate to cart screen
  }

  // ----------------------------------
  // 7️⃣ UI
  // ----------------------------------
  const orderStatusContent = loading
    ? <OrderStatusSkeleton />
    : (
      <>
        <OrderStatusHero state={cardState} isPickUpOrder={isPickUpOrder} />
        {!isCancelled && !autoClosedAt && <OrderStatusTimeline currentStatus={orderStatus} isPickUpOrder={isPickUpOrder} statusTimes={stepTimes} />}
      </>
      )

  return (
    <View style={styles(currentTheme).mainContainer}>
      <ScrollView style={styles().scrollView} contentContainerStyle={styles().contentContainer} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={spinnerColor} colors={[spinnerColor]} />}>
        {!!displayOrderId && (
          <View style={styles(currentTheme).orderIdRow}>
            <Feather name='hash' size={scale(15)} color={currentTheme.fontSecondColor} />
            <TextDefault bold style={styles(currentTheme).orderIdText} textColor={currentTheme.fontSecondColor}>
              {tr('Commande', 'Order')} {displayOrderId}
            </TextDefault>
          </View>
        )}

        {!!currentScheduledAt && (
          <View style={styles(currentTheme).orderIdRow}>
            <Feather name='calendar' size={scale(15)} color={currentTheme.fontSecondColor} />
            <TextDefault bold style={styles(currentTheme).orderIdText} textColor={currentTheme.fontSecondColor}>
              {`Programmée pour ${new Date(currentScheduledAt).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`}
            </TextDefault>
          </View>
        )}

        {tipAmount > 0 && (
          <View style={styles(currentTheme).orderIdRow}>
            <Feather name='gift' size={scale(15)} color={currentTheme.fontSecondColor} />
            <TextDefault bold style={styles(currentTheme).orderIdText} textColor={currentTheme.fontSecondColor}>
              {`Pourboire livreur : ${tipAmount} ${currencySymbol}`}
            </TextDefault>
          </View>
        )}

        {orderStatusContent}

        {!loading && cardState.key === 'awaiting_payment' && (
          <TouchableOpacity accessibilityRole='button' activeOpacity={0.8} onPress={openPayment} style={[primaryButton(currentTheme), { marginHorizontal: scale(16), marginBottom: scale(12) }]}>
            <TextDefault H4 bold center textColor='#000000'>Payer par Mobile Money</TextDefault>
          </TouchableOpacity>
        )}

        {!loading && !isCancelled && <OrderReceiptCard actions={actions} isPickUpOrder={isPickUpOrder} onConfirm={confirmReceipt} onReport={reportReceipt} />}

        <OrderPlaceCard isPickUpOrder={isPickUpOrder} place={place} address={placeDetails} phone={restaurantPhone} />

        {/* ORDER ITEMS */}
        <OrderItemsSection items={orderItems} currencySymbol={currencySymbol} initialExpanded={false} />

        <View style={{ height: scale(16) }} />
{/* </>
        )} */}
      </ScrollView>

      {/* STICKY SUMMARY */}
      <View style={styles(currentTheme).stickyBottomContainer}>
        {loading ? <OrderSummarySkeleton /> : <OrderSummary creditsUsed={creditsUsed} priorityDeliveryFee={isPriority ? priorityDeliveryFee : 0} couponDiscountAmount={couponApplied ? couponDiscountAmount : 0} minimumOrderFee={minimumOrderFee} freeDeliveriesRemaining={freeDeliveriesRemaining} subtotal={subtotal} deliveryFee={deliveryFee} serviceFee={serviceFee} deliveryDiscount={deliveryDiscount ?? 0} originalDeliveryCharges={originalDeliveryCharges} tipAmount={tipAmount} total={total} currencySymbol={currencySymbol} expanded={summaryExpanded} onToggleExpanded={() => setSummaryExpanded(!summaryExpanded)} />}

        {(isDelivered || isCancelled) && (
          <TouchableOpacity style={styles(currentTheme).orderAgainButton} onPress={handleOrderAgain}>
            {updateUserCartLoading
              ? (
              <ActivityIndicator size='small' color={currentTheme.white} />
                )
              : (
              <TextDefault H4 textColor={currentTheme.white} center bold>
                {tr('Commander à nouveau', 'Order again')}
              </TextDefault>
                )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  )
}

const OrderConfirmation = (props) => {
  if (props?.isHome) {
    return <HomeCart {...props} />
  }

  return <OrderConfirmationScreen {...props} />
}

export default OrderConfirmation
