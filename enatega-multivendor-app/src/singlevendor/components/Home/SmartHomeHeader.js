import React, { useEffect, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { deliveryArea } from '../../../bouff/menuSearch'
import { fetchReverseGeocode } from '../../../api/googleMapsProxy'

// Logo sans fond : lettres claires sur thème sombre, lettres noires sur thème clair.
const LOGO_DARK = require('../../../../assets/home-logo-dark.png')
const LOGO_LIGHT = require('../../../../assets/home-logo-light.png')

export default function SmartHomeHeader({ currentTheme, dark, location, onOpen, query, onChangeText }) {
  const [focused, setFocused] = useState(false)
  const s = styles(currentTheme)
  const [resolved, setResolved] = useState(null)
  const [resolving, setResolving] = useState(false)
  const latitude = location?.latitude
  const longitude = location?.longitude
  useEffect(() => {
    let active = true
    setResolved(null)
    if (latitude == null || longitude == null || !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) return
    setResolving(true)
    fetchReverseGeocode({ latitude: Number(latitude), longitude: Number(longitude) })
      .then(result => { if (active && result?.status === 'OK') setResolved(result) })
      .catch(() => {}) // Keep the chosen address if geocoding is unavailable.
      .finally(() => { if (active) setResolving(false) })
    return () => { active = false }
  }, [latitude, longitude])
  const found = deliveryArea({ ...location, district: location?.district || resolved?.district, city: resolved?.city })
  const area = resolving && found === 'Choisir mon quartier' ? 'Localisation…' : found
  return (
    <View style={s.header}>
      <View style={s.top}>
        <Image source={dark ? LOGO_DARK : LOGO_LIGHT} style={s.logo} resizeMode='contain' accessibilityLabel='BOUFF' />
        <Pressable onPress={onOpen} style={s.address} accessibilityRole='button' accessibilityLabel={`Livrer à : ${area}`}>
          <View style={s.addressText}>
            <Text style={s.caption}>Livrer à</Text>
            <Text numberOfLines={1} style={s.area}>{area}</Text>
          </View>
          <Feather name='chevron-down' size={18} color={currentTheme.singleVendorBrandForeground} />
        </Pressable>
      </View>
      <View style={[s.search, focused && s.searchFocused]}>
        <Feather name='search' size={20} color={currentTheme.singleVendorBrandForeground} />
        <TextInput onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} value={query} onChangeText={onChangeText} placeholder='Un plat, une boisson, une envie…' placeholderTextColor={currentTheme.fontSecondColor} style={s.input} accessibilityLabel='Rechercher dans le menu' returnKeyType='search' autoCorrect={false} />
        {!!query && <Pressable onPress={() => onChangeText('')} accessibilityRole='button' accessibilityLabel='Effacer la recherche' hitSlop={10} style={s.clear}><Feather name='x' size={18} color={currentTheme.fontMainColor} /></Pressable>}
      </View>
    </View>
  )
}

const styles = theme => StyleSheet.create({
  header: { backgroundColor: theme.themeBackground, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colorBorder },
  top: { minHeight: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  logo: { width: 104, height: 52 },
  address: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, minHeight: 44, marginLeft: 16, maxWidth: '65%', gap: 8, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, backgroundColor: theme.cardBackground, borderWidth: StyleSheet.hairlineWidth, borderColor: theme.colorBorder },
  addressText: { flexShrink: 1 },
  caption: { color: theme.fontSecondColor, fontSize: 10, fontWeight: '600', letterSpacing: 0.6, textAlign: 'right' },
  area: { color: theme.fontMainColor, fontSize: 14, fontWeight: '700', textAlign: 'right', marginTop: 3 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52, backgroundColor: theme.cardBackground, borderRadius: 18, borderWidth: 1, borderColor: theme.colorBorder, paddingHorizontal: 14 },
  searchFocused: { borderColor: theme.singleVendorBrand, backgroundColor: theme.singleVendorBrandSubtle },
  input: { flex: 1, minWidth: 0, color: theme.fontMainColor, fontSize: 14, paddingVertical: 10 },
  clear: { minWidth: 32, minHeight: 40, alignItems: 'center', justifyContent: 'center' }
})
