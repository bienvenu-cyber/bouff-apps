import React from 'react'
import { View, TouchableOpacity, StyleSheet } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { scale, verticalScale } from '../../../utils/scaling'

const AccountListItem = ({ 
  currentTheme, 
  label, 
  value, 
  verified = false, 
  onPress = null,
  isLast = false
}) => {
  const ItemContent = () => (
    <View style={styles(currentTheme).listItemContent}>
      <View style={styles(currentTheme).listItemLeft}>
        <TextDefault
          textColor={currentTheme.colorTextMuted || currentTheme.fontSecondColor}
          style={styles(currentTheme).label}
          bold
        >
          {label}
        </TextDefault>
        <View style={styles(currentTheme).valueContainer}>
          <TextDefault
            textColor={currentTheme.fontMainColor}
            style={styles(currentTheme).value}
            numberOfLines={1}
            bolder
          >
            {value}
          </TextDefault>
          {verified && (
            <View style={styles(currentTheme).verifiedBadge}>
              <Ionicons
                name="checkmark-circle-outline"
                size={18}
                color="#047857"
              />
            </View>
          )}
        </View>
      </View>
      {onPress && (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={currentTheme.colorTextMuted || currentTheme.fontSecondColor}
        />
      )}
    </View>
  )

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles(currentTheme).listItem, isLast && styles(currentTheme).listItemLast]}
        onPress={onPress}
        activeOpacity={0.7}
        accessibilityRole='button'
        accessibilityLabel={`${label} : ${value}`}
      >
        <ItemContent />
      </TouchableOpacity>
    )
  }

  return (
    <View style={[styles(currentTheme).listItem, isLast && styles(currentTheme).listItemLast]}>
      <ItemContent />
    </View>
  )
}

const styles = (currentTheme) =>
  StyleSheet.create({
    listItem: {
      paddingHorizontal: scale(16),
      minHeight: verticalScale(68),
      justifyContent: 'center',
      paddingVertical: verticalScale(12),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: currentTheme.colorBorder || '#E5E7EB'
    },
    listItemLast: {
      borderBottomWidth: 0
    },
    listItemContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between'
    },
    listItemLeft: {
      flex: 1,
      marginRight: scale(12)
    },
    label: {
      fontSize: scale(11),
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      marginBottom: verticalScale(4)
    },
    valueContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(8)
    },
    value: {
      flexShrink: 1,
      fontSize: scale(15)
    },
    verifiedBadge: {
      marginLeft: scale(4)
    }
  })

export default AccountListItem
