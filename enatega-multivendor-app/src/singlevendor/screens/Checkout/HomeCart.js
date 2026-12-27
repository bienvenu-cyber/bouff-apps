import i18next from 'i18next'
import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Feather, Ionicons } from '@expo/vector-icons'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { tr } from '../../../utils/tr'

import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { scale } from '../../../utils/scaling'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import useOrderConfirmation from './useOrderConfirmation'
import useOrderTracking from './useOrderTracking'
import { isSingleVendorPickupOrder } from '../../utils/orderTrackingStatus'
import { orderCardState, orderSteps } from '../../../bouff/orderCard'
import SectionErrorCard from '../../components/SectionErrorCard'

const clock = (value) => new Date(value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

// BOUFF : textes de la carte, en français par défaut, sans notion de livreur.
const cardTexts = (state) => {
  switch (state.key) {
    case 'awaiting_payment':
      return [tr('Paiement en attente', 'Payment pending'), tr('Termine le paiement pour envoyer ta commande en cuisine.', 'Complete the payment to send your order to the kitchen.')]
    case 'preparing':
      return [
        tr('Ta commande est en préparation', 'Your order is being prepared'),
        state.minutesLeft
          ? tr(`Prête dans environ ${state.minutesLeft} min (vers ${clock(state.to)})`, `Ready in about ${state.minutesLeft} min (around ${clock(state.to)})`)
          : tr('La cuisine s’en occupe.', 'The kitchen is on it.')
      ]
    case 'preparing_late':
      return [tr('Ta commande est en préparation', 'Your order is being prepared'), tr('Encore quelques minutes, c’est presque prêt.', 'A few more minutes, almost ready.')]
    case 'ready_pickup':
      return [tr('Ta commande est prête', 'Your order is ready'), tr('Tu peux la retirer au comptoir BOUFF.', 'You can collect it at the BOUFF counter.')]
    case 'ready_delivery':
      return [tr('Ta commande est prête', 'Your order is ready'), tr('Le coursier passe la récupérer.', 'The courier is coming to collect it.')]
    case 'on_the_way':
      return [
        tr('Ta commande est en route', 'Your order is on the way'),
        state.from && state.to
          ? tr(`Arrivée estimée entre ${clock(state.from)} et ${clock(state.to)}`, `Estimated arrival between ${clock(state.from)} and ${clock(state.to)}`)
          : tr('Elle arrive bientôt.', 'It will arrive soon.')
      ]
    case 'done_pickup':
      return [tr('Commande récupérée', 'Order collected'), tr('Merci et bon appétit !', 'Thank you, enjoy!')]
    case 'done_estimated':
      return [tr('Commande terminée automatiquement', 'Order automatically completed'), tr('La remise n’a pas été confirmée.', 'Handover has not been confirmed.')]
    case 'done_delivery':
      return [tr('Commande livrée', 'Order delivered'), tr('Merci et bon appétit !', 'Thank you, enjoy!')]
    case 'cancelled':
      return [tr('Commande annulée', 'Order cancelled'), tr('Cette commande a été annulée.', 'This order was cancelled.')]
    default:
      return [tr('Commande envoyée', 'Order sent'), tr('En attente de confirmation du restaurant.', 'Waiting for the restaurant to confirm.')]
  }
}

const HomeCartSkeleton = ({ currentTheme, themedStyles, timelineSegments }) => (
  <View style={themedStyles.wrapper}>
    <View style={themedStyles.headerRow}>
      <View style={themedStyles.titleWrap}>
        <LoadingSkeleton width='70%' height={scale(20)} borderRadius={scale(6)} />
        <LoadingSkeleton width='58%' height={scale(12)} borderRadius={scale(6)} style={{ marginTop: scale(8) }} />
      </View>
      <View style={themedStyles.foodBadge}>
        <LoadingSkeleton width={scale(22)} height={scale(22)} borderRadius={scale(11)} style={{ backgroundColor: currentTheme.gray200 }} />
      </View>
    </View>

    <View style={themedStyles.progressRow}>
      {Array.from({ length: timelineSegments }).map((_, index) => (
        <LoadingSkeleton
          key={`progress-skeleton-${index}`}
          height={scale(5)}
          borderRadius={scale(999)}
          style={[
            themedStyles.progressSegment,
            index !== timelineSegments - 1 && themedStyles.progressSegmentSpacing
          ]}
        />
      ))}
    </View>

    <View style={themedStyles.metaRow}>
      <LoadingSkeleton width={scale(100)} height={scale(34)} borderRadius={scale(999)} />
      <LoadingSkeleton width={scale(120)} height={scale(34)} borderRadius={scale(999)} style={{ marginLeft: scale(10) }} />
    </View>

    <LoadingSkeleton width='100%' height={scale(12)} borderRadius={scale(6)} style={{ marginTop: scale(14) }} />
  </View>
)

const HomeCart = () => {
  const navigation = useNavigation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = theme[themeContext.ThemeValue]
  const themedStyles = styles(currentTheme)

  const {
    loading,
    error,
    refetch,
    hasActiveOrder,
    orderItems,
    orderNo,
    address,
    initialOrder,
    orderStatus: confirmationStatus
  } = useOrderConfirmation({ isHome: true })

  const { order: liveOrder } = useOrderTracking({
    orderId: initialOrder?._id,
    initialOrder
  })

  const orderStatus = liveOrder?.orderStatus ?? confirmationStatus ?? initialOrder?.orderStatus
  const fulfillmentOrder = liveOrder || initialOrder
  const isPickUpOrder = isSingleVendorPickupOrder(fulfillmentOrder)
  const timelineSegments = orderSteps(isPickUpOrder).length - 1
  const restaurantName = liveOrder?.restaurant?.name ?? initialOrder?.restaurant?.name ?? 'BOUFF'

  // Suivi autonome : l'heure affichée avance toute seule, et la commande est
  // relue régulièrement au cas où la mise à jour en direct n'arrive pas.
  const isFocused = useIsFocused()
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!isFocused) return undefined
    setNow(Date.now())
    refetch?.().catch(() => {})
    const timer = setInterval(() => {
      setNow(Date.now())
      refetch?.().catch(() => {})
    }, 30000)
    return () => clearInterval(timer)
  }, [isFocused])
  const deliveryAddress = isPickUpOrder
    ? liveOrder?.restaurant?.address ?? initialOrder?.restaurant?.address
    : address ?? liveOrder?.deliveryAddress?.deliveryAddress ?? initialOrder?.deliveryAddress?.deliveryAddress
  const activeOrderNumber =
    liveOrder?.orderId ??
    initialOrder?.orderId ??
    orderNo

  const itemCount = useMemo(() => {
    const items = orderItems?.length ? orderItems : (liveOrder?.items || initialOrder?.items || [])
    return items.reduce((sum, item) => sum + (item?.quantity || 0), 0)
  }, [orderItems, liveOrder?.items, initialOrder?.items])

  if (loading) {
    return <HomeCartSkeleton currentTheme={currentTheme} themedStyles={themedStyles} timelineSegments={timelineSegments} />
  }

  if (error) {
    return (
      <SectionErrorCard
        compact
        title={i18next.t('Active order')}
        message={tr('Votre commande en cours n’a pas pu être chargée.', 'Your active order could not be loaded.')}
        onRetry={refetch}
      />
    )
  }

  if (!hasActiveOrder && !initialOrder) {
    return null
  }

  const state = orderCardState({
    status: orderStatus,
    isPickup: isPickUpOrder,
    eta: liveOrder?.eta ?? initialOrder?.eta,
    autoClosedAt: liveOrder?.autoClosedAt ?? initialOrder?.autoClosedAt,
    now
  })
  const progressCount = state.step
  const [title, subtitle] = cardTexts(state)
  const openLabel = tr(`Voir la commande ${activeOrderNumber || ''}`, `Open order ${activeOrderNumber || ''}`)
  const openOrderDetails = () => {
    if (!activeOrderNumber) return
    navigation.navigate('OrderConfirmation', {
      orderId: activeOrderNumber
    })
  }

  return (
    <View style={themedStyles.wrapper}>
      <Pressable
        accessibilityRole='button'
        accessibilityLabel={openLabel}
        disabled={!activeOrderNumber}
        onPress={openOrderDetails}
        style={({ pressed }) => pressed && themedStyles.wrapperPressed}
      >
        <View style={themedStyles.headerRow}>
          <View style={themedStyles.titleWrap}>
            <TextDefault bold style={themedStyles.title}>
              {title}
            </TextDefault>
            <TextDefault style={themedStyles.subtitle}>
              {subtitle}
            </TextDefault>
          </View>

          <View style={themedStyles.foodBadge}>
            <Ionicons name='fast-food-sharp' size={scale(22)} color={currentTheme.singleVendorBrandForeground} />
          </View>
        </View>

        <View style={themedStyles.progressRow}>
          {Array.from({ length: timelineSegments }).map((_, item) => (
            <View
              key={item}
              style={[
                themedStyles.progressSegment,
                item !== timelineSegments - 1 && themedStyles.progressSegmentSpacing,
                item < progressCount && themedStyles.progressSegmentActive
              ]}
            />
          ))}
        </View>
      </Pressable>

      <ScrollView
        horizontal
        nestedScrollEnabled
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={themedStyles.actionsRow}
      >
        <View style={[themedStyles.actionPill, themedStyles.actionPillSpacing]}>
          <Feather name='hash' size={scale(18)} color={currentTheme.fontMainColor} />
          <TextDefault style={themedStyles.actionText} numberOfLines={1}>
            {orderNo || initialOrder?.orderId || '--'}
          </TextDefault>
        </View>

        <View style={[themedStyles.actionPill, themedStyles.actionPillSpacing]}>
          <Ionicons name='restaurant-outline' size={scale(18)} color={currentTheme.fontMainColor} />
          <TextDefault style={themedStyles.actionText} numberOfLines={1}>
            {restaurantName}
          </TextDefault>
        </View>

        <View style={themedStyles.actionPill}>
          <Feather name='shopping-bag' size={scale(18)} color={currentTheme.fontMainColor} />
          <TextDefault style={themedStyles.actionText} numberOfLines={1}>
            {itemCount} {itemCount === 1 ? tr('article', 'item') : tr('articles', 'items')}
          </TextDefault>
        </View>
      </ScrollView>

      {!!deliveryAddress && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={openLabel}
          disabled={!activeOrderNumber}
          onPress={openOrderDetails}
          style={({ pressed }) => [
            themedStyles.addressRow,
            pressed && themedStyles.wrapperPressed
          ]}
        >
          <Ionicons name='location-outline' size={scale(16)} color={currentTheme.colorTextMuted || currentTheme.fontSecondColor} />
          <TextDefault numberOfLines={2} style={themedStyles.addressText}>
            {deliveryAddress}
          </TextDefault>
        </Pressable>
      )}
    </View>
  )
}

