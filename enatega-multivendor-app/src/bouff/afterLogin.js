// BOUFF : le client remplit son panier sans compte. Quand il appuie sur
// « Commander », on note son intention pour le ramener à la commande
// juste après la connexion ou la création du compte.
import { getCartLines } from './cart'

const VALID_MS = 30 * 60 * 1000
let requestedAt = 0

export function requestCheckoutAfterLogin() {
  requestedAt = Date.now()
}

export function checkoutPending(now = Date.now(), cartLines = getCartLines().length) {
  return requestedAt > 0 && now - requestedAt < VALID_MS && cartLines > 0
}

// Routes à ouvrir après connexion : l'accueil, puis la commande si elle était demandée.
export function routesAfterLogin(homeRoute) {
  const pending = checkoutPending()
  requestedAt = 0
  return pending ? [homeRoute, { name: 'SingleVendorCheckout' }] : [homeRoute]
}
