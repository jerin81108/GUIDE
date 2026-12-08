import { useCallback, useEffect, useState } from 'react';
import { Language } from '../types/glide';

export interface SpeakOptions {
  rate?: number;
  pitch?: number;
  voiceURI?: string;
}

export interface SpeakOutcome {
  ok: boolean;
  missingTamilVoice: boolean;
  usedLang: string;
}

export function getVoicesSafe(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  try {
    return window.speechSynthesis.getVoices() ?? [];
  } catch {
    return [];
  }
}

export function isTamilVoice(voice: SpeechSynthesisVoice): boolean {
  const lang = (voice.lang || '').toLowerCase();
  const name = (voice.name || '').toLowerCase();
  return lang.startsWith('ta') || name.includes('tamil');
}

export function getVoicesForLanguage(
  voices: SpeechSynthesisVoice[],
  language: Language
): SpeechSynthesisVoice[] {
  if (language === 'ta') {
    return voices.filter(isTamilVoice);
  }
  return voices.filter((v) => (v.lang || '').toLowerCase().startsWith('en'));
}

export function hasTamilVoiceInstalled(voices: SpeechSynthesisVoice[]): boolean {
  return voices.some(isTamilVoice);
}

export function speakUtterance(
  text: string,
  language: Language,
  options: SpeakOptions = {}
): SpeakOutcome {
  const trimmed = text.trim();
  const targetLang = language === 'ta' ? 'ta-IN' : 'en-US';
  const voices = getVoicesSafe();
  const tamilAvailable = hasTamilVoiceInstalled(voices);

  if (!trimmed || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      ok: false,
      missingTamilVoice: language === 'ta' && !tamilAvailable,
      usedLang: targetLang,
    };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(trimmed);
    utterance.lang = targetLang;
    utterance.rate = options.rate ?? 0.95;
    utterance.pitch = options.pitch ?? 1.0;

    const matching = getVoicesForLanguage(voices, language);
    const chosen =
      (options.voiceURI && matching.find((v) => v.voiceURI === options.voiceURI)) ||
      matching.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ||
      matching[0];

    if (chosen) {
      utterance.voice = chosen;
    }

    window.speechSynthesis.speak(utterance);
    return {
      ok: true,
      missingTamilVoice: language === 'ta' && !tamilAvailable,
      usedLang: targetLang,
    };
  } catch {
    return {
      ok: false,
      missingTamilVoice: language === 'ta' && !tamilAvailable,
      usedLang: targetLang,
    };
  }
}

export function useSpeechEngine(language: Language) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>(getVoicesSafe);
  const [rate, setRate] = useState<number>(0.95);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [lastSpoken, setLastSpoken] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const refresh = () => setVoices(getVoicesSafe());
    refresh();

    window.speechSynthesis.addEventListener?.('voiceschanged', refresh);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', refresh);
    };
  }, []);

  const languageVoices = getVoicesForLanguage(voices, language);
  const tamilVoiceAvailable = hasTamilVoiceInstalled(voices);

  const speak = useCallback(
    (text: string): SpeakOutcome => {
      const outcome = speakUtterance(text, language, {
        rate,
        voiceURI: selectedVoiceURI || undefined,
      });
      if (text.trim()) {
        setLastSpoken(text.trim());
      }
      return outcome;
    },
    [language, rate, selectedVoiceURI]
  );

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }, []);

  return {
    voices: languageVoices,
    allVoicesCount: voices.length,
    tamilVoiceAvailable,
    rate,
    setRate,
    selectedVoiceURI,
    setSelectedVoiceURI,
    lastSpoken,
    speak,
    stop,
  };
}