const styles = (themeColors) =>
  StyleSheet.create({
    wrapper: {
      marginTop: scale(14),
      marginHorizontal: scale(12),
      padding: scale(16),
      borderRadius: scale(18),
      backgroundColor: themeColors.cardBackground,
      borderWidth: 1,
      borderColor: themeColors.newBorderColor2 || themeColors.newBorderColor,
      shadowColor: themeColors.shadowColor,
      shadowOpacity: 0.08,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      overflow: 'hidden'
    },
    wrapperPressed: {
      opacity: 0.86,
      transform: [{ scale: 0.995 }]
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start'
    },
    titleWrap: {
      flex: 1,
      paddingRight: scale(12)
    },
    title: {
      color: themeColors.fontMainColor,
      fontSize: scale(15),
      lineHeight: scale(21)
    },
    subtitle: {
      marginTop: scale(6),
      color: themeColors.colorTextMuted || themeColors.fontSecondColor,
      fontSize: scale(11),
      lineHeight: scale(16)
    },
    foodBadge: {
      width: scale(46),
      height: scale(46),
      borderRadius: scale(23),
      backgroundColor: themeColors.colorBgTertiary || themeColors.gray100,
      alignItems: 'center',
      justifyContent: 'center'
    },
    progressRow: {
      marginTop: scale(14),
      flexDirection: 'row'
    },
    progressSegment: {
      flex: 1,
      height: scale(5),
      borderRadius: scale(999),
      backgroundColor: themeColors.gray200
    },
    progressSegmentSpacing: {
      marginRight: scale(8)
    },
    progressSegmentActive: {
      backgroundColor: themeColors.singleVendorBrand
    },
    actionsRow: {
      marginTop: scale(16),
      flexDirection: 'row',
      paddingRight: scale(6)
    },
    actionPill: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: scale(14),
      paddingVertical: scale(10),
      borderRadius: scale(999),
      backgroundColor: themeColors.colorBgTertiary || themeColors.gray100,
      maxWidth: scale(220)
    },
    actionPillSpacing: {
      marginRight: scale(10)
    },
    actionText: {
      marginLeft: scale(8),
      color: themeColors.fontMainColor,
      fontSize: scale(11)
    },
    addressRow: {
      marginTop: scale(14),
      flexDirection: 'row',
      alignItems: 'flex-start'
    },
    addressText: {
      marginLeft: scale(8),
      flex: 1,
      color: themeColors.colorTextMuted || themeColors.fontSecondColor,
      fontSize: scale(12),
      lineHeight: scale(18)
    },
    metaRow: {
      marginTop: scale(16),
      flexDirection: 'row',
      alignItems: 'center'
    }
  })

export default HomeCart
