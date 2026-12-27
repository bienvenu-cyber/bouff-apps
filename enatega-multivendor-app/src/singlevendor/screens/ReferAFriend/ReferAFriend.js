import React, { useContext, useState } from 'react'
import { SafeAreaView, Platform, Share, Alert, Clipboard, View, Text, TextInput, TouchableOpacity, ScrollView } from 'react-native'
import { useMutation } from '@apollo/client'
import { APPLY_REFERRAL_CODE } from '../../apollo/mutations'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'

import UserContext from '../../../context/User'
import OrdersContext from '../../../context/Orders'
import { FlashMessage } from '../../../ui/FlashMessage/FlashMessage'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { ReferHeader, InviteState } from '../../components/ReferAFriend'

import styles, { friendStyles } from './styles'

const ReferAFriend = () => {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()
  const { profile } = useContext(UserContext)
  const { orders } = useContext(OrdersContext)
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const referralCode = profile?.referralCode || ''
  const [friendCode, setFriendCode] = useState('')
  const [applyReferral, { loading: applying }] = useMutation(APPLY_REFERRAL_CODE, {
    onCompleted: (data) => {
      const r = data?.applyReferralCode
      Alert.alert('Parrainage', r?.message || (r?.success ? 'Code accepté.' : 'Code refusé.'))
      if (r?.success) setFriendCode('')
    },
    onError: (e) => Alert.alert('Parrainage', e?.message || 'Réessaie plus tard.')
  })
  const appDownloadUrl =
    process.env.EXPO_PUBLIC_APP_DOWNLOAD_URL || 'https://bouff-apps.vercel.app'
  const hasOrders = orders && orders.length > 0

  const handleCopyCode = async (code) => {
    // Direct copy using Share API
    const referralCodeToUse = code

    Clipboard.setString(referralCodeToUse)
    FlashMessage({ message: `${t('Referral code copied')}: ${referralCodeToUse}` })
    // try {
    //   await Share.share({
    //     message: referralCodeToUse
    //   })
    // } catch (error) {
    //   // If share is cancelled, show alert
    //   Alert.alert(
    //     t('Referral Code'),
    //     referralCodeToUse,
    //     [{ text: t('OK') }]
    //   )
    // }
  }

  const handleShare = async (referralCode) => {
    const shareMessage = `Commande chez BOUFF avec mon code ${referralCode} : ta 1re livraison est offerte ! Télécharge l'app : ${appDownloadUrl}?referral=${encodeURIComponent(referralCode)}`

    try {
      if (Platform.OS === 'ios') {
        await Share.share({
          message: shareMessage,
          url: `${appDownloadUrl}?referral=${encodeURIComponent(referralCode)}`
        })
      } else {
        await Share.share({
          message: shareMessage,
          title: t('Invite & Enjoy Free Delivery')
        })
      }
    } catch (error) {
      console.error('Error sharing:', error)
    }
  }

  return (
    <SafeAreaView style={styles(currentTheme).container}>
      <ReferHeader
        currentTheme={currentTheme}
        onBack={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <InviteState
          currentTheme={currentTheme}
          referralCode={referralCode}
          onCopyCode={handleCopyCode}
          onShare={handleShare}
        />
        <Text style={friendStyles(currentTheme).note}>
          Ton ami reçoit 1 livraison offerte en utilisant ton code. Toi, tu en gagnes 1 dès que sa 1re commande est livrée. Valable uniquement chez BOUFF.
        </Text>
        {!hasOrders && (
          <View style={friendStyles(currentTheme).card}>
            <Text style={friendStyles(currentTheme).cardTitle}>
              Un ami t'a invité ?
            </Text>
            <View style={friendStyles(currentTheme).row}>
              <TextInput
                value={friendCode}
                onChangeText={(v) => setFriendCode(v.toUpperCase())}
                autoCapitalize='characters'
                placeholder='Code de parrainage'
                placeholderTextColor={currentTheme.fontSecondColor}
                accessibilityLabel='Code de parrainage'
                style={friendStyles(currentTheme).input}
              />
              <TouchableOpacity
                disabled={applying || !friendCode.trim()}
                onPress={() => applyReferral({ variables: { code: friendCode.trim() } })}
                accessibilityRole='button'
                style={[friendStyles(currentTheme).button, { opacity: applying || !friendCode.trim() ? 0.5 : 1 }]}
              >
                <Text style={friendStyles(currentTheme).buttonText}>{applying ? '...' : 'Valider'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

export default ReferAFriend
