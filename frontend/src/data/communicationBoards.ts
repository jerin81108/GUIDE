import { Language } from '../types/glide';

export interface PhraseBoardItem {
  id: string;
  text: string;
  category: 'needs' | 'quick' | 'medical';
  urgency?: 'high' | 'normal';
}

export const DEFAULT_PHRASE_BOARDS: Record<Language, PhraseBoardItem[]> = {
  en: [
    // Needs board
    { id: 'need-water', text: 'I need water', category: 'needs', urgency: 'high' },
    { id: 'need-pain', text: 'I am in pain', category: 'needs', urgency: 'high' },
    { id: 'need-position', text: 'Please adjust my position', category: 'needs' },
    { id: 'need-pillow', text: 'Please adjust pillow', category: 'needs' },
    { id: 'need-breath', text: 'I need breathing help', category: 'needs', urgency: 'high' },
    { id: 'need-restroom', text: 'I need the restroom', category: 'needs' },
    { id: 'need-rest', text: 'I am tired and need rest', category: 'needs' },
    { id: 'need-temp', text: 'I feel too cold or hot', category: 'needs' },
    // Quick phrases
    { id: 'quick-hello', text: 'Hello!', category: 'quick' },
    { id: 'quick-thanks', text: 'Thank you', category: 'quick' },
    { id: 'quick-yes', text: 'Yes', category: 'quick' },
    { id: 'quick-no', text: 'No', category: 'quick' },
    { id: 'quick-wait', text: 'Please wait a moment', category: 'quick' },
    { id: 'quick-ok', text: 'I am comfortable', category: 'quick' },
    // Medical & care
    { id: 'med-call', text: 'Please call my family', category: 'medical' },
    { id: 'med-meds', text: 'I need my medicine', category: 'medical', urgency: 'high' },
    { id: 'med-glasses', text: 'Please put on my glasses', category: 'medical' },
    { id: 'med-lights', text: 'Please dim the lights', category: 'medical' },
  ],
  ta: [
    // Needs board (தேவைகள்)
    { id: 'need-water', text: 'எனக்கு தண்ணீர் வேண்டும்', category: 'needs', urgency: 'high' },
    { id: 'need-pain', text: 'எனக்கு வலி உள்ளது', category: 'needs', urgency: 'high' },
    { id: 'need-position', text: 'தயவுசெய்து என் நிலையை மாற்றுங்கள்', category: 'needs' },
    { id: 'need-pillow', text: 'தலையணையை சரிசெய்யவும்', category: 'needs' },
    { id: 'need-breath', text: 'மூச்சு விடுவதற்கு உதவி வேண்டும்', category: 'needs', urgency: 'high' },
    { id: 'need-restroom', text: 'கழிவறைக்கு செல்ல வேண்டும்', category: 'needs' },
    { id: 'need-rest', text: 'எனக்கு ஓய்வு வேண்டும்', category: 'needs' },
    { id: 'need-temp', text: 'குளிர் அல்லது வெப்பமாக உள்ளது', category: 'needs' },
    // Quick phrases (விரைவு வாக்கியங்கள்)
    { id: 'quick-hello', text: 'வணக்கம்!', category: 'quick' },
    { id: 'quick-thanks', text: 'நன்றி', category: 'quick' },
    { id: 'quick-yes', text: 'ஆம்', category: 'quick' },
    { id: 'quick-no', text: 'இல்லை', category: 'quick' },
    { id: 'quick-wait', text: 'சற்று காத்திருங்கள்', category: 'quick' },
    { id: 'quick-ok', text: 'சௌகரியமாக உள்ளது', category: 'quick' },
    // Medical & care (மருத்துவம்)
    { id: 'med-call', text: 'குடும்பத்தை அழைக்கவும்', category: 'medical' },
    { id: 'med-meds', text: 'மருந்து வேண்டும்', category: 'medical', urgency: 'high' },
    { id: 'med-glasses', text: 'கண்ணாடி போடுங்கள்', category: 'medical' },
    { id: 'med-lights', text: 'விளக்கை அணைக்கவும்', category: 'medical' },
  ],
};

export const EN_KEYBOARD_ROWS: string[][] = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '.', '?'],
];

/**
 * Tamil Keyboard Groups:
 * - Vowels (உயிரெழுத்துக்கள்)
 * - Consonants (மெய் / உயிர்மெய் அடிப்படை)
 * - Vowel Signs (குறியீடுகள் / combining matras + pulli)
 */
export const TAMIL_VOWELS: string[] = [
  'அ', 'ஆ', 'இ', 'ஈ', 'உ', 'ஊ', 'எ', 'ஏ', 'ஐ', 'ஒ', 'ஓ', 'ஔ', 'ஃ',
];

export const TAMIL_VOWEL_SIGNS: Array<{ sign: string; preview: string; label: string }> = [
  { sign: '்', preview: 'க்', label: 'புள்ளி (்)' },
  { sign: 'ா', preview: 'கா', label: 'ஆ (ா)' },
  { sign: 'ி', preview: 'கி', label: 'இ (ி)' },
  { sign: 'ீ', preview: 'கீ', label: 'ஈ (ீ)' },
  { sign: 'ு', preview: 'கு', label: 'உ (ு)' },
  { sign: 'ூ', preview: 'கூ', label: 'ஊ (ூ)' },
  { sign: 'ெ', preview: 'கெ', label: 'எ (ெ)' },
  { sign: 'ே', preview: 'கே', label: 'ஏ (ே)' },
  { sign: 'ை', preview: 'கை', label: 'ஐ (ை)' },
  { sign: 'ொ', preview: 'கொ', label: 'ஒ (ொ)' },
  { sign: 'ோ', preview: 'கோ', label: 'ஓ (ோ)' },
  { sign: 'ௌ', preview: 'கௌ', label: 'ஔ (ௌ)' },
];

export const TAMIL_CONSONANTS_ROWS: string[][] = [
  ['க', 'ங', 'ச', 'ஞ', 'ட', 'ண', 'த', 'ந', 'ப', 'ம'],
  ['ய', 'ர', 'ல', 'வ', 'ழ', 'ள', 'ற', 'ன', 'ஜ', 'ஷ', 'ஸ', 'ஹ'],
];
