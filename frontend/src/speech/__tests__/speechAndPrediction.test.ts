import { describe, expect, it } from 'vitest';
import {
  applyWordSuggestion,
  deleteLastUnit,
  getCurrentWordPrefix,
  predictWords,
} from '../wordPredictor';
import { getVoicesForLanguage, hasTamilVoiceInstalled } from '../speechEngine';

describe('Offline Word Predictor (English & Tamil)', () => {
  it('extracts current word prefix and predicts matching English words', () => {
    expect(getCurrentWordPrefix('I ne')).toBe('ne');
    const results = predictWords('I ne', 'en');
    expect(results).toContain('need');
  });

  it('suggests next-word bigrams at word boundaries in English and Tamil', () => {
    const enNext = predictWords('need ', 'en');
    expect(enNext).toContain('water');

    const taNext = predictWords('எனக்கு ', 'ta');
    expect(taNext).toContain('தண்ணீர்');
  });

  it('predicts Tamil prefix matches and includes custom phrases', () => {
    const taPrefix = predictWords('தண்', 'ta');
    expect(taPrefix).toContain('தண்ணீர்');

    const customHit = predictWords('அம்', 'ta', ['அம்மாவை அழைக்கவும்']);
    expect(customHit).toContain('அம்மாவை');
  });

  it('applies word suggestion by replacing only the trailing prefix', () => {
    expect(applyWordSuggestion('I ne', 'need')).toBe('I need ');
    expect(applyWordSuggestion('நான் தண்', 'தண்ணீர்')).toBe('நான் தண்ணீர் ');
  });

  it('deletes a single Tamil vowel sign without deleting the base consonant', () => {
    const syllable = 'கா'; // 'க' + 'ா'
    expect(deleteLastUnit(syllable)).toBe('க');
    expect(deleteLastUnit('க')).toBe('');
  });
});

describe('Speech Engine Tamil Voice Detection', () => {
  it('detects when ta-IN voice is installed vs missing', () => {
    const enOnly = [
      { lang: 'en-US', name: 'Samantha', voiceURI: 'en-1', default: true, localService: true },
    ] as SpeechSynthesisVoice[];
    expect(hasTamilVoiceInstalled(enOnly)).toBe(false);
    expect(getVoicesForLanguage(enOnly, 'ta')).toHaveLength(0);

    const withTamil = [
      ...enOnly,
      { lang: 'ta-IN', name: 'Google தமிழ்', voiceURI: 'ta-1', default: false, localService: false },
    ] as SpeechSynthesisVoice[];
    expect(hasTamilVoiceInstalled(withTamil)).toBe(true);
    expect(getVoicesForLanguage(withTamil, 'ta')).toHaveLength(1);
  });
});
