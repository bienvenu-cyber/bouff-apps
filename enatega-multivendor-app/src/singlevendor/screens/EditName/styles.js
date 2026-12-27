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
      marginBottom: verticalScale(24)
    },
    inputLabel: {
      ...fieldLabel(currentTheme),
      marginBottom: verticalScale(8)
    },
    textInput: {
      ...field(currentTheme),
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(12),
      fontSize: scale(16),
      color: currentTheme?.fontMainColor || '#000000'
    },
    errorText: {
      marginTop: verticalScale(4),
      fontSize: scale(12)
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
