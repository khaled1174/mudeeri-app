import React from 'react';
import {
  X,
  Check,
} from 'lucide-react';
import { LANGUAGES, SupportedLanguage, LanguageInfo, t } from '../utils/i18n';
import { playClickSound, playStreakSound } from '../utils/soundEffects';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: SupportedLanguage;
  onSelectLanguage: (lang: SupportedLanguage) => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  onClose,
  currentLanguage,
  onSelectLanguage,
}) => {
  if (!isOpen) return null;

  const handleSelect = (code: SupportedLanguage) => {
    playStreakSound();
    onSelectLanguage(code);
    onClose();
  };

  const languageList = Object.values(LANGUAGES) as LanguageInfo[];

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn">
      <div className="marble-card border border-[#38BDF8]/35 rounded-3xl p-5 sm:p-6 w-full max-w-md text-right relative shadow-2xl my-auto max-h-[92vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={() => {
            playClickSound();
            onClose();
          }}
          className="absolute top-4 left-4 text-slate-400 hover:text-[#7DD3FC] p-1.5 rounded-xl hover:bg-[#1E293B] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-5">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#0284C7] via-[#38BDF8] to-[#E0F2FE] text-[#050814] flex items-center justify-center text-xl mx-auto mb-2 shadow-sm font-bold">
            🌐
          </div>
          <h2 className="text-xl font-bold text-[#F8FAFC]">
            {t('selectLanguage', currentLanguage)}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {t('selectLanguageSub', currentLanguage)}
          </p>
        </div>

        {/* 10 Languages Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
          {languageList.map((lang) => {
            const isSelected = currentLanguage === lang.code;

            return (
              <div
                key={lang.code}
                onClick={() => handleSelect(lang.code)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 select-none ${
                  isSelected
                    ? 'border-[#38BDF8] bg-[#16161A] ring-1 ring-[#38BDF8]/40 shadow-sm'
                    : 'marble-card hover:border-[#38BDF8]/40'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl leading-none">{lang.flag}</span>
                  <div className="text-right">
                    <h4 className="text-xs font-bold text-[#F8FAFC]">
                      {lang.nativeName}
                    </h4>
                    <span className="text-[10px] text-slate-400">
                      {lang.name} {lang.dir === 'rtl' ? '(RTL)' : ''}
                    </span>
                  </div>
                </div>

                {isSelected ? (
                  <div className="w-5 h-5 rounded-full btn-gold flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5 stroke-[3] text-[#050814]" />
                  </div>
                ) : (
                  <div className="w-4 h-4 rounded-full border border-slate-700 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* Footer info */}
        <div className="pt-2 border-t border-slate-800/80 text-center">
          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" />
            <span>يتم ضبط اتجاه الشاشة والمصطلحات فورياً بمجرد الاختيار</span>
          </p>
        </div>

      </div>
    </div>
  );
};
