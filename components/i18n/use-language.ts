'use client'

import { useSyncExternalStore } from 'react'
import { readLang, translate, writeLang, type Lang } from '@/lib/i18n'

function subscribe(callback: () => void) {
  window.addEventListener('campusscope:lang', callback)
  return () => window.removeEventListener('campusscope:lang', callback)
}

function getServerSnapshot(): Lang {
  return 'en'
}

// ?lang=mr|en wins on first load (shareable links); once the user toggles,
// the stored choice takes over so LanguageToggle keeps working.
let userChose = false

function readParamLang(): Lang | null {
  const param = new URLSearchParams(window.location.search).get('lang')
  return param === 'mr' || param === 'en' ? param : null
}

function getSnapshot(): Lang {
  if (typeof window === 'undefined') return 'en'
  if (!userChose) {
    const paramLang = readParamLang()
    if (paramLang) return paramLang
  }
  return readLang()
}

function setLang(lang: Lang): void {
  userChose = true
  writeLang(lang)
}

export function useLanguage() {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return { lang, t: (key: string) => translate(lang, key), setLang }
}
