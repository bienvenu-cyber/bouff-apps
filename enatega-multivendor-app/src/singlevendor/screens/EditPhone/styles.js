import { radius, field, fieldLabel, primaryButton } from '../../../bouff/ui'
import { StyleSheet } from 'react-native'
import { scale, verticalScale } from '../../../utils/scaling'

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: currentTheme?.themeBackground || '#F5F5F5'
    },
    scrollView: {
      flex: 1
    },
    scrollContent: {
      flexGrow: 1,
      paddingTop: verticalScale(24)
    },
    contentContainer: {
      paddingHorizontal: scale(20)
    },
    inputContainer: {
      marginBottom: verticalScale(16)
    },
    inputLabel: {
      ...fieldLabel(currentTheme),
      marginBottom: verticalScale(8)
    },
    phoneInputContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      ...field(currentTheme),
      padding: 0
    },
    errorInput: {
      borderColor: currentTheme?.red600 || '#DC2626'
    },
    countryCodeContainer: {
      paddingHorizontal: scale(12),
      paddingVertical: verticalScale(14),
      borderRightWidth: 1,
      borderRightColor: currentTheme?.gray200 || '#E5E5E5'
    },
    countryCodeInner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: scale(4)
    },
    countryCodeText: {
      minWidth: scale(40)
    },
    phoneField: {
      flex: 1,
      paddingHorizontal: scale(12),
      paddingVertical: verticalScale(14),
      fontSize: scale(16),
      color: currentTheme?.fontMainColor || '#000000'
    },
    errorText: {
      marginTop: verticalScale(4),
      fontSize: scale(12)
    },
    infoContainer: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      backgroundColor: currentTheme?.cardBackground || '#FFFFFF',
      padding: scale(14),
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: currentTheme?.gray200 || '#E5E5E5',
      marginTop: verticalScale(8)
    },
    infoText: {
      flex: 1,
      marginLeft: scale(8),
      fontSize: scale(13),
      lineHeight: scale(18)
    },
    footer: {
      paddingHorizontal: scale(20),
      paddingTop: verticalScale(12),
      paddingBottom: verticalScale(20),
      // backgroundColor: currentTheme?.cardBackground || '#FFFFFF',
      // borderTopWidth: 1,
      borderTopColor: currentTheme?.horizontalLine || '#E5E5E5'
    },
    updateButton: primaryButton(currentTheme),
    updateButtonDisabled: {
      backgroundColor: currentTheme?.gray200 || currentTheme?.horizontalLine || '#E5E5E5',
      opacity: 0.7
    }
  })

export default styles
