import { entityRef, partnerView, useDataPackage } from '@museumwnf/viewer-core'
import { chromePicture } from '@museumwnf/viewer-layout'
import { chrome } from '../chrome.js'

// The hub's records, read the one way every website reads them: lazily, each
// entity a shared ref that stays `null` until a route declaring it in
// `meta.entities` brings its chunk in. Nothing here imports `@inventory-data`.
//
// The package (@museumwnf/galleries-data, inventory-app
// scripts/exporters/docs/galleries-hub-data-package.md) carries every gallery
// the hub lists, in the hub's order, and legacy's partner directory. It
// carries no items.

const pkg = useDataPackage()

export const galleries = entityRef('galleries')
export const partners = entityRef('partners')
export const countries = entityRef('countries')

/** English texts of the partners and their countries, which every partner label reads. */
export function loadEnglish() {
  return Promise.all([pkg.loadTranslations('partners', 'en'), pkg.loadTranslations('countries', 'en')])
}

export function countryLabel(countryId, lang = 'en') {
  return pkg.tr('countries', countryId, lang).name ?? countryId ?? ''
}

// ── Galleries ────────────────────────────────────────────────────────────

/** A gallery's name in `lang`, English where it has none in that language. */
export function galleryName(gallery, lang = 'en') {
  return gallery?.names?.[lang] ?? gallery?.names?.en ?? ''
}

/**
 * Where a gallery lives: its website's address, which the package ships ready
 * to link (`url`, galleries-data 1.0.19). The hub knows no host of its own.
 */
export function galleryUrl(gallery) {
  return gallery?.url || null
}

/**
 * The gallery's tile picture: legacy's (the `zoom` size of the picture the
 * package's `image_path` names), kept in this repository at
 * `theme/assets/chrome/<image_path>` rather than read from the legacy media
 * server (inventory-app#2233, decision D7). A gallery with no copy shows none.
 */
export function galleryImage(gallery) {
  return chromePicture(chrome, gallery?.image_path)
}

// Each gallery's icon on the galleries list: legacy's own pictures, which only
// ever lived in its client, kept here under the gallery's id.
const icons = import.meta.glob('../assets/galleries/*.png', { eager: true, import: 'default' })

export function galleryIcon(gallery) {
  return icons[`../assets/galleries/${gallery?.id}.png`] ?? null
}

/** `count` records at random, reshuffled per call: legacy drew its featured picks per request. */
export function pickRandom(records, count) {
  const pool = [...(records ?? [])]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, count)
}

// ── Partners ─────────────────────────────────────────────────────────────

const partnerRoute = (partner) => ({ name: 'partner', params: { id: partner.id } })

/**
 * What differs by site in viewer-core's partner view-model: the country
 * label, the partner's own page and the page of its objects (legacy's
 * "View objects", for a partner holding some, #2425).
 */
export const partnerViewCtx = {
  countryLabel: (id) => countryLabel(id),
  route: partnerRoute,
  objectsRoute: (partner) => (partner.item_count > 0 ? { name: 'partner-objects', params: { id: partner.id } } : null),
}

/**
 * Legacy's featured partners: `count` of them at random, as viewer-core's
 * `partnerView()` builds them, drawn from the partners the panel marks
 * Featured (partners.json `featured`), or from every partner while none is.
 */
export function featuredPartners(count, lang = 'en') {
  const all = partners.value ?? []
  const featured = all.filter((partner) => partner.featured === true)
  return pickRandom(featured.length ? featured : all, count).map((partner) =>
    partnerView(partner, pkg.tr('partners', partner.id, lang), partnerViewCtx),
  )
}

// The partner list, a partner's page and its objects are the gallery
// family's (dataset.config.js), as legacy's hub was a DXA gallery.
