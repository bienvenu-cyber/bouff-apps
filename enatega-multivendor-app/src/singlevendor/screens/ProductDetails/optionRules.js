// Un choix de plus est permis tant que le maximum du groupe n'est pas atteint (0 = sans limite).
export function canPickOption(selectedIds, groupOptionIds, max) {
  if (!max) return true
  return selectedIds.filter((id) => groupOptionIds.includes(id)).length < max
}
