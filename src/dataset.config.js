import {
  languageLabels, localAddress, mwnfLinks, offeredLanguages, sectionMeta, useDataPackage,
} from '@museumwnf/viewer-core'
import { mwnfSocialLinks } from '@museumwnf/viewer-layout'
import {
  GalleryAbout, GalleryCredits, GalleryItemDetail, GalleryPartnerObjects, GalleryPartners, GalleryShell, PartnerDetail,
  galleryPartnerDetail, projectChips,
} from '@museumwnf/viewer-layout/dxa'
import { chrome } from './chrome.js'
import HubHome from './views/HubHome.vue'
import legacyPaths from './legacy-paths.json'
import GalleriesList from './views/GalleriesList.vue'

// The whole declaration of the galleries hub. Before it mounts, the website
// reads nothing from its package but the manifest: the languages it offers,
// their labels and its name come from `manifest.site`, and every record is
// loaded by the route that reads it. Nothing else in `src/` imports
// `@inventory-data`.
//
// The hub lists every MWNF gallery and legacy's partner directory, and its
// partners' MWNF Galleries objects (@museumwnf/galleries-data, inventory-app
// scripts/exporters/docs/galleries-hub-data-package.md, #2425). Legacy's hub
// is a DXA gallery, so its partner list, partner pages, partner objects and
// object pages are the gallery family's.

const { manifest } = useDataPackage()

// The languages the package declares for the site, kept where the partners'
// texts carry them: the partners are the hub's translated records, and it has
// no items for the default rule to read.
export const LANGUAGE_ENTITY = 'partners'
const languages = offeredLanguages({ entity: LANGUAGE_ENTITY })

// Every route names the section it belongs to and the entities its own view
// reads on top of that; every page loads the hub's record and its objects,
// which the shell's banner caption reads, as on a gallery site.
const meta = sectionMeta(['gallery', 'items', 'partners', 'countries'])

// ADR 009: a page names its record by reference (`<slug>-<short id>`; the
// router hands the view the full UUID).
const ITEM_REF = { id: 'items' }
const PARTNER_REF = { id: 'partners' }

// An address ADR 009 renamed: shared and bookmarked, it redirects, with its
// parameters and query.
const renamed = (path, name) => ({ path, redirect: (to) => ({ name, params: to.params, query: to.query, hash: to.hash }) })


// Legacy's addresses: a fixed list kept in this repository
// (src/legacy-paths.json, frozen from galleries-data 1.0.22's
// legacy_paths.json, pass 6 E6b). Old addresses never change, so the list
// does not either; a record added since has no legacy address. It lists no
// old country codes: no old address of the hub reaches a country filter
// (pass 10, N13).

/** An object's id by legacy's address (`<database>/<country>/<museum id>/<number>`). */
function itemIdByLegacyPath(database, country, museum, number) {
  return legacyPaths.items[`${database}/${country}/${museum}/${number}`] ?? null
}

/** A partner's id by legacy's address (`<country>/<museum id>`). */
function partnerIdByLegacyPath(country, museum) {
  return legacyPaths.partners[`${country}/${museum}`] ?? null
}

