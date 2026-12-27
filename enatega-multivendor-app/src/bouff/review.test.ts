import { describe, expect, it } from 'vitest'
import { canOfferGoogleReview, googleReviewLink } from './review'

describe('lien d’avis Google', () => {
  it('accepte les liens Google de la fiche', () => {
    expect(googleReviewLink(' https://g.page/r/CabcDEF/review ')).toBe('https://g.page/r/CabcDEF/review')
    expect(googleReviewLink('https://maps.app.goo.gl/AbCd123')).toBe('https://maps.app.goo.gl/AbCd123')
    expect(googleReviewLink('https://search.google.com/local/writereview?placeid=ChIJ123')).toBe('https://search.google.com/local/writereview?placeid=ChIJ123')
  })
  it('ne propose rien sans lien ou avec un lien qui ne mène pas à Google', () => {
    expect(canOfferGoogleReview(null)).toBe(false)
    expect(canOfferGoogleReview('')).toBe(false)
    expect(canOfferGoogleReview('http://g.page/r/abc')).toBe(false)
    expect(canOfferGoogleReview('https://google.com.evil.example/review')).toBe(false)
    expect(canOfferGoogleReview('https://evil.example/?u=https://g.page/r/abc')).toBe(false)
    expect(canOfferGoogleReview('https://google.com@evil.example/x')).toBe(false)
  })
})
