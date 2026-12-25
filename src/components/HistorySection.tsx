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

export const HistorySection: React.FC<HistorySectionProps> = ({ items, onSelect, onClear }) => {
  return (
    <section id="history" className="pt-6 border-t border-[#E2E8F0] scroll-mt-16">
      <div className="flex items-center justify-between gap-4 mb-3">
        <div>
          <h2 className="text-base font-semibold text-[#0F172A]">Recent Decodes</h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Stored locally in your browser. Select an entry to restore its decoded output.
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] border border-[#CBD5E1] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="border border-[#E2E8F0] bg-white px-4 py-6 text-xs text-[#64748B]">
          No previous decodes recorded yet.
        </div>
      ) : (
        <div className="border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0]">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className="w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition-colors flex items-start justify-between gap-4 cursor-pointer"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-[#0F172A] truncate font-mono">
                  {item.text.replace(/\s+/g, ' ').trim() || '(empty payload)'}
                </p>
                <p className="text-[11px] text-[#64748B] mt-0.5 font-mono tabular-nums truncate">
                  {item.label} · {item.format} · V{item.version}-{item.ecc} · Mask {item.mask} ·{' '}
                  {item.byteLength} B · {item.errorsCorrected} repaired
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
