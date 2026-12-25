import { Languages } from 'lucide-react';
import {
  LANGUAGE_CODES,
  LANGUAGE_LABELS,
  LANGUAGE_SHORT_LABELS,
  type LanguageCode,
} from '../../models/nsangizaModels';

interface LanguageSwitcherProps {
  language: LanguageCode;
  onChangeLanguage: (code: LanguageCode) => void;
  variant: 'strip' | 'rail';
}

export function LanguageSwitcher({
  language,
  onChangeLanguage,
  variant,
}: LanguageSwitcherProps) {
  if (variant === 'strip') {
    return (
      <div className="border-b border-[#dcefdc] bg-[#f6fbf6] lg:hidden">
        <div className="mx-auto flex max-w-[1320px] items-center gap-2.5 px-5 py-2 sm:px-8">
          <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#3c5339]">
            <Languages className="h-3.5 w-3.5 text-[#4a8c3f]" aria-hidden="true" />
            <span className="hidden sm:inline">Language</span>
          </span>
          <div
            role="group"
            aria-label="Choose language"
            className="inline-flex items-center gap-0.5 rounded-[8px] border border-[#cfe7cd] bg-white p-0.5 shadow-[0_1px_2px_rgba(13,33,11,0.04)]"
          >
            {LANGUAGE_CODES.map((code) => {
              const active = language === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => onChangeLanguage(code)}
                  aria-pressed={active}
                  aria-label={`Switch language to ${LANGUAGE_LABELS[code]}`}
                  title={LANGUAGE_LABELS[code]}
                  className={`inline-flex h-7 min-w-8 cursor-pointer items-center justify-center rounded-[6px] px-2 text-[11px] font-semibold tracking-[0.03em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5db14d] ${
                    active
                      ? 'bg-[#173812] text-white shadow-sm'
                      : 'text-[#3c5339] hover:bg-[#e8f8e8] hover:text-[#173812]'
                  }`}
                >
                  {LANGUAGE_SHORT_LABELS[code]}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed left-0 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
      <div
        role="group"
        aria-label="Choose language"
        className="flex w-10 flex-col items-center gap-1 rounded-r-[12px] border border-l-0 border-[#cfe7cd] bg-white/95 px-1 py-2 shadow-[0_8px_24px_rgba(13,33,11,0.10)] backdrop-blur-sm"
      >
        <span
          className="flex h-6 w-6 items-center justify-center text-[#4a8c3f]"
          aria-hidden="true"
        >
          <Languages className="h-3.5 w-3.5" />
        </span>
        {LANGUAGE_CODES.map((code) => {
          const active = language === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => onChangeLanguage(code)}
              aria-pressed={active}
              aria-label={`Switch language to ${LANGUAGE_LABELS[code]}`}
              title={LANGUAGE_LABELS[code]}
              className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[6px] text-[10px] font-semibold tracking-[0.02em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5db14d] ${
                active
                  ? 'bg-[#173812] text-white shadow-sm'
                  : 'text-[#3c5339] hover:bg-[#e8f8e8] hover:text-[#173812]'
              }`}
            >
              {LANGUAGE_SHORT_LABELS[code]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
