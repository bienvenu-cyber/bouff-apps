import { StyleSheet } from 'react-native'
import { listCard } from '../../../bouff/ui'
import { scale, verticalScale } from '../../../utils/scaling'

const styles = (props = null) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: props !== null ? props.themeBackground : '#F9FAFB'
    },
    scrollView: {
      flex: 1
    },
    scrollContent: {
      flexGrow: 1,
      paddingTop: verticalScale(16),
      paddingBottom: verticalScale(24)
    },
    menuContainer: {
      ...listCard(props),
      marginHorizontal: scale(16)
    },
    separator: {
      height: StyleSheet.hairlineWidth,
      marginLeft: scale(66),
      backgroundColor: props?.horizontalLine || '#E5E5E5'
    }
  })

export default styles
