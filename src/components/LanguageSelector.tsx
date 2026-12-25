import React, { useEffect, useRef, useState } from 'react';
import { Check, Globe } from 'lucide-react';
import { LANGUAGE_OPTIONS, type Language } from '../utils/i18n';
import { playBack, playForward, playToggle } from '../utils/sound';

interface LanguageSelectorProps {
  value: Language;
  onChange: (lang: Language) => void;
  ariaLabel: string;
  menuLabel: string;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  value,
  onChange,
  ariaLabel,
  menuLabel,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeOption = LANGUAGE_OPTIONS.find((opt) => opt.code === value) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        playBack();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        playBack();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        data-testid="language-toggle"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        title={`${menuLabel}: ${activeOption.nativeLabel}`}
        onClick={() => {
          if (open) {
            playBack();
            setOpen(false);
          } else {
            playForward();
            setOpen(true);
          }
        }}
        className={`inline-flex items-center justify-center gap-1.5 h-9 px-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
          open
            ? 'border-[#4F46E5] bg-[#EEF2FF] text-[#4F46E5]'
            : 'border-indigo-200 bg-white text-[#334155] hover:text-[#4F46E5] hover:bg-[#EEF2FF]'
        }`}
      >
        <Globe className="w-4 h-4 shrink-0 text-[#4F46E5]" />
        <span className="hidden sm:inline font-mono text-[11px] tracking-tight">
          {activeOption.shortCode}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label={menuLabel}
          data-testid="language-menu"
          className="absolute right-0 mt-2 w-52 max-h-[70vh] overflow-y-auto rounded-2xl bg-white border border-indigo-100 shadow-[0_14px_34px_-12px_rgba(30,27,75,0.28)] py-1.5 z-50"
        >
          <p className="px-3.5 py-1.5 text-[11px] font-semibold text-[#64748B] border-b border-indigo-50">
            {menuLabel}
          </p>
          <div className="py-1">
            {LANGUAGE_OPTIONS.map((opt) => {
              const selected = opt.code === value;
              return (
                <button
                  key={opt.code}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  data-testid={`language-option-${opt.code}`}
                  onClick={() => {
                    playToggle();
                    onChange(opt.code);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2 text-xs transition-colors cursor-pointer text-left ${
                    selected
                      ? 'bg-[#EEF2FF] text-[#4338CA] font-semibold'
                      : 'text-[#1E293B] hover:bg-[#F5F3FF]'
                  }`}
                >
                  <span className="flex flex-col leading-tight">
                    <span className="text-[13px] font-semibold">{opt.nativeLabel}</span>
                    {opt.nativeLabel !== opt.englishLabel && (
                      <span className="text-[10.5px] font-normal text-[#64748B]">
                        {opt.englishLabel}
                      </span>
                    )}
                  </span>
                  {selected && <Check className="w-4 h-4 shrink-0 text-[#4F46E5]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
