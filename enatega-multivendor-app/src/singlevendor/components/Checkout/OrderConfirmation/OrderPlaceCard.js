// BOUFF : où la commande est remise (comptoir ou adresse du client) et le
// bouton pour appeler le restaurant. Remplace la carte et le chat livreur.
import React, { useContext } from 'react'
import { View, StyleSheet, Pressable, Linking } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../../utils/themeColors'
import { scale } from '../../../../utils/scaling'
import TextDefault from '../../../../components/Text/TextDefault/TextDefault'
import { radius, touch } from '../../../../bouff/ui'
import { tr } from '../../../../utils/tr'

const display = (phone) => phone.replace(/(\d{2})(?=\d)/g, '$1 ')

const OrderPlaceCard = ({ isPickUpOrder, place, address, phone }) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const s = styles(currentTheme)
  const digits = String(phone || '').replace(/\D/g, '')

  return (
    <View style={s.card}>
      <View style={s.row}>
        <Feather name={isPickUpOrder ? 'shopping-bag' : 'map-pin'} size={scale(20)} color={currentTheme.fontMainColor} />
        <View style={s.copy}>
          <TextDefault small textColor={currentTheme.fontSecondColor} isRTL>
            {isPickUpOrder ? tr('Retrait au comptoir', 'Collect at the counter') : tr('Livraison à', 'Delivery to')}
          </TextDefault>
          <TextDefault bold textColor={currentTheme.fontMainColor} isRTL>{place}</TextDefault>
          {!!address && address !== place && (
            <TextDefault small textColor={currentTheme.fontSecondColor} isRTL numberOfLines={2}>{address}</TextDefault>
          )}
        </View>
      </View>

      {!!digits && (
        <Pressable
          accessibilityRole='button'
          accessibilityLabel={tr(`Appeler BOUFF au ${display(digits)}`, `Call BOUFF on ${display(digits)}`)}
          onPress={() => Linking.openURL(`tel:${digits}`).catch(() => {})}
          style={({ pressed }) => [s.call, pressed && { opacity: 0.75 }]}
        >
          <Feather name='phone' size={scale(17)} color={currentTheme.singleVendorBrandForeground} />
          <TextDefault bold textColor={currentTheme.singleVendorBrandForeground}>
            {tr('Appeler BOUFF', 'Call BOUFF')} · {display(digits)}
          </TextDefault>
        </Pressable>
      )}
    </View>
  )
}

const styles = (t) => StyleSheet.create({
  card: {
    marginHorizontal: scale(16),
    marginTop: scale(12),
    padding: scale(16),
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: t.colorBorder,
    backgroundColor: t.cardBackground
  },
  row: { flexDirection: t.isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start' },
  copy: { flex: 1, minWidth: 0, marginHorizontal: scale(12), gap: scale(2) },
  call: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(8),
    minHeight: touch.button,
    marginTop: scale(14),
    borderRadius: radius.button,
    borderWidth: 1,
    borderColor: t.singleVendorBrand || '#FF7A1A',
    backgroundColor: t.singleVendorBrandSubtle
  }
})

export default OrderPlaceCard
