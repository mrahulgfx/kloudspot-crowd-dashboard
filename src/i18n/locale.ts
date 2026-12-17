export type Lang = 'en' | 'ar'

export const LANG_STORAGE_KEY = 'cms.lang'

function readStoredLang(): Lang {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === 'ar' ? 'ar' : 'en'
  } catch {
    return 'en'
  }
}

/** The active language, also read by the Intl formatters in utils/time.ts. */
let activeLang: Lang = readStoredLang()

export function currentLang(): Lang {
  return activeLang
}

/** Arabic keeps Latin digits, the usual choice for dashboards in the Gulf. */
export function currentLocale() {
  return activeLang === 'ar' ? 'ar-u-nu-latn' : 'en-US'
}

export function setActiveLang(lang: Lang) {
  activeLang = lang
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang)
  } catch {
    /* private mode: the choice just won't persist */
  }
  applyToDocument(lang)
}

/** Only the language changes; the layout stays left-to-right in both, so nothing moves when switching. */
export function applyToDocument(lang: Lang) {
  document.documentElement.lang = lang
  document.documentElement.dir = 'ltr'
}

applyToDocument(activeLang)
