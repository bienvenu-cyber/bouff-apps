// BOUFF : le client dit lui-même s'il a reçu sa commande. Le suivi avance tout
// seul ; ce bloc sert à confirmer la réception ou à signaler qu'elle manque.
import React, { useContext, useState } from 'react'
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

import ThemeContext from '../../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../../utils/themeColors'
import { scale } from '../../../../utils/scaling'
import TextDefault from '../../../../components/Text/TextDefault/TextDefault'
import { radius, primaryButton, secondaryButton } from '../../../../bouff/ui'
import { tr } from '../../../../utils/tr'

const OrderReceiptCard = ({ actions, isPickUpOrder, onConfirm, onReport }) => {
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }
  const s = styles(currentTheme)
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  if (!actions.canConfirm && !actions.canReport && !actions.reported) return null

  const run = async (name, action) => {
    if (busy) return
    setBusy(name)
    setError('')
    try {
      await action()
    } catch (e) {
      setError(e?.message || tr('Action impossible. Vérifie ta connexion.', 'Action failed. Check your connection.'))
    } finally {
      setBusy(null)
    }
  }

  return (
    <View style={s.card}>
      {actions.reported && (
        <View style={s.notice} accessible accessibilityRole='alert'>
          <Feather name='alert-circle' size={scale(16)} color={currentTheme.singleVendorBrandForeground} />
          <TextDefault small textColor={currentTheme.fontMainColor} isRTL style={s.noticeText}>
            {tr('BOUFF est prévenu que tu n’as pas reçu ta commande. On te rappelle vite.', 'BOUFF has been told you did not receive your order. We will call you back soon.')}
          </TextDefault>
        </View>
      )}
      {actions.canConfirm && (
        <TouchableOpacity accessibilityRole='button' activeOpacity={0.8} disabled={!!busy} onPress={() => run('confirm', onConfirm)} style={primaryButton(currentTheme)}>
          {busy === 'confirm'
            ? <ActivityIndicator size='small' color='#000000' />
            : <TextDefault H4 bold center textColor='#000000'>{isPickUpOrder ? tr('J’ai récupéré ma commande', 'I collected my order') : tr('J’ai reçu ma commande', 'I received my order')}</TextDefault>}
        </TouchableOpacity>
      )}
      {actions.canReport && (
        <TouchableOpacity accessibilityRole='button' activeOpacity={0.8} disabled={!!busy} onPress={() => run('report', onReport)} style={[secondaryButton(currentTheme), s.second]}>
          {busy === 'report'
            ? <ActivityIndicator size='small' color={currentTheme.fontMainColor} />
            : <TextDefault bold center textColor={currentTheme.fontMainColor}>{tr('Je n’ai pas reçu ma commande', 'I did not receive my order')}</TextDefault>}
        </TouchableOpacity>
      )}
      {!!error && <TextDefault small center textColor={currentTheme.red || '#E53935'} style={s.error}>{error}</TextDefault>}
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
  notice: {
    flexDirection: t.isRTL ? 'row-reverse' : 'row',
    alignItems: 'flex-start',
    gap: scale(8),
    marginBottom: scale(12),
    padding: scale(10),
    borderRadius: radius.chip,
    backgroundColor: t.singleVendorBrandSubtle
  },
  noticeText: { flex: 1, lineHeight: scale(17) },
  second: { marginTop: scale(10) },
  error: { marginTop: scale(10) }
})

export default OrderReceiptCard
