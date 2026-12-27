import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native'
import React, { useContext, useEffect, useState } from 'react'
import { BlurView } from 'expo-blur'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { theme } from '../../utils/themeColors'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { useTranslation } from 'react-i18next'

import CreateAccount from '../../screens/CreateAccount/CreateAccount'
import Profile from '../screens/Profile/Profile'
import Home from '../screens/Home/Home'
import OrdersTab from '../screens/Orders/OrdersTab'
import Cart from '../screens/Cart/Cart'
import Browse from '../screens/Browse/Browse'
import { BottomTabBar, createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import BottomTabIcon from '../../components/BottomTabIcon/BottomTabIcon'
import RestaurantScheduleTime from '../components/RestaurantScheduleTime/RestaurantScheduleTime'
import ModeProfileTab from '../../components/VendorModeToggle/ModeProfileTab'
import useCartStore from '../stores/useCartStore'
import { scale } from '../../utils/scaling'
import { tr } from '../../utils/tr'

const Tab = createBottomTabNavigator()

// Reserve the bar's space: checkout controls and the last list item stay reachable.
const FloatingTabBar = props => {
  const insets = useSafeAreaInsets()
  const { ThemeValue } = useContext(ThemeContext)
  const dark = ThemeValue === 'Dark'
  const [reduceTransparency, setReduceTransparency] = useState(false)
  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled().then(setReduceTransparency).catch(() => {})
    const subscription = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduceTransparency)
    return () => subscription.remove()
  }, [])
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: theme[ThemeValue].themeBackground }}>
      <View style={{ borderRadius: 32, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: dark ? 0.28 : 0.12, shadowRadius: 14, elevation: 6 }}>
        <View style={{ borderRadius: 32, overflow: 'hidden', borderWidth: 1, borderColor: dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.10)', backgroundColor: dark ? 'rgba(24,24,27,0.94)' : 'rgba(255,255,255,0.94)' }}>
          {!reduceTransparency && (
            <BlurView pointerEvents='none' tint={dark ? 'dark' : 'light'} intensity={Platform.OS === 'android' ? 25 : 55} experimentalBlurMethod={Platform.OS === 'android' ? 'dimezisBlurView' : 'none'} blurReductionFactor={4} style={StyleSheet.absoluteFill} />
          )}
          <BottomTabBar {...props} insets={{ top: 0, bottom: 0, left: 0, right: 0 }} />
        </View>
      </View>
    </View>
  )
}
const SHOW_BROWSE_TAB = false
const tabIconNames = {
  SVDiscovery: 'discovery',
  SVDeals: 'orders',
  Cart: 'cart',
  SVBrowse: 'search',
  SVProfile: 'profile'
}

const selectCartItemCount = state => state.items.reduce(
  (total, item) => total + (item?.variations || []).reduce(
    (variationTotal, variation) => variationTotal + (Number(variation?.quantity) || 0),
    0
  ),
  0
)

const SingleVendorProfileTab = props => {
  const items = useCartStore(state => state.items)
  return (
    <ModeProfileTab
      {...props}
      AuthenticatedComponent={Profile}
      GuestComponent={CreateAccount}
      hasCartItemsOverride={items.length > 0}
    />
  )
}

const SingleVendorBottomTab = () => {
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const cartItemCount = useCartStore(selectCartItemCount)
  const cartBadge = cartItemCount > 99 ? '99+' : cartItemCount || undefined

  return (
    <Tab.Navigator
      tabBar={props => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: route.name === 'SVDiscovery' && Platform.OS === 'ios',
        tabBarIcon: ({ focused, color, size }) => {
          // synced with BottomTabIcon, make sure to have the same name as icon in BottomTabIcon
          return (
            <View style={{ width: 48, height: 32, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? 'rgba(255,122,26,0.16)' : 'transparent' }}>
              <BottomTabIcon name={tabIconNames[route.name]} size={24} color={color} />
            </View>
          )
        },
        tabBarStyle: {
          paddingHorizontal: 4,
          paddingTop: 7,
          paddingBottom: 7,
          height: 68,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          elevation: 0
        },
        tabBarActiveTintColor: currentTheme.singleVendorBrandForeground,
        tabBarInactiveTintColor: currentTheme.fontNewColor,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarLabelPosition: 'below-icon'
      })}
    >
      <Tab.Screen
        name='SVDiscovery'
        component={Home}
        options={{
          tabBarLabel: tr('Menu', 'Menu'),
          headerRight: Platform.OS === 'ios'
            ? () => (
              <View>
                <RestaurantScheduleTime />
              </View>
              )
            : undefined,
          headerRightContainerStyle: {
            right: 0,
            width: scale(108),
            height: '100%',
            justifyContent: 'center',
            paddingRight: 0,
            overflow: 'visible',
            zIndex: 10
          }
        }}
      />
      <Tab.Screen
        name='SVDeals'
        component={OrdersTab}
        options={{
          tabBarLabel: tr('Commandes', 'Orders')
        }}
        initialParams={{
          selectedType: 'restaurant',
          queryType: 'restaurant'
        }}
      />
      <Tab.Screen
        name='Cart'
        component={Cart}
        options={{
          tabBarLabel: t('Cart'),
          tabBarBadge: cartBadge,
          tabBarBadgeStyle: {
            minWidth: scale(18),
            height: scale(18),
            borderRadius: scale(9),
            paddingHorizontal: scale(4),
            backgroundColor: currentTheme.singleVendorBrand,
            color: currentTheme.singleVendorOnBrand,
            fontSize: scale(9),
            fontWeight: '700'
          }
        }}
        initialParams={{
          selectedType: 'grocery',
          queryType: 'grocery'
        }}
      />
      {/* BOUFF : onglet « Explorer » masqué (carte courte, catégories déjà sur l'accueil). Ne pas supprimer. */}
      {SHOW_BROWSE_TAB && (
        <Tab.Screen
          name='SVBrowse'
          component={Browse}
          options={{
            tabBarLabel: t('Browse')
          }}
        />
      )}
      <Tab.Screen
        name='SVProfile'
        component={SingleVendorProfileTab}
        options={{
          tabBarLabel: t('titleProfile')
        }}
      />
    </Tab.Navigator>
  )
}

export default SingleVendorBottomTab
