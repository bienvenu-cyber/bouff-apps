import React, { useEffect, useState } from 'react'
import { Animated, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { Feather } from '@expo/vector-icons'
import { deliveryArea } from '../../../bouff/menuSearch'
import { fetchReverseGeocode } from '../../../api/googleMapsProxy'

export default function SmartHomeHeader({ currentTheme, location, onOpen, query, onChangeText, collapse }) {
  const s = styles(currentTheme)
  const [resolvedArea, setResolvedArea] = useState(null)
  const latitude = location?.latitude
  const longitude = location?.longitude
  useEffect(() => {
    let active = true
    setResolvedArea(null)
    if (latitude == null || longitude == null || !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) return
    fetchReverseGeocode({ latitude: Number(latitude), longitude: Number(longitude) })
      .then(result => { if (active && result?.district) setResolvedArea(result.district) })
      .catch(() => {}) // Keep the chosen address if geocoding is unavailable.
    return () => { active = false }
  }, [latitude, longitude])
  const area = deliveryArea({ ...location, district: location?.district || resolvedArea })
  return (
    <View style={s.header}>
      <Animated.View style={[s.top, { height: collapse.interpolate({ inputRange: [0, 64], outputRange: [64, 0], extrapolate: 'clamp' }), opacity: collapse.interpolate({ inputRange: [0, 48], outputRange: [1, 0], extrapolate: 'clamp' }) }]}>
        <Image source={require('../../../../assets/icon.png')} style={s.logo} resizeMode='contain' accessibilityLabel='BOUFF' />
        <Pressable onPress={onOpen} style={s.address} accessibilityRole='button' accessibilityLabel={`Livrer à : ${area}`}>
          <View style={s.addressText}>
            <Text style={s.caption}>Livrer à</Text>
            <Text numberOfLines={1} style={s.area}>{area}</Text>
          </View>
          <Feather name='chevron-down' size={18} color='#FF7A1A' />
        </Pressable>
      </Animated.View>
      <View style={s.search}>
        <Feather name='search' size={20} color='#FF7A1A' />
        <TextInput value={query} onChangeText={onChangeText} placeholder='Un plat, une boisson, une envie…' placeholderTextColor={currentTheme.fontSecondColor} style={s.input} accessibilityLabel='Rechercher dans le menu' returnKeyType='search' autoCorrect={false} />
        {!!query && <Pressable onPress={() => onChangeText('')} accessibilityRole='button' accessibilityLabel='Effacer la recherche' hitSlop={10} style={s.clear}><Feather name='x' size={18} color={currentTheme.fontMainColor} /></Pressable>}
      </View>
    </View>
  )
}

const styles = theme => StyleSheet.create({
  header: { backgroundColor: theme.themeBackground, paddingHorizontal: 16, paddingBottom: 10 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', overflow: 'hidden' },
  logo: { width: 84, height: 60, borderRadius: 10 },
  address: { flexDirection: 'row', alignItems: 'center', flexShrink: 1, minHeight: 44, marginLeft: 16, maxWidth: '65%', gap: 8 },
  addressText: { flexShrink: 1 },
  caption: { color: theme.fontSecondColor, fontSize: 12, textAlign: 'right' },
  area: { color: theme.fontMainColor, fontSize: 14, fontWeight: '700', textAlign: 'right', marginTop: 3 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, backgroundColor: theme.cardBackground, borderRadius: 14, borderWidth: 1, borderColor: theme.colorBorder || theme.borderColor || '#393939', paddingHorizontal: 12 },
  input: { flex: 1, minWidth: 0, color: theme.fontMainColor, fontSize: 14, paddingVertical: 10 },
  clear: { minWidth: 32, minHeight: 40, alignItems: 'center', justifyContent: 'center' }
})