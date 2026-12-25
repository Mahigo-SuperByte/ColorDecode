import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';

interface DiagnosticsSectionProps {
  result: Hcc2dDecodeResult;
}

export const DiagnosticsSection: React.FC<DiagnosticsSectionProps> = ({ result }) => {
  const isJab = result.mode === 'jabcode';

  return (
    <section id="inspect" className="space-y-6 pt-6 border-t border-indigo-100 scroll-mt-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Calibrated Color Palette Table */}
        <div className="chromatic-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-indigo-100/80 bg-gradient-to-r from-[#ECFEFF]/90 via-white to-[#FEF9C3]/40">
            <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
              Calibrated Color Palette
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {isJab
                ? `Sampled from ${result.cppSamplesTotal} embedded corner palette & metadata modules.`
                : result.paletteModelUsed === 'calibrated'
                  ? `Sampled from ${result.cppSamplesTotal} Color Palette Pattern border modules.`
                  : `Using ${result.paletteModelUsed} reference centroids (no CPP calibration applied).`}
            </p>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-100/80 bg-[#F8FAFF] text-[#475569] font-semibold">
                  <th className="py-2.5 px-4">Color</th>
                  <th className="py-2.5 px-3">Bits</th>
                  <th className="py-2.5 px-3">RGB</th>
                  <th className="py-2.5 px-3">Hex</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Palette' : 'CPP'}</th>
                  <th className="py-2.5 px-4 text-right">Data Cells</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 font-mono tabular-nums">
                {result.palette.map((entry) => (
                  <tr key={entry.index} className="hover:bg-[#F5F3FF]/60 transition-colors">
                    <td className="py-2.5 px-4 font-sans font-medium text-[#0F172A]">
                      <span className="inline-flex items-center gap-2.5">
                        <span
                          className="w-4 h-4 rounded-md ring-1 ring-black/15 shrink-0 shadow-2xs"
                          style={{ backgroundColor: entry.hex }}
                        />
                        {entry.name}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#4F46E5] font-semibold">{entry.bits}</td>
                    <td className="py-2.5 px-3 text-[#334155]">
                      {entry.rgb.r}, {entry.rgb.g}, {entry.rgb.b}
                    </td>
                    <td className="py-2.5 px-3 text-[#334155]">{entry.hex}</td>
                    <td className="py-2.5 px-3 text-right text-[#64748B]">{entry.cppSamples}</td>
                    <td className="py-2.5 px-4 text-right font-semibold text-[#0F172A]">
                      {entry.dataModules}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reed-Solomon or LDPC Verification Table */}
        <div className="chromatic-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-indigo-100/80 bg-gradient-to-r from-[#FDF4FF]/90 via-white to-[#EEF2FF]/80">
            <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
              {isJab ? 'LDPC Verification' : 'Reed-Solomon Verification'}
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {isJab
                ? `ISO/IEC 23634 wc/wr = ${result.ecc} · ${result.totalCodewords} total bytes · ${result.ecCodewords} parity bytes · Mask ${result.mask}`
                : `GF(256) interleaved blocks · ${result.totalCodewords} total codewords · ${result.ecCodewords} parity bytes · Masking: ${result.maskApplication}`}
            </p>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-100/80 bg-[#F8FAFF] text-[#475569] font-semibold">
                  <th className="py-2.5 px-4">{isJab ? 'Sub-block' : 'Block'}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Net Bits' : 'Data'}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Check Bits' : 'EC'}</th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? 'Parity Checks' : 'Zero Syndromes'}
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? 'Bits Flipped' : 'Repaired'}
                  </th>
                  <th className="py-2.5 px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 font-mono tabular-nums">
                {result.rsBlocks.map((blk) => (
                  <tr key={blk.blockIndex} className="hover:bg-[#FDF4FF]/50 transition-colors">
                    <td className="py-2.5 px-4 text-[#0F172A] font-semibold">
                      #{blk.blockIndex + 1}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#334155]">
                      {blk.dataLen} {isJab ? 'b' : 'B'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#334155]">
                      {blk.ecLen} {isJab ? 'b' : 'B'}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#334155]">
                      {blk.syndromeZerosBefore}/{blk.ecLen}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#0F172A]">
                      {blk.errorsCorrected}
                    </td>
                    <td className="py-2.5 px-4 font-sans">
                      {blk.ok ? (
                        <span className="inline-flex items-center gap-1 text-[#059669] font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#D97706] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Failed
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Colorful tinted structural summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#ECFEFF] to-[#E0F2FE]/80 border border-[#BAE6FD]">
          <p className="text-xs font-medium text-[#0369A1]">Detection Method</p>
          <p className="font-[family-name:var(--font-display)] text-base font-bold text-[#0F172A] mt-1">
            {result.detectionMethod === 'axis-aligned'
              ? 'Exact module grid'
              : 'Projective homography'}
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FDF4FF] to-[#FAE8FF]/80 border border-[#F5D0FE]">
          <p className="text-xs font-medium text-[#A21CAF]">
            {isJab ? 'Metadata LDPC' : 'Format BCH Distance'}
          </p>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] mt-1.5">
            {isJab
              ? `Verified (wc/wr ${result.ecc})`
              : `${result.formatHammingDistance} bit errors (Copy ${result.formatCopyUsed})`}
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FEFCE8] to-[#FEF3C7]/80 border border-[#FDE68A]">
          <p className="text-xs font-medium text-[#B45309]">Module Pitch</p>
          <p className="font-mono tabular-nums text-base font-semibold text-[#0F172A] mt-1">
            {result.moduleSizePx.toFixed(2)} px
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]/80 border border-[#A7F3D0]">
          <p className="text-xs font-medium text-[#047857]">
            {isJab ? 'Color Depth' : 'Byte Count Header'}
          </p>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] mt-1.5">
            {isJab
              ? `${result.palette.length} colors (${result.bitsPerModule} bpp)`
              : `${result.byteCountLength}-bit indicator`}
          </p>
        </div>
      </div>
    </section>
  );
};
