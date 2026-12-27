import { StyleSheet } from 'react-native'
import { listCard } from '../../../bouff/ui'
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
      paddingTop: verticalScale(12)
    },
    listContainer: {
      ...listCard(currentTheme),
      marginHorizontal: scale(16)
    }
  })

export default styles
