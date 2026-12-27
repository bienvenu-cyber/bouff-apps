// BOUFF : état affiché au client pour une commande en cours (carte d'accueil
// et page de suivi). Aucune mention de livreur : BOUFF travaille avec des
// coursiers externes, et une commande à emporter n'a jamais de livreur.

const PICKUP_STEPS = ['PENDING', 'ACCEPTED', 'ASSIGNED', 'DELIVERED']
const DELIVERY_STEPS = ['PENDING', 'ACCEPTED', 'ASSIGNED', 'PICKED', 'DELIVERED']

const normalize = (status) => {
  if (status === 'ON_ROUTE') return 'PICKED'
  if (status === 'COMPLETED') return 'DELIVERED'
  if (status === 'CANCELLEDBYREST') return 'CANCELLED'
  return status
}

const time = (value) => {
  const n = value ? new Date(value).getTime() : NaN
  return Number.isFinite(n) ? n : null
}

export function orderSteps(isPickup) {
  return isPickup ? PICKUP_STEPS : DELIVERY_STEPS
}

// Position de la commande dans son parcours ; -1 tant qu'elle n'est pas envoyée
// en cuisine (paiement en attente) ou si elle est annulée.
export function orderStepIndex(status, isPickup) {
  return orderSteps(isPickup).indexOf(normalize(status))
}

export function orderCardState({ status, isPickup = false, eta = null, autoClosedAt = null, now = Date.now() }) {
  const s = normalize(status)
  const steps = orderSteps(isPickup)
  const total = steps.length - 1
  const index = steps.indexOf(s)
  const step = index < 0 ? 0 : Math.min(index + 1, total)
  const base = { step, total, minutesLeft: null, from: null, to: null }

  if (s === 'CANCELLED') return { ...base, step: 0, key: 'cancelled' }
  if (s === 'AWAITING_PAYMENT') return { ...base, key: 'awaiting_payment' }
  if (s === 'DELIVERED') return { ...base, step: total, key: autoClosedAt ? 'done_estimated' : isPickup ? 'done_pickup' : 'done_delivery' }
  if (s === 'ASSIGNED') return { ...base, key: isPickup ? 'ready_pickup' : 'ready_delivery' }
  if (s === 'PICKED') {
    return { ...base, key: 'on_the_way', from: time(eta?.windowStartAt), to: time(eta?.windowEndAt) }
  }
  if (s === 'ACCEPTED') {
    const ready = time(eta?.readyAt)
    if (ready === null) return { ...base, key: 'preparing' }
    const minutesLeft = Math.ceil((ready - now) / 60000)
    return minutesLeft > 0
      ? { ...base, key: 'preparing', minutesLeft, to: ready }
      : { ...base, key: 'preparing_late' }
  }
  return { ...base, key: 'sent' }
}