export default {
  // The dataset package this website renders. Must match the alias in
  // vite.config.js and the dependency in package.json.
  datasetPackage: '@museumwnf/galleries-data',

  // The website's name, as the package declares it.
  siteName: manifest.site?.names?.en ?? 'MWNF Galleries',

  // The address this build is deployed at, base path included: the object
  // sheet's source credit and citation, and the sibling sites' links, read it.
  site: { origin: 'https://museumwithnofrontiers.github.io/galleries' },

  // The source-database chip's colour on the object sheet, per project, from
  // the site each project is home to (manifest.projects[id].home_site): the
  // hub's objects are all MWNF Galleries records, which have no home site of
  // their own and take the Galleries chip.
  projectColors: projectChips(manifest),

  features: {
    // No generic entity pages: those routes expose the data package's shape
    // rather than the site's.
    entities: [],
  },

  // The site language. One per visit, negotiated once by viewer-core.
  languages,

  // Legacy's hub is a DXA gallery (dxa-client, site galleries, gallery 45),
  // so its chrome is the gallery family's shell, fed from `galleryShell`
  // below rather than from a gallery package.
  shell: GalleryShell,

  // Everything the shell reads to build the menu, the language switcher and
  // the header/footer link lists: legacy's menu (About · All Galleries ·
  // Partners · Credits), under the banner on the home page and above it
  // elsewhere; "Home" in the header; MWNF's pages and its social networks in
  // the footer.
  navigation: {
    languages: languageLabels(languages),
    links: [
      { section: 'about', label: 'galleries.nav.about', to: { name: 'about' } },
      { section: 'galleries', label: 'galleries.nav.allGalleries', to: { name: 'galleries', params: { page: '1' } } },
      { section: 'partners', label: 'core.nav.partners', to: { name: 'partners' } },
      { section: 'credits', label: 'galleries.nav.credits', to: { name: 'credits' } },
    ],
    headerLinks: [{ label: 'core.nav.home', to: { name: 'home' } }],
    footerLinks: [
      { label: 'core.footer.aboutMwnf', href: mwnfLinks.about, external: true },
      { label: 'core.footer.contact', href: mwnfLinks.contact, external: true },
      { label: 'core.footer.legalNotice', href: mwnfLinks.legalNotice, external: true },
      { label: 'core.footer.credits', href: mwnfLinks.credits, external: true },
      { label: 'core.footer.cookies', href: mwnfLinks.cookies, external: true },
    ],
    placement: ({ section }) => (section === 'home' ? 'after-banner' : 'before-banner'),
    socialLinks: mwnfSocialLinks,
    // The inner pages' banner titles, as a gallery's; the galleries list has
    // its own (`banner.title` below).
    sectionTitles: {
      about: 'core.section.about',
      credits: 'core.section.credits',
      partners: 'core.section.partners',
      database: 'core.section.database',
    },
  },

  // Legacy's banner: a strip with the hub's name on the home page, its "»"
  // leading to the galleries list's first page; a section strip on every
  // other page, titled "Galleries List" over every gallery (/galleries) and
  // not at all over a page of them (/galleries?page=<n>).
  banner: {
    variant: ({ section }) => (section === 'home' ? 'strip' : 'section'),
    captionLabel: 'layout.banner.detailFrom',
    title: ({ route, t }) => (route?.name === 'galleries' && !route.query?.page ? t('galleries.list.bannerTitle') : ''),
    enter: ({ section, t }) => (section === 'home'
      ? { label: '»', href: localAddress({ path: '/galleries', query: { page: '1' } }), ariaLabel: t('gallery.nav.allGalleries') }
      : null),
  },

  // What differs from a gallery's shell: the hub's name in the header on
  // inner pages and over the home banner, legacy's "Welcome to" above it on
  // the home page and no line above the header's, and gallery 45's banner
  // picture from this repository. The banner's caption is the shell's own,
  // from the package's `gallery.json` and the object it names. Legacy's hub
  // has no search, so no "Database replaced" tip either.
  galleryShell: {
    notice: false,
    headerEyebrow: '',
    headerTitle: 'galleries.identity.title',
    bannerEyebrow: 'galleries.home.welcomeTo',
    bannerTitle: 'galleries.identity.title',
    bannerImage: 'banner.jpg',
  },

  // The site's own chrome files (inventory-app#2233 D7), all legacy's: the
  // MWNF logo, the three virtual museums' banners and the hub's banner
  // (src/chrome.js). Each gallery's tile picture sits in src/assets/tiles.
  chrome,
  brand: { logo: 'logo.png', alt: 'galleries.identity.organisation' },

  links: mwnfLinks,

  // The route map. Every route is named, says which section it belongs to,
  // and declares the entities its view reads, so the router loads them before
  // the view is created. The home page is registered here rather than through
  // `views.home` so that it can declare its entities too.
  extraViews: [
    {
      path: '/',
      name: 'home',
      component: HubHome,
      meta: meta('home', 'galleries', 'partners', 'countries'),
    },
    {
      // Every gallery; `?page=<n>`, eight of them, as legacy's /list and
      // /list/<page> (ADR 009: a page number is in the query).
      path: '/galleries',
      name: 'galleries',
      component: GalleriesList,
      meta: meta('galleries', 'galleries'),
    },
    {
      path: '/partners',
      name: 'partners',
      component: GalleryPartners,
      meta: meta('partners', 'partners', 'countries', 'items'),
    },
    {
      path: '/partner/:id',
      name: 'partner',
      component: PartnerDetail,
      props: (route) => ({ id: route.params.id, family: galleryPartnerDetail }),
      meta: { ...meta('partners', 'partners', 'countries', 'items', 'languages'), refs: PARTNER_REF },
    },
    {
      path: '/partner/:id/items',
      name: 'partner-objects',
      component: GalleryPartnerObjects,
      meta: { ...meta('partners', 'partners', 'countries', 'items'), refs: PARTNER_REF },
    },
    {
      path: '/item/:id',
      name: 'item',
      component: GalleryItemDetail,
      props: true,
      meta: {
        ...meta(
          'database', 'items', 'partners', 'countries', 'languages', 'tags', 'dynasties', 'glossary', 'timelines',
          'timeline_events',
        ),
        refs: ITEM_REF,
      },
    },
    // The About and Credits pages as a gallery's, in legacy's centred column:
    // About reads the shared entry, which locales/en.json overloads with the
    // hub's own text, as it does the partner list's introduction.
    {
      path: '/about',
      name: 'about',
      component: GalleryAbout,
      meta: meta('about'),
    },
    {
      path: '/credits',
      name: 'credits',
      component: GalleryCredits,
      props: { bodyKey: 'galleries.credits.body' },
      meta: meta('credits'),
    },
    // 3.x's addresses: legacy's list, and a partner's objects.
    {
      path: '/list/:page?',
      redirect: (to) => ({ name: 'galleries', query: { ...to.query, ...(to.params.page ? { page: to.params.page } : {}) }, hash: to.hash }),
    },
    renamed('/partner/:id/objects', 'partner-objects'),
  ],

  // Legacy's addresses, each resolving onto a canonical route above.
  legacyRoutes: [
    {
      path: '/partner/:database/:country/:museum/:language?',
      resolve: ({ country, museum }) => {
        const id = partnerIdByLegacyPath(country, museum)
        return id ? { name: 'partner', params: { id } } : null
      },
    },
    {
      path: '/partner-objects/:database/:country/:museum/:page?',
      resolve: ({ country, museum, page }) => {
        const id = partnerIdByLegacyPath(country, museum)
        if (!id) return null
        return { name: 'partner-objects', params: { id }, query: Number(page) > 1 ? { page } : {} }
      },
    },
    {
      path: '/database-item/:database/:country/:museum/:number/:language?',
      resolve: ({ database, country, museum, number }) => {
        const id = itemIdByLegacyPath(database, country, museum, number)
        return id ? { name: 'item', params: { id } } : null
      },
    },
  ],
}
