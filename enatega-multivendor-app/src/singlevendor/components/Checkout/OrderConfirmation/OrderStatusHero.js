// BOUFF : haut de la page de suivi. Une phrase claire sur l'état de la
// commande, l'heure utile, l'avancement et ce que le client doit faire.
import React, { useContext } from 'react'
import { View, StyleSheet } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../../utils/themeColors'
import { scale } from '../../../../utils/scaling'
import TextDefault from '../../../../components/Text/TextDefault/TextDefault'
import { radius } from '../../../../bouff/ui'
import { orderTexts, orderHint } from '../../../../bouff/orderTexts'

const ICONS = {
  awaiting_payment: 'credit-card',
  sent: 'send',
  preparing: 'clock',
  preparing_late: 'clock',
  ready_pickup: 'shopping-bag',
  ready_delivery: 'package',
  on_the_way: 'navigation',
  done_pickup: 'check',
  done_delivery: 'check',
  done_estimated: 'check',
  cancelled: 'x'
}

const OrderStatusHero = ({ state, isPickUpOrder }) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const s = styles(currentTheme)
  const [title, subtitle] = orderTexts(state)
  const hint = orderHint(state, isPickUpOrder)
  const cancelled = state.key === 'cancelled'

  return (
    <View style={s.card} accessible accessibilityRole='summary' accessibilityLabel={`${title}. ${subtitle}`}>
      <View style={s.head}>
        <View style={[s.icon, cancelled && s.iconCancelled]}>
          <Feather name={ICONS[state.key] || 'clock'} size={scale(22)} color={cancelled ? '#FFFFFF' : currentTheme.singleVendorOnBrand} />
        </View>
        <View style={s.copy}>
          <TextDefault H4 bolder textColor={currentTheme.fontMainColor} isRTL>{title}</TextDefault>
          <TextDefault textColor={currentTheme.fontSecondColor} isRTL style={s.subtitle}>{subtitle}</TextDefault>
        </View>
      </View>

      {!cancelled && (
        <View style={s.progress}>
          {Array.from({ length: state.total }).map((_, index) => (
            <View key={index} style={[s.segment, index < state.step && s.segmentOn]} />
          ))}
        </View>
      )}

      {!!hint && (
        <View style={s.hint}>
          <Feather name='info' size={scale(14)} color={currentTheme.singleVendorBrandForeground} />
          <TextDefault small textColor={currentTheme.fontMainColor} isRTL style={s.hintText}>{hint}</TextDefault>
        </View>
      )}
    </View>
  )
}

const styles = (t) => StyleSheet.create({
  card: {
    marginHorizontal: scale(16),
    marginTop: scale(10),
    padding: scale(16),
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colorBorder,
    backgroundColor: t.cardBackground
  },
  head: { flexDirection: t.isRTL ? 'row-reverse' : 'row', alignItems: 'center' },
  icon: {
    width: scale(46),
    height: scale(46),
    borderRadius: scale(23),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: t.singleVendorBrand || '#FF7A1A'
  },
  iconCancelled: { backgroundColor: t.red || '#E53935' },
  copy: { flex: 1, minWidth: 0, marginHorizontal: scale(12) },
  subtitle: { marginTop: scale(3), lineHeight: scale(19) },
  progress: { flexDirection: 'row', gap: scale(6), marginTop: scale(16) },
  segment: { flex: 1, height: scale(5), borderRadius: scale(3), backgroundColor: t.colorBorder },
  segmentOn: { backgroundColor: t.singleVendorBrand || '#FF7A1A' },
  hint: {
    flexDirection: t.isRTL ? 'row-reverse' : 'row',
    alignItems: 'flex-start',
    gap: scale(8),
    marginTop: scale(14),
    padding: scale(10),
    borderRadius: radius.chip,
    backgroundColor: t.singleVendorBrandSubtle
  },
  hintText: { flex: 1, lineHeight: scale(17) }
})

export default OrderStatusHero
