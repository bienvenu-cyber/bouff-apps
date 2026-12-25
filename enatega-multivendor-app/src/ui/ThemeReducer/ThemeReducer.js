import AsyncStorage from '@react-native-async-storage/async-storage'

// `persist: false` = thème suivi du téléphone : rien n'est enregistré, pour que
// seul un choix fait dans l'app devienne le choix du client.
const ThemeReducer = (state, action) => {
  const next = action.type === 'Dark' ? 'Dark' : 'Pink'
  if (action.persist !== false) AsyncStorage.setItem('theme', next)
  return next
}
export default ThemeReducer
