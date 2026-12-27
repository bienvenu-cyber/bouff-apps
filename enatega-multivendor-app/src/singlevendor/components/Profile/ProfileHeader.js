// BOUFF : haut du profil. Initiales, nom, contact et accès direct aux
// informations du compte.
import React, { useContext } from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { Feather } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { scale, verticalScale } from '../../../utils/scaling'
import { radius, touch } from '../../../bouff/ui'
import { tr } from '../../../utils/tr'

export const initials = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'B'
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

const ProfileHeader = ({ userName, contact }) => {
  const navigation = useNavigation()
  const { i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }
  const s = styles(currentTheme)
  const name = userName || tr('Client BOUFF', 'BOUFF customer')

  return (
    <View style={s.container}>
      <TextDefault bolder textColor={currentTheme.fontMainColor} style={s.screenTitle}>
        {tr('Profil', 'Profile')}
      </TextDefault>
      <TouchableOpacity
        accessibilityRole='button'
        accessibilityLabel={tr(`Modifier mes informations, ${name}`, `Edit my details, ${name}`)}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('AccountDetails')}
        style={s.card}
      >
        <View style={s.avatar}>
          <TextDefault bolder textColor='#000000' style={s.avatarText}>{initials(name)}</TextDefault>
        </View>
        <View style={s.copy}>
          <TextDefault bolder numberOfLines={1} textColor={currentTheme.fontMainColor} style={s.name}>{name}</TextDefault>
          {!!contact && (
            <TextDefault numberOfLines={1} textColor={currentTheme.colorTextMuted || currentTheme.fontSecondColor} style={s.contact}>{contact}</TextDefault>
          )}
        </View>
        <View style={s.edit}>
          <Feather name='edit-2' size={scale(16)} color={currentTheme.fontMainColor} />
        </View>
      </TouchableOpacity>
    </View>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: scale(16),
      paddingTop: verticalScale(14),
      paddingBottom: verticalScale(14)
    },
    screenTitle: {
      fontSize: scale(26),
      marginBottom: verticalScale(14)
    },
    card: {
      flexDirection: currentTheme.isRTL ? 'row-reverse' : 'row',
      alignItems: 'center',
      minHeight: touch.button,
      padding: scale(16),
      borderRadius: radius.sheet,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: currentTheme.colorBorder,
      backgroundColor: currentTheme.cardBackground
    },
    avatar: {
      width: scale(58),
      height: scale(58),
      borderRadius: scale(29),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: currentTheme.singleVendorBrand || '#FF7A1A'
    },
    avatarText: { fontSize: scale(21) },
    copy: { flex: 1, minWidth: 0, marginHorizontal: scale(14) },
    name: { fontSize: scale(19) },
    contact: { marginTop: verticalScale(3), fontSize: scale(13) },
    edit: {
      width: scale(40),
      height: scale(40),
      borderRadius: scale(20),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: currentTheme.singleVendorBrandSubtle
    }
  })

export default ProfileHeader
