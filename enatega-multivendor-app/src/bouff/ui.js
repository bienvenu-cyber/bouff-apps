// BOUFF : repères visuels communs aux écrans de l'appli client (formes
// arrondies, zones tactiles confortables). Les couleurs restent dans le thème.
import { scale } from '../utils/scaling'

export const radius = { chip: scale(10), field: scale(14), card: scale(16), button: scale(16), sheet: scale(24), pill: 999 }
export const touch = { min: 48, button: 52 }

// Bouton principal : même forme sur tous les écrans.
export const primaryButton = (theme) => ({
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: touch.button,
  borderRadius: radius.button,
  backgroundColor: theme?.singleVendorBrand || '#FF7A1A'
})

// Bouton secondaire : contour discret, même gabarit.
export const secondaryButton = (theme) => ({
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: touch.button,
  borderRadius: radius.button,
  borderWidth: 1,
  borderColor: theme?.singleVendorBorder || '#D1D5DB',
  backgroundColor: 'transparent'
})

// Bouton retour : rond plat avec contour discret, même gabarit partout.
export const backCircle = (theme) => ({
  width: scale(40),
  height: scale(40),
  borderRadius: scale(20),
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: theme?.cardBackground || theme?.colorBgTertiary || '#FFFFFF',
  borderWidth: 1,
  borderColor: theme?.singleVendorBorder ? `${theme.singleVendorBorder}66` : 'rgba(127,127,127,0.25)'
})

// Carte de liste : fond, coins arrondis et contour discret.
export const listCard = (theme) => ({
  backgroundColor: theme?.cardBackground || '#FFFFFF',
  borderRadius: scale(20),
  borderWidth: 1,
  borderColor: theme?.singleVendorBorder ? `${theme.singleVendorBorder}55` : 'rgba(127,127,127,0.2)',
  overflow: 'hidden'
})

// Champ de saisie : même hauteur, arrondi et contour dans tous les formulaires.
export const field = (theme) => ({
  minHeight: 54,
  borderRadius: radius.field,
  borderWidth: 1,
  borderColor: theme?.singleVendorBorder ? `${theme.singleVendorBorder}88` : 'rgba(127,127,127,0.3)',
  backgroundColor: theme?.cardBackground || '#FFFFFF'
})

// Libellé de champ : petit, en majuscules espacées.
export const fieldLabel = (theme) => ({
  fontSize: scale(11),
  letterSpacing: 0.8,
  textTransform: 'uppercase',
  color: theme?.colorTextMuted || theme?.fontSecondColor || '#6B7280'
})

// Pastille d'état aux couleurs BOUFF (jamais de jaune).
export const brandPill = (theme) => ({
  alignSelf: 'flex-start',
  paddingHorizontal: scale(12),
  paddingVertical: scale(6),
  borderRadius: radius.pill,
  backgroundColor: theme?.singleVendorBrandSubtle || 'rgba(255,122,26,0.14)'
})
