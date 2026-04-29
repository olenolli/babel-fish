export type Language = 'en' | 'fi' | 'et' | 'de' | 'pt'

export type BCP47 = 'en-US' | 'fi-FI' | 'et-EE' | 'de-DE' | 'pt-BR'

export const BCP47_FOR: Record<Language, BCP47> = {
  en: 'en-US',
  fi: 'fi-FI',
  et: 'et-EE',
  de: 'de-DE',
  pt: 'pt-BR',
}

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: 'English',
  fi: 'Finnish',
  et: 'Estonian',
  de: 'German',
  pt: 'Brazilian Portuguese',
}

export interface Turn {
  id: string
  at: number
  sourceLang: Language
  targetLang: Language
  input: string
  output: string
  mode: 'voice' | 'text'
}
