import React, { useLayoutEffect } from 'react'
import { View, TouchableOpacity, StatusBar, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import styles from '../styles'
import Spinner from '../../../components/Spinner/Spinner'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { alignment } from '../../../utils/alignment'
import screenOptions from '../screenOptions'
import useEmailOtp from './useEmailOtp'
import { useRoute } from '@react-navigation/native'
import { tr } from '../../../utils/tr'

// BOUFF : écran « Confirmez votre e-mail » (vraie confirmation, pas de faux code).
function EmailOtp(props) {
  const route = useRoute()
  const isPhoneExists = route?.params?.isPhoneExists || false
  const {
    email,
    status,
    message,
    accountExists,
    seconds,
    checking,
    resending,
    checkConfirmed,
    resend,
    retryCreate,
    goToLogin,
    currentTheme,
    themeContext
  } = useEmailOtp(isPhoneExists)

  useLayoutEffect(() => {
    props?.navigation.setOptions(
      screenOptions({
        iconColor: currentTheme.newIconColors,
        backColor: currentTheme.themeBackground,
        fontColor: currentTheme.newFontcolor,
        navigation: props?.navigation
      })
    )
  }, [props?.navigation])

  const primary = (label, onPress, disabled) => (
    <TouchableOpacity
      activeOpacity={0.7}
      accessibilityRole='button'
      style={[styles(currentTheme).btn, disabled && styles(currentTheme).disabledBtn]}
      disabled={disabled}
      onPress={onPress}
    >
      <TextDefault H4 textColor={currentTheme.black} bold>
        {label}
      </TextDefault>
    </TouchableOpacity>
  )

  const secondary = (label, onPress, disabled) => (
    <TouchableOpacity
      activeOpacity={0.7}
      accessibilityRole='button'
      style={{ ...alignment.PTmedium, ...alignment.PBmedium, opacity: disabled ? 0.5 : 1 }}
      disabled={disabled}
      onPress={onPress}
    >
      <TextDefault center H5 bold textColor={currentTheme.newFontcolor}>
        {label}
      </TextDefault>
    </TouchableOpacity>
  )

  return (
    <SafeAreaView style={styles(currentTheme).safeAreaViewStyles}>
      <StatusBar
        backgroundColor={currentTheme.themeBackground}
        barStyle={themeContext.ThemeValue === 'Dark' ? 'light-content' : 'dark-content'}
      />
      <ScrollView
        style={styles().flex}
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
        alwaysBounceVertical={false}
      >
        <View style={styles(currentTheme).mainContainer}>
          <View style={{ width: '100%' }}>
            <TextDefault
              H2
              bolder
              textColor={currentTheme.newFontcolor}
              style={{ ...alignment.MTlarge, ...alignment.MBmedium }}
            >
              {status === 'error'
                ? tr('Inscription impossible', 'Sign-up failed')
                : tr('Confirmez votre e-mail', 'Confirm your email')}
            </TextDefault>

            {status === 'creating' && (
              <Spinner
                backColor={currentTheme.themeBackground}
                spinnerColor={currentTheme.main}
                size='large'
              />
            )}

            {status === 'waiting' && (
              <>
                <TextDefault H5 textColor={currentTheme.fontSecondColor}>
                  {tr('Nous avons envoyé un lien de confirmation à :', 'We sent a confirmation link to:')}
                </TextDefault>
                <TextDefault
                  H4
                  bold
                  textColor={currentTheme.newFontcolor}
                  style={{ ...alignment.MTsmall, ...alignment.MBmedium }}
                >
                  {email}
                </TextDefault>
                <TextDefault H5 textColor={currentTheme.fontSecondColor}>
                  {tr(
                    'Ouvrez ce lien, puis revenez ici. Pensez à regarder dans les courriers indésirables.',
                    'Open the link, then come back here. Check your spam folder too.'
                  )}
                </TextDefault>
              </>
            )}

            {!!message && (
              <TextDefault
                bold
                textColor={currentTheme.textErrorColor}
                style={alignment.MTmedium}
              >
                {message}
              </TextDefault>
            )}
          </View>

          <View style={{ width: '100%', marginBottom: 20, ...alignment.MTlarge }}>
            {status === 'waiting' && (
              <>
                {checking ? (
                  <Spinner
                    backColor={currentTheme.themeBackground}
                    spinnerColor={currentTheme.main}
                    size='small'
                  />
                ) : (
                  primary(
                    tr('J’ai confirmé mon e-mail', 'I confirmed my email'),
                    () => checkConfirmed(false),
                    false
                  )
                )}
                {secondary(
                  seconds > 0
                    ? tr(`Renvoyer l’e-mail dans ${seconds} s`, `Resend email in ${seconds}s`)
                    : tr('Renvoyer l’e-mail', 'Resend email'),
                  resend,
                  seconds > 0 || resending
                )}
              </>
            )}

            {status === 'error' &&
              (accountExists
                ? primary(tr('Se connecter', 'Sign in'), goToLogin, false)
                : primary(tr('Réessayer', 'Try again'), retryCreate, false))}

            {status !== 'creating' &&
              secondary(
                tr('Modifier mes informations', 'Edit my details'),
                () => props?.navigation.goBack(),
                false
              )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
export default EmailOtp
