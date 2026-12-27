import { View } from 'react-native'
import React from 'react'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { tr } from '../../../utils/tr'

const ProductOtherDetails = ({ t, currentTheme, productOtherDetails, title }) => {
  return (
    <View style={{ gap: 10, marginHorizontal: 16, padding: 16, borderRadius: 22, backgroundColor: currentTheme.cardBackground, borderWidth: 1, borderColor: currentTheme.colorBorder }}>
        <TextDefault bolder={title === tr('Détails du produit', 'Product details') || title === 'Product details'} bold={title !== 'Product details '} H4>
          {t(title)}
        </TextDefault>

      <View style={{ gap: 5 }}>
        <TextDefault H5 style={{ fontSize: 14, lineHeight: 22 }} textColor={currentTheme.fontSecondColor}>
          {productOtherDetails}
        </TextDefault>

      </View>
    </View>
  )
}

export default ProductOtherDetails
