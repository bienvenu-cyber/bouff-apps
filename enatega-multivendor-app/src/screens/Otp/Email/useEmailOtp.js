import { useState, useContext, useEffect, useRef, useCallback } from 'react'
import { AppState } from 'react-native'
import { sendOtpToEmail, createUser, login } from '../../../apollo/mutations'
import gql from 'graphql-tag'
import Constants from 'expo-constants'
import { useMutation } from '@apollo/client'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { FlashMessage } from '../../../ui/FlashMessage/FlashMessage'
import { useNavigation, useRoute } from '@react-navigation/native'
import AuthContext from '../../../context/Auth'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import analytics from '../../../utils/analytics'
import { useAppMode } from '../../../mode/AppModeContext'
import { getModeHomeRoute } from '../../../mode/navigation'
import { routesAfterLogin } from '../../../bouff/afterLogin'
import { APP_MODES } from '../../../mode/constants'
import { LOGIN_SINGLE_VENDOR } from '../../../singlevendor/apollo/mutations'
import { tr } from '../../../utils/tr'

const SEND_OTP_TO_EMAIL = gql`
  ${sendOtpToEmail}
`
const CREATEUSER = gql`
  ${createUser}
`
const LOGIN = gql`
  ${login}
`

const RESEND_DELAY = 60

export const errorText = (error, fallback) =>
  error?.graphQLErrors?.[0]?.message ||
  error?.networkError?.result?.errors?.[0]?.message ||
  error?.networkError?.message ||
  error?.message ||
  fallback

// BOUFF : confirmation réelle de l'e-mail.
// Le compte est créé, un e-mail de confirmation est envoyé, et le client
// n'entre dans l'appli qu'une fois son adresse confirmée.
const useEmailOtp = (isPhoneExists) => {
  const Analytics = analytics()
  const navigation = useNavigation()
  const route = useRoute()
  const { mode } = useAppMode()
  const { setTokenAsync } = useContext(AuthContext)
  const themeContext = useContext(ThemeContext)
  const currentTheme = theme[themeContext.ThemeValue]

  const [user] = useState(route.params?.user)
  // pending : le compte existe déjà, il ne manque que la confirmation.
  const alreadyCreated = !!route.params?.pending
  const [status, setStatus] = useState(alreadyCreated ? 'waiting' : 'creating')
  const [message, setMessage] = useState(null)
  const [accountExists, setAccountExists] = useState(false)
  const [seconds, setSeconds] = useState(alreadyCreated ? 0 : RESEND_DELAY)
  const startedRef = useRef(false)
  const silentRef = useRef(false)
  const checkingRef = useRef(false)

  const goHome = useCallback(
    async (token) => {
      await setTokenAsync(token)
      const routes = routesAfterLogin(getModeHomeRoute(mode))
      navigation.reset({ index: routes.length - 1, routes })
    },
    [mode, navigation, setTokenAsync]
  )

  const [mutateUser] = useMutation(CREATEUSER, {
    onCompleted: async (data) => {
      try {
        await Analytics.track(Analytics.events.USER_CREATED_ACCOUNT, {
          userId: data?.createUser?.userId,
          name: data?.createUser?.name,
          email: data?.createUser?.email,
          type: 'email'
        })
      } catch (_e) {
        /* la mesure d'audience ne bloque jamais l'inscription */
      }
      if (data?.createUser?.token) {
        await goHome(data.createUser.token)
        return
      }
      setStatus('waiting')
    },
    onError: (error) => {
      const text = errorText(
        error,
        tr('Le compte n’a pas pu être créé. Réessayez.', 'The account could not be created. Please try again.')
      )
      setAccountExists(/existe déjà|already/i.test(text))
      setMessage(text)
      setStatus('error')
    }
  })

  const [loginMutation, { loading: checking }] = useMutation(
    mode === APP_MODES.SINGLE ? LOGIN_SINGLE_VENDOR : LOGIN,
    {
      onCompleted: async (data) => {
        checkingRef.current = false
        if (data?.login?.token) await goHome(data.login.token)
      },
      onError: (error) => {
        checkingRef.current = false
        if (silentRef.current) return
        setMessage(
          errorText(
            error,
            tr('La vérification n’a pas abouti. Réessayez.', 'The check failed. Please try again.')
          )
        )
      }
    }
  )

  const [sendEmail, { loading: resending }] = useMutation(SEND_OTP_TO_EMAIL, {
    onCompleted: () => {
      setSeconds(RESEND_DELAY)
      FlashMessage({
        message: tr('E-mail de confirmation renvoyé.', 'Confirmation email sent again.')
      })
    },
    onError: (error) => {
      setMessage(
        errorText(error, tr('L’e-mail n’a pas pu être renvoyé.', 'The email could not be sent again.'))
      )
    }
  })

  async function pushToken() {
    if (!Device.isDevice) return null
    try {
      const { status: permission } = await Notifications.getPermissionsAsync()
      if (permission !== 'granted') return null
      return (
        await Notifications.getExpoPushTokenAsync({
          projectId: Constants.expoConfig?.extra?.eas?.projectId
        })
      ).data
    } catch (_e) {
      return null
    }
  }

  const createAccount = useCallback(async () => {
    setMessage(null)
    setAccountExists(false)
    setStatus('creating')
    try {
      await mutateUser({
        variables: {
          phone: user?.phone ?? '',
          email: user?.email,
          password: user?.password,
          name: user?.name,
          picture: '',
          notificationToken: await pushToken(),
          emailIsVerified: false,
          isPhoneExists: isPhoneExists || false
        }
      })
    } catch (_e) {
      /* l'erreur est déjà affichée par onError */
    }
  }, [isPhoneExists, mutateUser, user])

  // silent : essai automatique au retour dans l'appli, sans message d'erreur.
  const checkConfirmed = useCallback(
    async (silent = false) => {
      if (checkingRef.current || !user?.email || !user?.password) return
      checkingRef.current = true
      silentRef.current = silent
      if (!silent) setMessage(null)
      try {
        await loginMutation({
          variables: {
            email: user.email,
            password: user.password,
            type: 'default',
            notificationToken: await pushToken()
          }
        })
      } catch (_e) {
        checkingRef.current = false
      }
    },
    [loginMutation, user]
  )

  const resend = () => {
    if (seconds > 0 || resending) return
    setMessage(null)
    sendEmail({ variables: { email: user?.email } })
  }

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    if (!alreadyCreated) createAccount()
  }, [alreadyCreated, createAccount])

  useEffect(() => {
    if (seconds <= 0) return undefined
    const timer = setTimeout(() => setSeconds((s) => Math.max(0, s - 1)), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  // Le client ouvre le lien dans sa messagerie puis revient : on vérifie tout seul.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && status === 'waiting') checkConfirmed(true)
    })
    return () => sub.remove()
  }, [checkConfirmed, status])

  return {
    email: user?.email ?? '',
    status,
    message,
    accountExists,
    seconds,
    checking,
    resending,
    checkConfirmed,
    resend,
    retryCreate: createAccount,
    goToLogin: () => navigation.navigate('Login'),
    currentTheme,
    themeContext
  }
}

export default useEmailOtp
