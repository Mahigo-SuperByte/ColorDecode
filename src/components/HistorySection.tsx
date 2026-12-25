import React from 'react';
import { Trash2 } from 'lucide-react';
import type { ScanHistoryItem } from '../utils/storage';

interface HistorySectionProps {
  items: ScanHistoryItem[];
  onSelect: (item: ScanHistoryItem) => void;
  onClear: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function getFormatColor(format: string): string {
  const upper = format.toUpperCase();
  if (upper.includes('JAB')) return 'text-[#C026D3]';
  if (upper.includes('HCC2D')) return 'text-[#0891B2]';
  return 'text-[#4F46E5]';
}

export const HistorySection: React.FC<HistorySectionProps> = ({ items, onSelect, onClear }) => {
  return (
    <section id="history" className="pt-6 border-t border-indigo-100 scroll-mt-20">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">Recent Decodes</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Stored locally in your browser. Select an entry to restore its decoded output.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#475569] bg-white border border-indigo-200 hover:text-[#DC2626] hover:border-[#FECACA] hover:bg-[#FEF2F2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="chromatic-card rounded-2xl px-5 py-6 text-xs text-[#64748B]">
          No previous decodes recorded yet.
        </div>
      ) : (
        <div className="chromatic-card rounded-2xl overflow-hidden divide-y divide-indigo-50">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className="w-full text-left px-5 py-3.5 hover:bg-gradient-to-r hover:from-[#F8FAFF] hover:to-[#FDF4FF]/60 transition-colors flex items-start justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[#0F172A] truncate font-mono">
                  {item.text.replace(/\s+/g, ' ').trim() || '(empty payload)'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-1 font-mono tabular-nums truncate">
                  {item.label} ·{' '}
                  <span className={`font-semibold ${getFormatColor(item.format)}`}>
                    {item.format}
                  </span>{' '}
                  · V{item.version} ({item.ecc}) · Mask {item.mask} · {item.byteLength} B ·{' '}
                  {item.errorsCorrected} repaired
                </p>
              </div>
              <span className="text-[11px] text-[#64748B] font-mono tabular-nums whitespace-nowrap shrink-0">
                {formatTime(item.timestamp)}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
};
