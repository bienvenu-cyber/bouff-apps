import { useState, useContext } from 'react'
import { forgotPassword } from '../../apollo/mutations'
import gql from 'graphql-tag'
import { useMutation } from '@apollo/client'
import ThemeContext from '../../ui/ThemeContext/ThemeContext'
import { theme } from '../../utils/themeColors'
import { FlashMessage } from '../../ui/FlashMessage/FlashMessage'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { clearResetSession } from '../../utils/resetPasswordSession'

const FORGOT_PASSWORD = gql`
  ${forgotPassword}
`
export const useForgotPassword = () => {
  const { t, i18n } = useTranslation()
  const navigation = useNavigation()
  const route = useRoute()
  const [email, setEmail] = useState(route.params?.email || '')
  const [emailError, setEmailError] = useState(null)

  const [mutate, { loading }] = useMutation(FORGOT_PASSWORD, {
    onCompleted,
    onError
  })

  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === 'rtl', ...theme[themeContext.ThemeValue] }

  function validateCredentials() {
    let result = true
    setEmailError(null)
    if (!email) {
      setEmailError(t('emailErr1'))
      result = false
    } else {
      const emailRegex = /^\w+([\\.-]?\w+)*@\w+([\\.-]?\w+)*(\.\w{2,3})+$/
      if (emailRegex.test(email) !== true) {
        setEmailError(t('emailErr2'))
        result = false
      }
    }
    return result
  }

  function forgotPassword() {
    if (validateCredentials()) {
      // Starting a fresh reset invalidates any previously verified OTP (SEC-015).
      clearResetSession()
      mutate({ variables: { email: email.toLowerCase().trim() } })
    }
  }

  function onCompleted(data) {
    // BOUFF : le nouveau mot de passe se choisit depuis le lien reçu par e-mail.
    FlashMessage({
      message: i18n.language?.startsWith('en')
        ? 'We sent you an e-mail. Open the link inside to choose a new password, then sign in here.'
        : 'Un e-mail vient de vous être envoyé. Ouvrez le lien pour choisir un nouveau mot de passe, puis reconnectez-vous ici.',
      duration: 8000
    })
    navigation.navigate('Login', { email: email.toLowerCase().trim() })
  }

  function onError(error) {
    if (error.networkError) {
      FlashMessage({
        message: error.networkError.result.errors[0].message
      })
    } else if (error.graphQLErrors) {
      FlashMessage({
        message: error.graphQLErrors[0].message
      })
    }
  }
  return {
    email,
    setEmail,
    emailError,
    onError,
    onCompleted,
    forgotPassword,
    themeContext,
    currentTheme,
    loading
  }
}
