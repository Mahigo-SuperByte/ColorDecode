import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Download } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';
import type { Translations } from '../utils/i18n';
import { playClick, playSuccess, playToggle } from '../utils/sound';

type OutputFormat = 'text' | 'hex' | 'binary';

interface DecodedOutputPanelProps {
  result: Hcc2dDecodeResult | null;
  errorMessage: string | null;
  sourceLabel: string;
  t: Translations;
}

export const DecodedOutputPanel: React.FC<DecodedOutputPanelProps> = ({
  result,
  errorMessage,
  sourceLabel,
  t,
}) => {
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('text');
  const [copied, setCopied] = useState(false);

  const formattedPayload = useMemo(() => {
    if (!result) return '';
    if (outputFormat === 'text') return result.text;
    const arr = Array.from(result.rawBytes);
    if (outputFormat === 'hex') {
      const lines: string[] = [];
      for (let i = 0; i < arr.length; i += 16) {
        const chunk = arr.slice(i, i + 16);
        const offset = i.toString(16).padStart(4, '0').toUpperCase();
        const hex = chunk.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
        const ascii = chunk
          .map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.'))
          .join('');
        lines.push(`${offset}  ${hex.padEnd(47, ' ')}  ${ascii}`);
      }
      return lines.join('\n');
    }
    const lines: string[] = [];
    for (let i = 0; i < arr.length; i += 4) {
      const chunk = arr.slice(i, i + 4);
      const offset = i.toString(10).padStart(3, '0');
      const bin = chunk.map((b) => b.toString(2).padStart(8, '0')).join(' ');
      lines.push(`${offset}  ${bin}`);
    }
    return lines.join('\n');
  }, [result, outputFormat]);

  const handleCopy = async () => {
    if (!formattedPayload) return;
    playSuccess();
    try {
      await navigator.clipboard.writeText(formattedPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = formattedPayload;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  const handleDownload = () => {
    if (!result) return;
    playClick();
    const blob = new Blob([result.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const base = sourceLabel.replace(/\.[^.]+$/, '') || 'colordecode-output';
    a.href = url;
    a.download = `${base}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const accentBarClass =
    result?.mode === 'jabcode'
      ? 'spectrum-bar'
      : result?.mode === 'qr'
        ? 'qr-bar'
        : 'hcc2d-bar';

  const modeTextClass =
    result?.mode === 'jabcode'
      ? 'text-[#C026D3]'
      : result?.mode === 'qr'
        ? 'text-[#4F46E5]'
        : 'text-[#0891B2]';

  return (
    <section
      aria-label={t.decodedOutputAria}
      className="chromatic-card rounded-2xl overflow-hidden flex flex-col"
    >
      {/* Format-matched chromatic ribbon */}
      <div className={`h-[3px] w-full ${accentBarClass}`} aria-hidden="true" />

      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-indigo-100/80 bg-gradient-to-r from-[#F8FAFF] via-white to-[#FDF4FF]/60">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <h2 className="text-[15px] font-bold tracking-tight text-[#0F172A] whitespace-nowrap">
            {t.decodedText}
          </h2>
          {result && (
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${
                result.allBlocksValid ? 'text-[#059669]' : 'text-[#D97706]'
              }`}
            >
              {result.allBlocksValid ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              {result.allBlocksValid
                ? result.totalErrorsCorrected === 0
                  ? t.verifiedZero(result.mode === 'jabcode' ? 'LDPC' : 'RS')
                  : t.verifiedRepaired(
                      result.totalErrorsCorrected,
                      result.mode === 'jabcode' ? 'LDPC' : 'RS',
                    )
                : t.partialDecode(result.mode === 'jabcode' ? 'LDPC' : 'RS')}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap max-w-full">
          {/* Format switcher */}
          <div
            role="tablist"
            aria-label={t.outputRepAria}
            className="inline-flex items-center bg-[#EEF2FF] p-1 rounded-xl text-xs"
          >
            {(['text', 'hex', 'binary'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                role="tab"
                aria-selected={outputFormat === fmt}
                onClick={() => {
                  playToggle();
                  setOutputFormat(fmt);
                }}
                className={`px-2.5 sm:px-3 py-1 rounded-lg font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  outputFormat === fmt
                    ? 'bg-white text-[#4F46E5] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {fmt === 'text' ? t.tabText : fmt === 'hex' ? t.tabHex : t.tabBinary}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!result}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? t.copied : t.copy}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!result}
            aria-label={t.downloadAria}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold border border-indigo-200 bg-white text-[#1E1B4B] hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {t.save}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5">
        {errorMessage ? (
          <div
            role="alert"
            className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{t.couldNotDecodeSymbol}</p>
              <p className="text-xs mt-0.5 text-[#7F1D1D]">{errorMessage}</p>
            </div>
          </div>
        ) : result ? (
          <pre
            data-testid="decoded-output"
            className="font-mono text-[14.5px] leading-relaxed text-[#0F172A] bg-gradient-to-br from-[#F8FAFF] to-[#F5F3FF]/80 border border-indigo-100 rounded-xl px-4 py-3.5 overflow-x-auto whitespace-pre-wrap break-words min-h-[78px] tabular-nums"
          >
            {formattedPayload}
          </pre>
        ) : (
          <div className="rounded-xl bg-[#F5F3FF]/60 border border-indigo-100 p-5 text-center text-sm text-[#64748B]">
            {t.emptyOutputPrompt}
          </div>
        )}

        {/* Quiet unboxed summary metadata */}
        {result && (
          <div className="mt-3.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] font-mono tabular-nums">
            <span className={`font-semibold ${modeTextClass}`}>{result.modeLabel}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{t.metaVersion(result.version)}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>
              {result.outerSize}×{result.outerSize}
              {result.outerSize !== result.innerSize ? ` ${t.metaDataGrid(result.innerSize)}` : ''}
            </span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{result.mode === 'jabcode' ? `LDPC ${result.ecc}` : `ECC ${result.ecc}`}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{t.metaMask(result.mask)}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{result.encodingMode}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{t.metaBytes(result.rawBytes.length)}</span>
            <span aria-hidden="true" className="text-indigo-200">·</span>
            <span>{result.decodeTimeMs.toFixed(1)} ms</span>
          </div>
        )}
      </div>
    </section>
  );
};
