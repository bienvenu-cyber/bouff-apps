import { radius, listCard, brandPill, primaryButton } from '../../../bouff/ui'
import { StyleSheet } from "react-native"
import { scale, verticalScale } from "../../../utils/scaling"

const styles = (props = null) =>
    StyleSheet.create({
      container: {
        flex: 1,
        backgroundColor: props?.themeBackground
      },
      scrollView: {
        flex: 1
      },
      scrollContent: {
        paddingTop: verticalScale(4),
        paddingBottom: verticalScale(20)
      },
      section: {
        ...listCard(props),
        marginHorizontal: scale(16),
        marginBottom: verticalScale(12),
        paddingHorizontal: scale(16),
        paddingVertical: verticalScale(16)
      },
      sectionTitle: {
        fontSize: scale(11),
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: verticalScale(12)
      },
      statusBadge: brandPill(props),
      statusText: {
        fontSize: scale(13)
      },
      scheduledRow: {
        flexDirection: 'row',
        alignItems: 'center'
      },
      calendarIcon: {
        marginRight: scale(8)
      },
      scheduledText: {
        fontSize: scale(14)
      },
      paymentRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center'
      },
      paymentMethod: {
        fontSize: scale(14),
        flex: 1
      },
      paymentAmount: {
        fontSize: scale(16),
        fontWeight: '600'
      },
      buttonSpacer: {
        height: verticalScale(20)
      },
      stickyBottomContainer: {
        backgroundColor: props?.themeBackground,
        paddingTop: scale(12),
        paddingHorizontal: scale(16),
        paddingBottom: scale(12),
        borderTopWidth: StyleSheet.hairlineWidth,
        borderTopColor: props?.colorBorder || '#E5E7EB',
              },
      buttonContainer: {
        paddingHorizontal: scale(16),
        paddingTop: verticalScale(4),
        paddingBottom: verticalScale(16),
        backgroundColor: props?.themeBackground,
        // borderTopWidth: 1,
        borderTopColor: props?.colorBorder || '#E5E7EB'
      },
      increaseTipButton: {
        backgroundColor: props?.singleVendorBrandSubtle || '#F3FFEE',
        borderRadius: scale(12),
        paddingVertical: verticalScale(14),
        paddingHorizontal: scale(16),
        marginBottom: verticalScale(12),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center'
      },
      trackProgressButton: { ...primaryButton(props), flexDirection: 'row' },
      buttonText: {
        fontSize: scale(16)
      }
    })

export default styles
