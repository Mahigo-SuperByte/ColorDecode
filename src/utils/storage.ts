export interface ScanHistoryItem {
  id: string;
  timestamp: number;
  label: string;
  format: string;
  version: number;
  ecc: string;
  mask: number;
  byteLength: number;
  errorsCorrected: number;
  text: string;
  thumbnailDataUrl?: string;
}

const STORAGE_KEY = 'hcc2d_decoder_history_v1';
const MAX_ITEMS = 12;

export function loadHistory(): ScanHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_ITEMS);
  } catch {
    return [];
  }
}

export function saveHistory(items: ScanHistoryItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function prependHistoryItem(
  existing: ScanHistoryItem[],
  item: ScanHistoryItem,
): ScanHistoryItem[] {
  // Avoid duplicating identical consecutive decodes of the same source label & payload
  const filtered = existing.filter(
    (entry) => !(entry.label === item.label && entry.text === item.text),
  );
  const next = [item, ...filtered].slice(0, MAX_ITEMS);
  saveHistory(next);
  return next;
}
