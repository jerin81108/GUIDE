import { Language } from '../types/glide';

const EN_CORE_WORDS: string[] = [
  'I',
  'need',
  'want',
  'water',
  'help',
  'please',
  'thank',
  'you',
  'yes',
  'no',
  'pain',
  'tired',
  'rest',
  'pillow',
  'blanket',
  'medicine',
  'doctor',
  'nurse',
  'family',
  'call',
  'cold',
  'warm',
  'hungry',
  'thirsty',
  'comfortable',
  'uncomfortable',
  'glasses',
  'lights',
  'music',
  'hello',
  'good',
  'morning',
  'night',
  'okay',
  'wait',
  'sorry',
  'breathe',
  'suction',
  'bathroom',
  'adjust',
  'head',
  'back',
  'legs',
  'love',
  'happy',
  'feel',
  'better',
  'now',
  'soon',
  'later',
];

const EN_BIGRAMS: Record<string, string[]> = {
  i: ['need', 'want', 'feel', 'am', 'would'],
  need: ['water', 'help', 'rest', 'medicine', 'bathroom'],
  want: ['water', 'rest', 'music', 'lights', 'blanket'],
  feel: ['tired', 'pain', 'cold', 'warm', 'better'],
  please: ['help', 'adjust', 'wait', 'call', 'turn'],
  thank: ['you', 'everyone'],
  good: ['morning', 'night', 'afternoon'],
  call: ['family', 'doctor', 'nurse', 'caregiver'],
  adjust: ['pillow', 'bed', 'head', 'blanket'],
};

const TA_CORE_WORDS: string[] = [
  'நான்',
  'எனக்கு',
  'தண்ணீர்',
  'வேண்டும்',
  'உதவி',
  'தயவுசெய்து',
  'நன்றி',
  'ஆம்',
  'இல்லை',
  'வலி',
  'சோர்வு',
  'ஓய்வு',
  'தலையணை',
  'போர்வை',
  'மருந்து',
  'மருத்துவர்',
  'செவிலியர்',
  'குடும்பம்',
  'அழைக்கவும்',
  'குளிர்',
  'சூடு',
  'பசி',
  'தாகம்',
  'சௌகரியம்',
  'வணக்கம்',
  'காலை',
  'இரவு',
  'சரி',
  'காத்திருங்கள்',
  'விளக்கு',
  'இசை',
  'நல்லது',
  'இப்போது',
  'பிறகு',
  'சரிசெய்யவும்',
  'மூச்சு',
  'கண்ணாடி',
  'கழிவறை',
  'மகிழ்ச்சி',
  'அன்பு',
];

const TA_BIGRAMS: Record<string, string[]> = {
  நான்: ['நலமாக', 'சோர்வாக', 'தண்ணீர்', 'ஓய்வு'],
  எனக்கு: ['தண்ணீர்', 'உதவி', 'வலி', 'மருந்து', 'ஓய்வு'],
  தண்ணீர்: ['வேண்டும்', 'கொடுங்கள்'],
  உதவி: ['வேண்டும்', 'செய்யுங்கள்'],
  வலி: ['உள்ளது', 'குறைந்துள்ளது'],
  நன்றி: ['வணக்கம்', 'அன்பு'],
  தயவுசெய்து: ['உதவி', 'சரிசெய்யவும்', 'காத்திருங்கள்'],
  தலையணை: ['சரிசெய்யவும்', 'வேண்டும்'],
};

export function getCurrentWordPrefix(text: string): string {
  if (!text || /\s$/.test(text)) return '';
  const parts = text.split(/\s+/);
  return parts[parts.length - 1] ?? '';
}

function getPreviousWord(text: string): string {
  const trimmed = text.trimEnd();
  if (!trimmed) return '';
  const parts = trimmed.split(/\s+/);
  return parts[parts.length - 1] ?? '';
}

export function predictWords(
  text: string,
  language: Language,
  customPhrases: string[] = [],
  limit = 5
): string[] {
  const dictionary = language === 'ta' ? TA_CORE_WORDS : EN_CORE_WORDS;
  const bigrams = language === 'ta' ? TA_BIGRAMS : EN_BIGRAMS;

  // Include unique words from custom phrases so personal vocabulary is predicted offline
  const customWords: string[] = [];
  for (const phrase of customPhrases) {
    for (const token of phrase.split(/\s+/)) {
      const cleaned = token.trim();
      if (cleaned && !customWords.includes(cleaned)) {
        customWords.push(cleaned);
      }
    }
  }
  const combined = [...customWords, ...dictionary.filter((w) => !customWords.includes(w))];

  const prefix = getCurrentWordPrefix(text);
  if (prefix) {
    const normPrefix = language === 'en' ? prefix.toLowerCase() : prefix;
    const startsWithMatches = combined.filter((word) => {
      const normWord = language === 'en' ? word.toLowerCase() : word;
      return normWord.startsWith(normPrefix) && normWord !== normPrefix;
    });
    if (startsWithMatches.length >= limit) {
      return startsWithMatches.slice(0, limit);
    }
    const containsMatches = combined.filter((word) => {
      const normWord = language === 'en' ? word.toLowerCase() : word;
      return (
        !startsWithMatches.includes(word) &&
        normWord.includes(normPrefix) &&
        normWord !== normPrefix
      );
    });
    return [...startsWithMatches, ...containsMatches].slice(0, limit);
  }

  // At word boundary: suggest bigram continuations or starter words
  const prev = getPreviousWord(text);
  const prevKey = language === 'en' ? prev.toLowerCase() : prev;
  const bigramHits = bigrams[prevKey] ?? [];
  const merged = [...bigramHits, ...combined.filter((w) => !bigramHits.includes(w))];
  return merged.slice(0, limit);
}

export function applyWordSuggestion(text: string, suggestion: string): string {
  const prefix = getCurrentWordPrefix(text);
  if (prefix) {
    const base = text.slice(0, text.length - prefix.length);
    return `${base}${suggestion} `;
  }
  if (!text || /\s$/.test(text)) {
    return `${text}${suggestion} `;
  }
  return `${text} ${suggestion} `;
}

/**
 * Deletes the last Unicode codepoint so Tamil vowel signs (e.g. ா, ி, ்) can be
 * corrected independently without erasing the base consonant.
 */
export function deleteLastUnit(text: string): string {
  if (!text) return '';
  const codepoints = Array.from(text);
  codepoints.pop();
  return codepoints.join('');
}
