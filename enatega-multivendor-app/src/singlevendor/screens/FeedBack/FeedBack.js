import React, { useState, useContext, useEffect } from 'react'
import { SafeAreaView, View, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView, Linking } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import gql from 'graphql-tag'
import { useMutation } from '@apollo/client'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import AccountSectionHeader from '../../components/AccountSectionHeader'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import StarIcon from '../../../assets/SVG/imageComponents/starIcon'
import { scale, verticalScale } from '../../../utils/scaling'
import { FlashMessage } from '../../../ui/FlashMessage/FlashMessage'
import Spinner from '../../../components/Spinner/Spinner'
import styles from './styles'
import { GIVE_FEEDBACK, REVIEW_ORDER_SINGLE_VENDOR } from '../../apollo/mutations'
import { loadMenu } from '../../../bouff/catalog'
import { googleReviewLink } from '../../../bouff/review'

const REVIEWORDER = gql`
  ${REVIEW_ORDER_SINGLE_VENDOR}
`
const GIVEFEEDBACK = gql`
  ${GIVE_FEEDBACK}
`

const FeedBack = () => {
  const navigation = useNavigation()
  const route = useRoute()
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const isDelivered = route?.params?.isDelivered || false
  const orderId = route?.params?.orderId || null
  const fromProfileHelpFeedback = route?.params?.fromProfileHelpFeedback === true

  const [rating, setRating] = useState(0)
  const [feedbackText, setFeedbackText] = useState('')
  const [sent, setSent] = useState(false)
  const [googleLink, setGoogleLink] = useState(null)

  // Lien d'avis Google de la fiche du restaurant ; rien n'est proposé sans lui.
  useEffect(() => {
    let active = true
    loadMenu()
      .then((menu) => { if (active) setGoogleLink(googleReviewLink(menu?.restaurant?.googleReviewUrl)) })
      .catch(() => {})
    return () => { active = false }
  }, [])

  const openGoogle = async () => {
    try {
      await Linking.openURL(googleLink)
    } catch {
      FlashMessage({ message: 'Impossible d’ouvrir Google pour le moment.' })
    }
  }

  const [submitReview, { loading: submittingReview }] = useMutation(REVIEWORDER, {
    onCompleted: () => {
      setSent(true)
    },
    onError: (error) => {
      console.log('Review error:', JSON.stringify(error))
      FlashMessage({
        message: error?.networkError?.result?.errors?.[0]?.message || error?.message || 'Impossible d\'envoyer votre avis, merci de réessayer.'
      })
    }
  })

  const [submitFeedback, { loading: submittingFeedback }] = useMutation(GIVEFEEDBACK, {
    onCompleted: () => {
      setSent(true)
    },
    onError: (error) => {
      console.log('Give feedback error:', JSON.stringify(error))
      FlashMessage({
        message: error?.networkError?.result?.errors?.[0]?.message || error?.message || 'Impossible d\'envoyer votre avis, merci de réessayer.'
      })
    }
  })

  const handleStarPress = (index) => {
    setRating(index)
  }

  const handleSubmit = () => {
    if (rating === 0) {
      FlashMessage({ message: 'Merci de choisir une note en étoiles.' })
      return
    }

    if (fromProfileHelpFeedback) {
      submitFeedback({
        variables: {
          feedbackInput: {
            rating: rating,
            comments: feedbackText.trim()
          }
        }
      })
      return
    }

    if (orderId) {
      submitReview({
        variables: {
          reviewInput: {
            order: orderId,
            rating: rating,
            description: feedbackText.trim()
          }
        }
      })
    } else {
      FlashMessage({ message: 'Commande introuvable pour cet avis.' })
    }
  }

  const isSubmitting = submittingReview || submittingFeedback
  const isSubmitEnabled = rating > 0 && !isSubmitting

  if (sent) {
    return (
      <SafeAreaView style={styles(currentTheme).container}>
        <AccountSectionHeader currentTheme={currentTheme} onBack={() => navigation.goBack()} headerText='Avis' />
        <View style={styles(currentTheme).thanks}>
          <View style={styles(currentTheme).thanksIcon}>
            <Feather name='check' size={scale(30)} color={currentTheme.singleVendorOnBrand || '#FFFFFF'} />
          </View>
          <TextDefault textColor={currentTheme.fontMainColor} style={styles(currentTheme).questionText} bolder>
            Merci pour ton avis !
          </TextDefault>
          <TextDefault textColor={currentTheme.fontSecondColor} style={styles(currentTheme).helperText}>
            {googleLink
              ? 'Tu peux aussi le partager sur Google : ça aide d’autres clients à découvrir BOUFF.'
              : 'L’équipe BOUFF le lit pour s’améliorer.'}
          </TextDefault>
        </View>
        <View style={styles(currentTheme).buttonContainer}>
          {googleLink && (
            <TouchableOpacity style={styles(currentTheme).submitButton} onPress={openGoogle} activeOpacity={0.7} accessibilityRole='link'>
              <TextDefault textColor={currentTheme.singleVendorOnBrand || currentTheme.fontWhite} style={styles(currentTheme).submitButtonText} bolder>
                Donner mon avis sur Google
              </TextDefault>
            </TouchableOpacity>
          )}
          <TouchableOpacity style={googleLink ? styles(currentTheme).secondaryButton : styles(currentTheme).submitButton} onPress={() => navigation.goBack()} activeOpacity={0.7}>
            <TextDefault textColor={googleLink ? currentTheme.fontMainColor : (currentTheme.singleVendorOnBrand || currentTheme.fontWhite)} style={styles(currentTheme).submitButtonText} bolder>
              Terminer
            </TextDefault>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={styles(currentTheme).container}>
      <AccountSectionHeader 
        currentTheme={currentTheme} 
        onBack={() => navigation.goBack()} 
        headerText='Avis'
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles(currentTheme).keyboardView}
      >
        <ScrollView
          style={styles(currentTheme).scrollView}
          contentContainerStyle={styles(currentTheme).scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles(currentTheme).content}>
            <TextDefault 
              textColor={currentTheme.fontMainColor} 
              style={styles(currentTheme).questionText}
              bolder
            >
              {isDelivered ? 'Comment s’est passée ta commande ?' : 'Que penses-tu de BOUFF ?'}
            </TextDefault>

            <View style={styles(currentTheme).starsContainer}>
              {[1, 2, 3, 4, 5].map((index) => (
                <View key={`star-wrapper-${index}`} style={styles(currentTheme).starWrapper}>
                  <StarIcon
                    isFilled={index <= rating}
                    onPress={() => handleStarPress(index)}
                  />
                </View>
              ))}
            </View>

            <TextDefault 
              textColor={currentTheme.fontSecondColor} 
              style={styles(currentTheme).helperText}
            >
              Ton avis nous aide à mieux te servir.
            </TextDefault>

            <View style={styles(currentTheme).inputContainer}>
              <TextInput
                style={styles(currentTheme).textInput}
                placeholder='Un mot sur ta commande (facultatif)'
                maxLength={500}
                placeholderTextColor={currentTheme.fontSecondColor}
                value={feedbackText}
                onChangeText={setFeedbackText}
                multiline
                textAlignVertical="top"
              />
            </View>
          </View>
        </ScrollView>
        <View style={styles(currentTheme).buttonContainer}>
          {isSubmitting ? (
            <Spinner backColor='transparent' spinnerColor={currentTheme.singleVendorBrand} />
          ) : (
            <TouchableOpacity
              style={[
                styles(currentTheme).submitButton,
                !isSubmitEnabled && styles(currentTheme).submitButtonDisabled
              ]}
              onPress={handleSubmit}
              disabled={!isSubmitEnabled}
              activeOpacity={0.7}
            >
              <TextDefault
                textColor={isSubmitEnabled ? (currentTheme.singleVendorOnBrand || currentTheme.fontWhite) : currentTheme.fontSecondColor}
                style={styles(currentTheme).submitButtonText}
                bolder
              >
                Envoyer mon avis
              </TextDefault>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default FeedBack
