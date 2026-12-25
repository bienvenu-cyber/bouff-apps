// Recherche locale : accents, préfixes et petites fautes, sans appel distant.
export function normalizeSearch(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim()
}

function distance(a, b) {
  const rows = Array.from({ length: a.length + 1 }, (_, i) => [i])
  for (let j = 0; j <= b.length; j++) rows[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
    }
  }
  return rows[a.length][b.length]
}

function tokenScore(token, words) {
  let best = 0
  for (const word of words) {
    if (word === token) best = Math.max(best, 100)
    else if (word.startsWith(token)) best = Math.max(best, 80)
    else if (token.length >= 3 && word.includes(token)) best = Math.max(best, 60)
    else if (token.length >= 3) {
      const tolerance = token.length >= 6 ? 2 : 1
      const difference = distance(token, word)
      if (difference <= tolerance) best = Math.max(best, 45 - difference * 5)
    }
  }
  return best
}

export function searchMenu(items, query) {
  const tokens = normalizeSearch(query).split(' ').filter(Boolean).slice(0, 12)
  if (!tokens.length) return items
  return items.map((item, index) => {
    const titleWords = normalizeSearch(item.title).split(' ')
    const otherWords = normalizeSearch(`${item.categoryName || ''} ${item.description || ''}`).split(' ')
    const scores = tokens.map(token => Math.max(tokenScore(token, titleWords), tokenScore(token, otherWords) * 0.6))
    return { item, index, score: scores.every(Boolean) ? scores.reduce((a, b) => a + b, 0) : 0 }
  }).filter(entry => entry.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).map(entry => entry.item)
}

export function deliveryArea(location) {
  const area = location?.district || location?.neighbourhood || location?.suburb
  if (area) return area
  const address = location?.deliveryAddress
  const typed = address && address !== 'Current Location' ? address.split(',')[0].trim() : ''
  // Position repérée sans quartier connu : la ville trouvée, jamais un quartier inventé.
  return typed || location?.city || 'Choisir mon quartier'
}