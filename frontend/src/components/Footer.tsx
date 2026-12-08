import React from 'react';
import { TranslationKeys } from '../i18n/en';

interface FooterProps {
  t: TranslationKeys;
}

export const Footer: React.FC<FooterProps> = ({ t }) => {
  return (
    <footer className="mt-12 border-t border-slate-800/80 bg-[#050914] py-6 text-center text-sm text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row">
        <span>{t.appName}</span>
        <span className="font-semibold text-slate-200">{t.footer}</span>
      </div>
    </footer>
  );
};
