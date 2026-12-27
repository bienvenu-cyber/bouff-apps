import React, { useContext, useState } from 'react'
import { StyleSheet, TouchableOpacity, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useNavigation } from '@react-navigation/native'

import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import AuthContext from '../../../context/Auth'
import { theme } from '../../../utils/themeColors'
import { scale, verticalScale } from '../../../utils/scaling'
import { tr } from '../../../utils/tr'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import OrderHistory from '../OrderHistory/OrderHistory'
import Deals from '../Deals/Deals'

// BOUFF : onglet « Commandes » = historique des commandes + promos en cours.
const OrdersTab = () => {
  const navigation = useNavigation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = theme[themeContext.ThemeValue]
  const { token } = useContext(AuthContext)
  const [tab, setTab] = useState('orders')
  const s = styles(currentTheme)

  const tabs = [
    { key: 'orders', label: tr('Mes commandes', 'My orders') },
    { key: 'deals', label: tr('Promos', 'Deals') }
  ]

  return (
    <SafeAreaView edges={['top']} style={s.container}>
      <TextDefault bolder H3 textColor={currentTheme.fontMainColor} style={s.title}>
        {tr('Commandes', 'Orders')}
      </TextDefault>
      <View style={s.pill}>
        {tabs.map((item) => {
          const active = tab === item.key
          return (
            <TouchableOpacity
              key={item.key}
              accessibilityRole='tab'
              accessibilityState={{ selected: active }}
              activeOpacity={0.85}
              onPress={() => setTab(item.key)}
              style={[s.pillItem, active && s.pillItemActive]}
            >
              <TextDefault bold textColor={active ? currentTheme.singleVendorBrandForeground : currentTheme.colorTextMuted}>
                {item.label}
              </TextDefault>
            </TouchableOpacity>
          )
        })}
      </View>

      <View style={s.content}>
        {tab === 'deals'
          ? <Deals embedded />
          : token
            ? <OrderHistory embedded />
            : (
              <View style={s.guest}>
                <TextDefault bold H4 center textColor={currentTheme.fontMainColor}>
                  {tr('Retrouve toutes tes commandes ici', 'Find all your orders here')}
                </TextDefault>
                <TextDefault center textColor={currentTheme.fontSecondColor} style={s.guestText}>
                  {tr('Connecte-toi pour suivre tes commandes en cours et revoir les précédentes.', 'Sign in to track your current orders and see past ones.')}
                </TextDefault>
                <TouchableOpacity
                  accessibilityRole='button'
                  activeOpacity={0.85}
                  onPress={() => navigation.navigate('CreateAccount')}
                  style={s.guestButton}
                >
                  <TextDefault bold textColor={currentTheme.singleVendorOnBrand || '#111111'}>
                    {tr('Se connecter', 'Sign in')}
                  </TextDefault>
                </TouchableOpacity>
              </View>
              )}
      </View>
    </SafeAreaView>
  )
}

const styles = (c) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: c.themeBackground },
    title: { paddingHorizontal: scale(16), paddingTop: verticalScale(10) },
    pill: {
      flexDirection: 'row',
      marginHorizontal: scale(16),
      marginTop: verticalScale(12),
      padding: scale(4),
      borderRadius: scale(20),
      backgroundColor: c.colorBgTertiary || c.gray100,
      borderWidth: 1,
      borderColor: c.colorBorder || 'rgba(0,0,0,0.06)'
    },
    pillItem: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: verticalScale(9),
      borderRadius: scale(16)
    },
    pillItemActive: {
      backgroundColor: c.colorBgPrimary || c.cardBackground,
      borderWidth: 1,
      borderColor: c.singleVendorBrand || '#FF7A1A'
    },
    content: { flex: 1 },
    guest: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: scale(28) },
    guestText: { marginTop: verticalScale(8) },
    guestButton: {
      marginTop: verticalScale(18),
      paddingHorizontal: scale(28),
      paddingVertical: verticalScale(12),
      borderRadius: scale(999),
      backgroundColor: c.singleVendorBrand || '#FF7A1A'
    }
  })

export default OrdersTab
