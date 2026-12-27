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

export function orderCardState({ status, isPickup = false, eta = null, autoClosedAt = null, deliveredAt = null, now = Date.now() }) {
  const s = normalize(status)
  const steps = orderSteps(isPickup)
  const total = steps.length - 1
  const index = steps.indexOf(s)
  const step = index < 0 ? 0 : Math.min(index + 1, total)
  const base = { step, total, minutesLeft: null, from: null, to: null }

  if (s === 'CANCELLED') return { ...base, step: 0, key: 'cancelled' }
  if (s === 'AWAITING_PAYMENT') return { ...base, key: 'awaiting_payment' }
  if (s === 'DELIVERED') return { ...base, step: total, key: autoClosedAt && !deliveredAt ? 'done_estimated' : isPickup ? 'done_pickup' : 'done_delivery' }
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

// Heure réelle de chaque étape déjà franchie (jamais d'heure pour une étape à
// venir) : envoi, acceptation, prête, départ, remise.
export function orderStepTimes(order, isPickup) {
  const steps = orderSteps(isPickup)
  const reached = orderStepIndex(order?.orderStatus, isPickup)
  const source = {
    PENDING: order?.createdAt,
    ACCEPTED: order?.acceptedAt,
    ASSIGNED: order?.preparationTime,
    PICKED: order?.pickedAt,
    DELIVERED: order?.deliveredAt || order?.completionTime
  }
  const out = {}
  steps.forEach((key, index) => {
    const at = index <= reached ? time(source[key]) : null
    if (at !== null) out[key] = at
  })
  return out
}

// Ce que le client peut dire sur la réception. Il peut confirmer dès que la
// commande est prête, et tant que la fin n'est qu'automatique. Il peut signaler
// « pas reçue » une seule fois, pour une livraison partie ou terminée toute seule.
export function receiptActions({ status, isPickup = false, autoClosedAt = null, deliveredAt = null, issueAt = null }) {
  const s = normalize(status)
  const estimated = s === 'DELIVERED' && !!autoClosedAt && !deliveredAt
  const canConfirm = s === 'ASSIGNED' || s === 'PICKED' || estimated
  const canReport = !isPickup && !issueAt && (s === 'PICKED' || estimated)
  return { canConfirm, canReport, reported: !!issueAt && !deliveredAt && (canConfirm || estimated) }
}

// Libellé lisible de l'état d'une commande dans l'historique : jamais le code
// brut (« PENDING »), jamais de mention de livreur.
export function orderStatusLabel(status, lang = 'fr') {
  const fr = { PENDING: 'Envoyée', AWAITING_PAYMENT: 'Paiement en attente', ACCEPTED: 'En préparation', ASSIGNED: 'Prête', PICKED: 'En route', DELIVERED: 'Terminée', CANCELLED: 'Annulée', SCHEDULED: 'Programmée' }
  const en = { PENDING: 'Sent', AWAITING_PAYMENT: 'Awaiting payment', ACCEPTED: 'Being prepared', ASSIGNED: 'Ready', PICKED: 'On the way', DELIVERED: 'Completed', CANCELLED: 'Cancelled', SCHEDULED: 'Scheduled' }
  const labels = String(lang).startsWith('en') ? en : fr
  return labels[normalize(String(status || 'PENDING').toUpperCase())] || labels.PENDING
}
