// BOUFF : lien d'avis Google du restaurant (restaurants.google_review_url).
// Le lien vient de la fiche du restaurant ; il n'est ouvert que s'il pointe
// vraiment vers Google, sinon l'appli ne propose rien.

const GOOGLE_HOST = /^(g\.page|goo\.gl|maps\.app\.goo\.gl|([a-z0-9-]+\.)*google\.[a-z.]{2,6})$/

export function googleReviewLink(url) {
  const value = typeof url === 'string' ? url.trim() : ''
  const match = /^https:\/\/([^/?#\s]+)(\/[^\s]*)?$/i.exec(value)
  if (!match) return null
  const host = match[1].toLowerCase()
  if (host.includes('@') || host.includes(':')) return null
  return GOOGLE_HOST.test(host) ? value : null
}

// L'avis Google est proposé à tous les clients, quelle que soit leur note :
// Google interdit de ne solliciter que les clients satisfaits.
export function canOfferGoogleReview(url) {
  return googleReviewLink(url) !== null
}
