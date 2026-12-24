// Même règle partout (connexion, inscription, mot de passe oublié) :
// accepte prenom+bouff@exemple.africa, refuse espaces et domaine sans point.
export const emailRegex = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/
export const validEmail = (value) => emailRegex.test(String(value ?? '').trim())
export const passRegex = /^(?=.*\d)(?=.*[a-zA-Z]).{8,}$/
export const nameRegex = /^[\p{L}][\p{L}\s'-]+$/u
export const phoneRegex = /^\d{7,15}$/


// Handlers
export const escapeRegExp = (string) => {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') // $& means the whole matched string
  }