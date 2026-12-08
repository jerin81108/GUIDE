import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookmarkPlus, Delete, Space, Square, Trash2, Volume2, X } from 'lucide-react';
import {
  DEFAULT_PHRASE_BOARDS,
  EN_KEYBOARD_ROWS,
  TAMIL_CONSONANTS_ROWS,
  TAMIL_VOWEL_SIGNS,
  TAMIL_VOWELS,
} from '../data/communicationBoards';
import { TranslationKeys } from '../i18n/en';
import { applyWordSuggestion, predictWords } from '../speech/wordPredictor';
import { Language } from '../types/glide';

interface SpeakWorkspaceProps {
  t: TranslationKeys;
  language: Language;
  composedText: string;
  customPhrases: string[];
  tamilVoiceAvailable: boolean;
  speechRate: number;
  spokenBanner: string | null;
  onChangeText: (next: string) => void;
  onBackspace: () => void;
  onSpeak: (textOverride?: string) => void;
  onStopSpeech: () => void;
  onChangeSpeechRate: (rate: number) => void;
  onSaveCustomPhrase: (phrase: string) => void;
  onRemoveCustomPhrase: (phrase: string) => void;
}

export const SpeakWorkspace: React.FC<SpeakWorkspaceProps> = ({
  t,
  language,
  composedText,
  customPhrases,
  tamilVoiceAvailable,
  speechRate,
  spokenBanner,
  onChangeText,
  onBackspace,
  onSpeak,
  onStopSpeech,
  onChangeSpeechRate,
  onSaveCustomPhrase,
  onRemoveCustomPhrase,
}) => {
  const [activeBoard, setActiveBoard] = useState<'keyboard' | 'boards'>('keyboard');
  const [newCustomInput, setNewCustomInput] = useState('');

  const predictions = useMemo(
    () => predictWords(composedText, language, customPhrases, 5),
    [composedText, language, customPhrases]
  );

  const boards = DEFAULT_PHRASE_BOARDS[language];
  const needsItems = boards.filter((b) => b.category === 'needs');
  const quickItems = boards.filter((b) => b.category === 'quick');
  const medicalItems = boards.filter((b) => b.category === 'medical');

  const appendChar = (ch: string) => {
    onChangeText(composedText + ch);
  };

  const handleSelectPrediction = (word: string) => {
    onChangeText(applyWordSuggestion(composedText, word));
  };

  const handleSelectPhrase = (phrase: string) => {
    onChangeText(phrase);
    onSpeak(phrase);
  };

  const handleAddCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCustomInput.trim();
    if (!trimmed) return;
    onSaveCustomPhrase(trimmed);
    setNewCustomInput('');
  };

  return (
    <div className="space-y-5">
      {/* Missing Tamil (ta-IN) Voice Banner */}
      {language === 'ta' && !tamilVoiceAvailable && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl border-2 border-amber-400/70 bg-amber-500/15 p-4 text-amber-100"
        >
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-300" />
          <div>
            <p className="text-sm font-bold">{t.speak.missingTamilVoiceTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-amber-200/90">
              {t.speak.missingTamilVoiceBody}
            </p>
          </div>
        </div>
      )}

      {/* Composed Text Display & Action Row */}
      <section className="rounded-2xl border-2 border-slate-800 bg-slate-900/90 p-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {t.demo.messageBuffer}
          </span>
          {spokenBanner && (
            <span
              role="status"
              aria-live="polite"
              className="rounded-full bg-cyan-500/20 px-3 py-1 text-xs font-bold text-cyan-200"
            >
              {spokenBanner}
            </span>
          )}
        </div>

        <div className="min-h-[4.25rem] rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-2xl font-semibold leading-snug text-white">
          {composedText ? (
            <span>{composedText}</span>
          ) : (
            <span className="text-base font-normal text-slate-500">
              {t.speak.textPlaceholder}
            </span>
          )}
          <span className="ml-0.5 inline-block h-6 w-0.5 animate-pulse bg-cyan-400 align-middle" />
        </div>

        {/* Action Row */}
        <div data-scan-row="true" className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            data-glide-target="true"
            data-scan-cell="true"
            onClick={() => onSpeak()}
            className="flex min-h-[54px] items-center gap-2 rounded-xl border-2 border-cyan-400 bg-cyan-500/20 px-5 py-2.5 text-base font-bold text-cyan-100 hover:bg-cyan-500/30"
          >
            <Volume2 className="h-5 w-5" />
            <span>{t.demo.speakPhrase}</span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            data-scan-cell="true"
            onClick={onStopSpeech}
            className="flex min-h-[54px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-800 px-4 py-2.5 text-base font-semibold text-slate-200 hover:border-slate-500"
          >
            <Square className="h-4 w-4" />
            <span>{t.speak.stopSpeech}</span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            data-scan-cell="true"
            onClick={onBackspace}
            className="flex min-h-[54px] items-center gap-2 rounded-xl border-2 border-violet-400 bg-violet-500/20 px-5 py-2.5 text-base font-bold text-violet-100 hover:bg-violet-500/30"
          >
            <Delete className="h-5 w-5" />
            <span>{t.speak.backspace}</span>
          </button>

          <button
            type="button"
            data-glide-target="true"
            data-scan-cell="true"
            onClick={() => onChangeText('')}
            className="flex min-h-[54px] items-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-800 px-4 py-2.5 text-base font-semibold text-slate-200 hover:border-rose-400"
          >
            <Trash2 className="h-5 w-5" />
            <span>{t.demo.clearBuffer}</span>
          </button>

          {composedText.trim() && (
            <button
              type="button"
              data-glide-target="true"
              data-scan-cell="true"
              onClick={() => onSaveCustomPhrase(composedText.trim())}
              className="flex min-h-[54px] items-center gap-2 rounded-xl border-2 border-emerald-500/60 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-100 hover:bg-emerald-500/25"
            >
              <BookmarkPlus className="h-5 w-5" />
              <span>{t.speak.savePhrase}</span>
            </button>
          )}
        </div>

        {/* Speech rate & Sub-tab switcher */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">
          <div data-scan-row="true" className="flex flex-wrap gap-2">
            <button
              type="button"
              data-glide-target="true"
              data-scan-cell="true"
              onClick={() => setActiveBoard('keyboard')}
              className={`min-h-[48px] rounded-xl border-2 px-4 py-2 text-sm font-bold transition ${
                activeBoard === 'keyboard'
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              {t.speak.tabKeyboard}
            </button>
            <button
              type="button"
              data-glide-target="true"
              data-scan-cell="true"
              onClick={() => setActiveBoard('boards')}
              className={`min-h-[48px] rounded-xl border-2 px-4 py-2 text-sm font-bold transition ${
                activeBoard === 'boards'
                  ? 'border-cyan-400 bg-cyan-500/20 text-white'
                  : 'border-slate-700 bg-slate-950 text-slate-300'
              }`}
            >
              {t.speak.tabBoards}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="speech-rate" className="text-xs font-semibold text-slate-300">
              {t.speak.speechRate}: <span className="font-mono text-cyan-300">{speechRate.toFixed(2)}x</span>
            </label>
            <input
              id="speech-rate"
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={speechRate}
              onChange={(e) => onChangeSpeechRate(Number(e.target.value))}
              className="h-2.5 w-28 cursor-pointer accent-cyan-400"
            />
          </div>
        </div>
      </section>

      {activeBoard === 'keyboard' ? (
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          {/* Offline Word Prediction Strip */}
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              {t.speak.predictionsTitle}
            </p>
            <div data-scan-row="true" className="flex flex-wrap gap-2.5 rounded-xl p-1">
              {predictions.map((word) => (
                <button
                  key={word}
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => handleSelectPrediction(word)}
                  className="min-h-[52px] rounded-xl border-2 border-cyan-500/50 bg-cyan-500/15 px-5 py-2 text-lg font-bold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-500/30"
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

          {language === 'en' ? (
            /* Large-key English Keyboard */
            <div className="space-y-2.5">
              {EN_KEYBOARD_ROWS.map((row, rowIdx) => (
                <div
                  key={rowIdx}
                  data-scan-row="true"
                  className="grid grid-cols-5 gap-2 rounded-xl p-1 sm:grid-cols-10"
                >
                  {row.map((letter) => (
                    <button
                      key={letter}
                      type="button"
                      data-glide-target="true"
                      data-scan-cell="true"
                      onClick={() => appendChar(letter.toLowerCase())}
                      className="min-h-[58px] rounded-xl border-2 border-slate-700 bg-slate-950 text-xl font-bold text-white transition hover:border-cyan-400 hover:bg-slate-800"
                    >
                      {letter}
                    </button>
                  ))}
                </div>
              ))}
              <div data-scan-row="true" className="grid grid-cols-3 gap-2 rounded-xl p-1">
                <button
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => appendChar(' ')}
                  className="col-span-2 flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-950 text-lg font-bold text-slate-100 hover:border-cyan-400"
                >
                  <Space className="h-5 w-5" />
                  <span>{t.speak.space}</span>
                </button>
                <button
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={onBackspace}
                  className="flex min-h-[58px] items-center justify-center gap-2 rounded-xl border-2 border-violet-500/60 bg-violet-500/15 text-lg font-bold text-violet-100 hover:bg-violet-500/30"
                >
                  <Delete className="h-5 w-5" />
                  <span>{t.speak.backspace}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Large-key Tamil Keyboard: Vowels, Vowel Signs, Consonants */
            <div className="space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-cyan-300">
                  {t.speak.tamilVowels}
                </p>
                <div
                  data-scan-row="true"
                  className="grid grid-cols-5 gap-2 rounded-xl p-1 sm:grid-cols-7"
                >
                  {TAMIL_VOWELS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      data-glide-target="true"
                      data-scan-cell="true"
                      onClick={() => appendChar(ch)}
                      className="min-h-[56px] rounded-xl border-2 border-slate-700 bg-slate-950 text-2xl font-bold text-white hover:border-cyan-400 hover:bg-slate-800"
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-violet-300">
                  {t.speak.tamilVowelSigns}
                </p>
                <div
                  data-scan-row="true"
                  className="grid grid-cols-4 gap-2 rounded-xl p-1 sm:grid-cols-6"
                >
                  {TAMIL_VOWEL_SIGNS.map(({ sign, preview, label }) => (
                    <button
                      key={sign}
                      type="button"
                      data-glide-target="true"
                      data-scan-cell="true"
                      aria-label={label}
                      onClick={() => appendChar(sign)}
                      className="flex min-h-[56px] flex-col items-center justify-center rounded-xl border-2 border-violet-500/50 bg-violet-950/30 px-2 py-1 text-white hover:border-violet-300 hover:bg-violet-900/40"
                    >
                      <span className="text-xl font-bold">{preview}</span>
                      <span className="text-[11px] text-violet-200">{sign}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-emerald-300">
                  {t.speak.tamilConsonants}
                </p>
                <div className="space-y-2">
                  {TAMIL_CONSONANTS_ROWS.map((row, idx) => (
                    <div
                      key={idx}
                      data-scan-row="true"
                      className="grid grid-cols-5 gap-2 rounded-xl p-1 sm:grid-cols-6"
                    >
                      {row.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          data-glide-target="true"
                          data-scan-cell="true"
                          onClick={() => appendChar(ch)}
                          className="min-h-[56px] rounded-xl border-2 border-slate-700 bg-slate-950 text-2xl font-bold text-white hover:border-cyan-400 hover:bg-slate-800"
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
              </div>

              <div data-scan-row="true" className="grid grid-cols-3 gap-2 rounded-xl p-1">
                <button
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => appendChar(' ')}
                  className="col-span-2 flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-slate-700 bg-slate-950 text-base font-bold text-slate-100 hover:border-cyan-400"
                >
                  <Space className="h-5 w-5" />
                  <span>{t.speak.space}</span>
                </button>
                <button
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={onBackspace}
                  className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl border-2 border-violet-500/60 bg-violet-500/15 text-base font-bold text-violet-100 hover:bg-violet-500/30"
                >
                  <Delete className="h-5 w-5" />
                  <span>{t.speak.backspace}</span>
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Needs, Quick, Medical & Custom Phrase Boards */
        <section className="space-y-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
          {/* Needs Board */}
          <div>
            <h3 className="mb-2.5 text-base font-bold text-cyan-300">{t.speak.boardNeeds}</h3>
            <div
              data-scan-row="true"
              className="grid grid-cols-1 gap-2.5 rounded-xl p-1 sm:grid-cols-2 md:grid-cols-4"
            >
              {needsItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => handleSelectPhrase(item.text)}
                  className={`min-h-[72px] rounded-xl border-2 p-3 text-center text-base font-bold transition ${
                    item.urgency === 'high'
                      ? 'border-amber-400/70 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'
                      : 'border-slate-700 bg-slate-950 text-slate-100 hover:border-cyan-400'
                  }`}
                >
                  {item.text}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Phrases */}
          <div>
            <h3 className="mb-2.5 text-base font-bold text-violet-300">{t.speak.boardQuick}</h3>
            <div
              data-scan-row="true"
              className="grid grid-cols-2 gap-2.5 rounded-xl p-1 sm:grid-cols-3"
            >
              {quickItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => handleSelectPhrase(item.text)}
                  className="min-h-[64px] rounded-xl border-2 border-slate-700 bg-slate-950 p-3 text-center text-base font-bold text-slate-100 hover:border-cyan-400"
                >
                  {item.text}
                </button>
              ))}
            </div>
          </div>

          {/* Medical & Care */}
          <div>
            <h3 className="mb-2.5 text-base font-bold text-emerald-300">{t.speak.boardMedical}</h3>
            <div
              data-scan-row="true"
              className="grid grid-cols-1 gap-2.5 rounded-xl p-1 sm:grid-cols-2 md:grid-cols-4"
            >
              {medicalItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-glide-target="true"
                  data-scan-cell="true"
                  onClick={() => handleSelectPhrase(item.text)}
                  className="min-h-[64px] rounded-xl border-2 border-slate-700 bg-slate-950 p-3 text-center text-base font-bold text-slate-100 hover:border-cyan-400"
                >
                  {item.text}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Phrases */}
          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-2.5 text-base font-bold text-white">{t.speak.boardCustom}</h3>
            <form onSubmit={handleAddCustomSubmit} className="mb-3 flex gap-2">
              <input
                type="text"
                value={newCustomInput}
                onChange={(e) => setNewCustomInput(e.target.value)}
                placeholder={t.speak.addCustomPlaceholder}
                className="min-h-[48px] flex-1 rounded-xl border-2 border-slate-700 bg-slate-950 px-4 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400"
              />
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-cyan-400 px-5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
              >
                {t.speak.addCustomBtn}
              </button>
            </form>

            {customPhrases.length > 0 && (
              <div
                data-scan-row="true"
                className="grid grid-cols-1 gap-2.5 rounded-xl p-1 sm:grid-cols-2"
              >
                {customPhrases.map((phrase) => (
                  <div
                    key={phrase}
                    className="flex items-stretch overflow-hidden rounded-xl border-2 border-cyan-500/40 bg-slate-950"
                  >
                    <button
                      type="button"
                      data-glide-target="true"
                      data-scan-cell="true"
                      onClick={() => handleSelectPhrase(phrase)}
                      className="min-h-[58px] flex-1 px-4 py-2 text-left text-base font-bold text-slate-100 hover:bg-slate-800"
                    >
                      {phrase}
                    </button>
                    <button
                      type="button"
                      aria-label={`${t.speak.removePhrase}: ${phrase}`}
                      onClick={() => onRemoveCustomPhrase(phrase)}
                      className="flex items-center px-3 text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
};
