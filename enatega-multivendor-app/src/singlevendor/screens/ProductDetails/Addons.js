import i18next from 'i18next'
import { View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native'
import React, { useContext } from 'react'
import OptionList from './OptionsList'
import ThemeContext from '../../../ui/ThemeContext/ThemeContext'
import { theme } from '../../../utils/themeColors'
import { FlashMessage } from '../../../ui/FlashMessage/FlashMessage'
import { canPickOption } from './optionRules'

// BOUFF : les choix facultatifs (sauces) s'affichent en pastilles sur une ligne
// défilante, au lieu d'une longue liste. Les choix obligatoires gardent la liste.
const ChipGroup = ({ addon, selectedIds, onChange }) => {
  const themeContext = useContext(ThemeContext)
  const currentTheme = theme[themeContext.ThemeValue]
  const s = styles(currentTheme)
  const max = Number(addon.quantityMaximum) || 0
  const groupIds = addon.options.map((o) => o.id)

  const onPress = (id) => {
    if (selectedIds.includes(id)) return onChange(selectedIds.filter((x) => x !== id), id)
    if (!canPickOption(selectedIds, groupIds, max)) {
      return FlashMessage({ message: `${max} maximum` })
    }
    onChange([...selectedIds, id], id)
  }

  return (
    <View style={s.container}>
      <View style={s.header}>
        <Text style={s.title}>{addon.title}</Text>
        <Text style={s.hint}>{max > 0 ? `Au choix · ${max} maximum` : i18next.t('Optional')}</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
        {addon.options.map((option) => {
          const selected = selectedIds.includes(option.id)
          const extra = Number(option.price) || 0
          return (
            <TouchableOpacity
              key={option.id}
              activeOpacity={0.8}
              accessibilityRole='checkbox'
              accessibilityState={{ checked: selected }}
              onPress={() => onPress(option.id)}
              style={[s.chip, selected && s.chipSelected]}
            >
              <Text style={[s.chipText, selected && s.chipTextSelected]}>{option.title}</Text>
              {extra > 0 && <Text style={[s.extra, selected && s.chipTextSelected]}>+{extra} F</Text>}
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  )
}

const Addons = ({ selectedVariation, selectedAddonIds, setSelectedAddonIds }) => {
  return selectedVariation?.addons?.map((addon) => {
    const onChange = (value, optionId) => setSelectedAddonIds(value, optionId, addon.id)
    if (!Number(addon.quantityMinimum)) {
      return <ChipGroup key={addon.id} addon={addon} selectedIds={selectedAddonIds} onChange={onChange} />
    }
    return <OptionList key={addon.id} title={addon.title} subtitle={i18next.t('Optional')} list={addon.options} selectedIds={selectedAddonIds} onChange={onChange} />
  })
}

export default Addons

const styles = (currentTheme) =>
  StyleSheet.create({
    container: { gap: 14 },
    header: { paddingHorizontal: 16, gap: 6 },
    title: { color: currentTheme.fontMainColor, fontSize: 18, fontWeight: '800', letterSpacing: -0.3 },
    hint: { color: currentTheme.fontSecondColor, fontSize: 13, fontWeight: '500' },
    row: { paddingHorizontal: 16, gap: 8, paddingBottom: 2 },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 48,
      paddingHorizontal: 16,
      borderRadius: 18,
      borderWidth: 1.5,
      borderColor: currentTheme.newBorderColor2,
      backgroundColor: currentTheme.cardBackground
    },
    chipSelected: { borderColor: currentTheme.singleVendorBrand, backgroundColor: currentTheme.singleVendorBrand },
    chipText: { color: currentTheme.fontMainColor, fontSize: 15, fontWeight: '600' },
    chipTextSelected: { color: currentTheme.singleVendorOnBrand },
    extra: { color: currentTheme.fontSecondColor, fontSize: 13, fontWeight: '600' }
  })
