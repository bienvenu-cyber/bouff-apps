import { useContext, useEffect, useRef } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as ExpoLocation from 'expo-location'
import { LocationContext } from '../../context/Location'

// BOUFF : repère le client à l'ouverture de l'app (pas de suivi en
// arrière-plan). L'autorisation n'est demandée qu'une seule fois. Une adresse
// choisie par le client n'est jamais remplacée : seule la position automatique
// (« Current Location ») est remise à jour.
const ASKED_KEY = 'bouff_location_permission_asked'
const AUTO = 'Current Location'
const MOVED_DEGREES = 0.0015 // ≈ 150 m : en dessous, on garde la position connue.

export default function useAutoLocation() {
  const { location, setLocation, isLocationLoaded } = useContext(LocationContext)
  const done = useRef(false)

  useEffect(() => {
    if (!isLocationLoaded || done.current) return
    if (location && location.label !== AUTO) return
    done.current = true
    const previous = location
    const apply = coords => {
      if (!coords) return
      if (previous && Math.abs(previous.latitude - coords.latitude) < MOVED_DEGREES && Math.abs(previous.longitude - coords.longitude) < MOVED_DEGREES) return
      setLocation({ label: AUTO, deliveryAddress: AUTO, latitude: coords.latitude, longitude: coords.longitude })
    }
    ;(async () => {
      try {
        let { status, canAskAgain } = await ExpoLocation.getForegroundPermissionsAsync()
        if (status !== 'granted') {
          if (previous) return
          const asked = await AsyncStorage.getItem(ASKED_KEY)
          if (asked || !canAskAgain) return
          await AsyncStorage.setItem(ASKED_KEY, '1')
          status = (await ExpoLocation.requestForegroundPermissionsAsync()).status
          if (status !== 'granted') return
        }
        // Dernière position connue : quartier affiché tout de suite.
        if (!previous) {
          const last = await ExpoLocation.getLastKnownPositionAsync().catch(() => null)
          apply(last?.coords)
        }
        const pos = await ExpoLocation.getCurrentPositionAsync({ accuracy: ExpoLocation.Accuracy.Balanced })
        apply(pos?.coords)
      } catch (e) {
        // Pas de position : l'en-tête invite à choisir le quartier.
      }
    })()
  }, [isLocationLoaded, location, setLocation])
}
