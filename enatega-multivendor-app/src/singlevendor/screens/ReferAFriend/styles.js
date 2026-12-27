import { backCircle, radius, field, listCard, primaryButton } from '../../../bouff/ui'
import { StyleSheet } from 'react-native'
import { scale, verticalScale } from '../../../utils/scaling'

const styles = (currentTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: currentTheme?.themeBackground || '#FFFFFF'
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: scale(16),
      paddingVertical: verticalScale(12),
      backgroundColor: currentTheme?.themeBackground
    },
    backButton: {
      width: scale(48),
      height: scale(48),
      justifyContent: 'center',
      alignItems: 'flex-start'
    },
    backButtonCircle: backCircle(currentTheme),
    headerTitle: {
      fontSize: scale(18),
      flex: 1,
      textAlign: 'center'
    },
    headerRight: {
      width: scale(40)
    },
    contentContainer: {
      flex: 1,
      paddingHorizontal: scale(20),
      paddingTop: verticalScale(8),
      justifyContent: 'center',
      alignItems: 'center'
    },
    illustrationContainer: {
      marginBottom: verticalScale(10),
      alignItems: 'center'
    },
    illustration: {
      width: scale(168),
      height: scale(168)
    },
    title: {
      fontSize: scale(24),
      lineHeight: scale(30),
      marginBottom: verticalScale(10),
      textAlign: 'center'
    },
    description: {
      fontSize: scale(14),
      lineHeight: scale(20),
      marginBottom: verticalScale(8),
      paddingHorizontal: scale(12),
      textAlign: 'center'
    },
    codeContainer: {
      width: '100%',
      marginBottom: verticalScale(12),
      marginTop: verticalScale(20)
    },
    codeBox: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: currentTheme?.singleVendorBrandSubtle || 'rgba(255,122,26,0.14)',
      borderRadius: scale(18),
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: currentTheme?.singleVendorBrand || '#FF7A1A',
      minHeight: 64,
      paddingVertical: verticalScale(12),
      paddingHorizontal: scale(20)
    },
    codeIcon: {
      marginRight: scale(8)
    },
    codeText: {
      fontSize: scale(20),
      letterSpacing: scale(3)

    },
    primaryButton: {
      width: '100%',
      backgroundColor: currentTheme?.singleVendorBrandSubtle || '#F3FFEE',
      borderRadius: radius.button,
      paddingVertical: verticalScale(12),
      alignItems: 'center',
      justifyContent: 'center'
    },
    shareButton: {
      width: '100%',
      backgroundColor: currentTheme?.singleVendorBrand || '#FF7A1A',
      borderRadius: radius.button,
      minHeight: 52,
      paddingVertical: verticalScale(12),
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row'
    },
    shareIcon: {
      marginRight: scale(8)
    },
    buttonText: {
      fontSize: scale(16)
    }
  })

export const friendStyles = (currentTheme) =>
  StyleSheet.create({
    note: {
      color: currentTheme?.colorTextMuted || currentTheme?.fontSecondColor,
      fontSize: 13,
      lineHeight: 19,
      marginHorizontal: scale(20),
      marginTop: verticalScale(14),
      textAlign: 'center'
    },
    card: {
      ...listCard(currentTheme),
      marginHorizontal: scale(20),
      marginTop: verticalScale(24),
      padding: scale(16)
    },
    cardTitle: { color: currentTheme?.fontMainColor, fontSize: 16, fontWeight: '800', marginBottom: 12 },
    row: { flexDirection: 'row', gap: 8 },
    input: {
      ...field(currentTheme),
      backgroundColor: currentTheme?.themeBackground,
      flex: 1,
      minHeight: 52,
      paddingHorizontal: 14,
      fontSize: 16,
      letterSpacing: 1,
      color: currentTheme?.fontMainColor
    },
    button: { ...primaryButton(currentTheme), paddingHorizontal: 18 },
    buttonText: { color: currentTheme?.singleVendorOnBrand || '#000', fontWeight: '800', fontSize: 15 }
  })

export default styles
