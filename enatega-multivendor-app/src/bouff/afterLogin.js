// BOUFF : le client remplit son panier sans compte. Quand il appuie sur
// « Commander », on note son intention pour le ramener à la commande
// juste après la connexion ou la création du compte. La demande est gardée
// sur le téléphone : ouvrir sa messagerie pour confirmer l'e-mail peut
// fermer l'application.
import { getCartLines } from './cart'
import { bouffStorage } from './storage'

const VALID_MS = 30 * 60 * 1000
const KEY = 'bouff/checkout-after-login'

function requestedAt() {
  const at = Number(bouffStorage.getItem(KEY))
  return Number.isFinite(at) ? at : 0
}

export function requestCheckoutAfterLogin() {
  bouffStorage.setItem(KEY, String(Date.now()))
}

export function checkoutPending(now = Date.now(), cartLines = getCartLines().length) {
  const at = requestedAt()
  return at > 0 && now >= at && now - at < VALID_MS && cartLines > 0
}

// Routes à ouvrir après connexion : l'accueil, puis la commande si elle était demandée.
export function routesAfterLogin(homeRoute) {
  const pending = checkoutPending()
  bouffStorage.removeItem(KEY)
  return pending ? [homeRoute, { name: 'SingleVendorCheckout' }] : [homeRoute]
}
