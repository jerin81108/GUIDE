import { Language } from '../types/glide';
import { en, TranslationKeys } from './en';
import { ta } from './ta';

const dictionaries: Record<Language, TranslationKeys> = {
  en,
  ta,
};

export function getTranslations(lang: Language): TranslationKeys {
  return dictionaries[lang];
}
