import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, Download } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';

type OutputFormat = 'text' | 'hex' | 'binary';

interface DecodedOutputPanelProps {
  result: Hcc2dDecodeResult | null;
  errorMessage: string | null;
  sourceLabel: string;
}

export const DecodedOutputPanel: React.FC<DecodedOutputPanelProps> = ({
  result,
  errorMessage,
  sourceLabel,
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
    try {
      await navigator.clipboard.writeText(formattedPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback textarea copy for restricted iframe contexts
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

  return (
    <section
      aria-label="Decoded output"
      className="bg-white border border-[#E2E8F0] flex flex-col"
    >
      {/* Header row */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-semibold text-[#0F172A] whitespace-nowrap">
            Decoded Text
          </h2>
          {result && (
            <span
              className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
                result.allBlocksValid ? 'text-[#047857]' : 'text-[#B45309]'
              }`}
            >
              {result.allBlocksValid ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              )}
              {result.allBlocksValid
                ? result.totalErrorsCorrected === 0
                  ? `Verified (0 ${result.mode === 'jabcode' ? 'LDPC' : 'RS'} errors)`
                  : `Verified (${result.totalErrorsCorrected} ${result.mode === 'jabcode' ? 'LDPC' : 'RS'} repaired)`
                : `Partial decode (uncorrected ${result.mode === 'jabcode' ? 'LDPC' : 'RS'} blocks)`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Format switcher */}
          <div
            role="tablist"
            aria-label="Output representation"
            className="inline-flex items-center bg-[#E2E8F0]/70 p-0.5 text-xs"
          >
            {(['text', 'hex', 'binary'] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                role="tab"
                aria-selected={outputFormat === fmt}
                onClick={() => setOutputFormat(fmt)}
                className={`px-2.5 py-1 font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  outputFormat === fmt
                    ? 'bg-white text-[#0F172A] shadow-2xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {fmt === 'text' ? 'Text' : fmt === 'hex' ? 'Hex' : 'Binary'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!result}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0284C7] text-white hover:bg-[#0369A1] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!result}
            aria-label="Download decoded text"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Save
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="p-3.5 sm:p-4">
        {errorMessage ? (
          <div
            role="alert"
            className="border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B] flex items-start gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Could not decode symbol</p>
              <p className="text-xs mt-0.5 text-[#7F1D1D]">{errorMessage}</p>
            </div>
          </div>
        ) : result ? (
          <pre
            data-testid="decoded-output"
            className="font-mono text-[14px] leading-relaxed text-[#0F172A] bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3 overflow-x-auto whitespace-pre-wrap break-words min-h-[76px] tabular-nums"
          >
            {formattedPayload}
          </pre>
        ) : (
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] p-5 text-center text-sm text-[#64748B]">
            Open, paste, or scan an HCC2D, JAB Code, or QR image to view its decoded text here.
          </div>
        )}

        {/* Quiet unboxed summary metadata */}
        {result && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] font-mono tabular-nums">
            <span className="text-[#0F172A] font-medium">{result.modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Version {result.version}</span>
            <span aria-hidden="true">·</span>
            <span>
              {result.outerSize}×{result.outerSize}
              {result.outerSize !== result.innerSize
                ? ` (${result.innerSize}×${result.innerSize} data grid)`
                : ''}
            </span>
            <span aria-hidden="true">·</span>
            <span>{result.mode === 'jabcode' ? `LDPC ${result.ecc}` : `ECC ${result.ecc}`}</span>
            <span aria-hidden="true">·</span>
            <span>Mask {result.mask}</span>
            <span aria-hidden="true">·</span>
            <span>{result.encodingMode}</span>
            <span aria-hidden="true">·</span>
            <span>{result.rawBytes.length} bytes</span>
            <span aria-hidden="true">·</span>
            <span>{result.decodeTimeMs.toFixed(1)} ms</span>
          </div>
        )}
      </div>
    </section>
  );
};
