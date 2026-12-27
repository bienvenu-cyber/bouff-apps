import React, { useContext } from 'react'
import { View, StyleSheet, TouchableOpacity } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { scale, verticalScale } from '../../../utils/scaling'

const QuickActionsGrid = () => {
  const navigation = useNavigation()
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = {
    isRTL: i18n.dir() === 'rtl',
    ...theme[themeContext.ThemeValue]
  }

  const quickActions = [
    {
      id: 1,
      icon: 'heart-outline',
      label: t('My Favorites'),
      // onPress: () => navigation.navigate('Favourite')
      onPress: () => navigation.navigate('MyFavorites')
    },
    {
      id: 2,
      icon: 'time-outline',
      label: t('OrderHistory'),
      onPress: () => navigation.navigate('OrderHistory')
    },
    {
      id: 3,
      icon: 'gift-outline',
      label: t('Refer a friend'),
      onPress: () => navigation.navigate('ReferAFriend')
    }
  ]

  return (
    <View style={styles(currentTheme).container}>
      {quickActions.map((action) => (
        <TouchableOpacity
          key={action.id}
          style={styles(currentTheme).actionCard}
          onPress={action.onPress}
          activeOpacity={0.7}
          accessibilityRole='button'
          accessibilityLabel={action.label}
        >
          <View style={styles(currentTheme).iconWrap}>
            <Ionicons
              name={action.icon}
              size={scale(22)}
              color={currentTheme.singleVendorBrandForeground || currentTheme.fontMainColor}
            />
          </View>
          <TextDefault
            textColor={currentTheme.fontMainColor}
            style={styles(currentTheme).actionLabel}
            numberOfLines={2}
            center
            bold
          >
            {action.label}
          </TextDefault>
        </TouchableOpacity>
      ))}

    </View>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: scale(12),
      marginBottom: verticalScale(20),
      position: 'relative'

    },
    iconWrap: {
      width: scale(44),
      height: scale(44),
      borderRadius: scale(22),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: currentTheme.singleVendorBrandSubtle
    },
    actionCard: {
      flex: 1,
      backgroundColor: currentTheme?.cardBackground || '#FFFFFF',
      borderColor: currentTheme.colorBorder,
      borderRadius: scale(20),
      borderWidth: StyleSheet.hairlineWidth,
      paddingVertical: verticalScale(16),
      paddingHorizontal: scale(8),
      marginHorizontal: scale(4),
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: verticalScale(104)
    },
    actionLabel: {
      marginTop: verticalScale(10),
      fontSize: scale(12),
      textAlign: 'center'
    }
  })

export default QuickActionsGrid
