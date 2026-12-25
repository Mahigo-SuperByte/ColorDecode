import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';
import type { Translations } from '../utils/i18n';

interface DiagnosticsSectionProps {
  result: Hcc2dDecodeResult;
  t: Translations;
}

export const DiagnosticsSection: React.FC<DiagnosticsSectionProps> = ({ result, t }) => {
  const isJab = result.mode === 'jabcode';

  return (
    <section id="inspect" className="space-y-6 pt-6 border-t border-indigo-100 scroll-mt-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Calibrated Color Palette Table */}
        <div className="chromatic-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-indigo-100/80 bg-gradient-to-r from-[#ECFEFF]/90 via-white to-[#FEF9C3]/40">
            <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
              {t.diagPaletteTitle}
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {isJab
                ? t.diagPaletteJabSub(result.cppSamplesTotal)
                : result.paletteModelUsed === 'calibrated'
                  ? t.diagPaletteCppSub(result.cppSamplesTotal)
                  : t.diagPaletteRefSub(result.paletteModelUsed)}
            </p>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-100/80 bg-[#F8FAFF] text-[#475569] font-semibold">
                  <th className="py-2.5 px-4">{t.diagColColor}</th>
                  <th className="py-2.5 px-3">{t.diagColBits}</th>
                  <th className="py-2.5 px-3">RGB</th>
                  <th className="py-2.5 px-3">Hex</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? t.diagColPalette : t.diagColCpp}</th>
                  <th className="py-2.5 px-4 text-right">{t.diagColDataCells}</th>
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
              {isJab ? t.diagLdpcTitle : t.diagRsTitle}
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              {isJab
                ? t.diagLdpcSub(result.ecc, result.totalCodewords, result.ecCodewords, result.mask)
                : t.diagRsSub(result.totalCodewords, result.ecCodewords, result.maskApplication)}
            </p>
          </div>
          <div className="overflow-x-auto bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-indigo-100/80 bg-[#F8FAFF] text-[#475569] font-semibold">
                  <th className="py-2.5 px-4">{isJab ? t.diagColSubBlock : t.diagColBlock}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? t.diagColNetBits : t.diagColData}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? t.diagColCheckBits : t.diagColEc}</th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? t.diagColParityChecks : t.diagColZeroSyndromes}
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? t.diagColBitsFlipped : t.diagColRepaired}
                  </th>
                  <th className="py-2.5 px-4">{t.diagColResult}</th>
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
                          {t.diagValid}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#D97706] font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {t.diagFailed}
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
          <p className="text-xs font-medium text-[#0369A1]">{t.diagDetectionMethod}</p>
          <p className="font-[family-name:var(--font-display)] text-base font-bold text-[#0F172A] mt-1">
            {result.detectionMethod === 'axis-aligned' ? t.diagExactGrid : t.diagHomography}
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FDF4FF] to-[#FAE8FF]/80 border border-[#F5D0FE]">
          <p className="text-xs font-medium text-[#A21CAF]">
            {isJab ? t.diagMetadataLdpc : t.diagFormatBch}
          </p>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] mt-1.5">
            {isJab
              ? t.diagVerifiedWcWr(result.ecc)
              : t.diagBitErrorsCopy(result.formatHammingDistance, result.formatCopyUsed)}
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FEFCE8] to-[#FEF3C7]/80 border border-[#FDE68A]">
          <p className="text-xs font-medium text-[#B45309]">{t.diagModulePitch}</p>
          <p className="font-mono tabular-nums text-base font-semibold text-[#0F172A] mt-1">
            {result.moduleSizePx.toFixed(2)} px
          </p>
        </div>
        <div className="rounded-2xl p-4 bg-gradient-to-br from-[#ECFDF5] to-[#D1FAE5]/80 border border-[#A7F3D0]">
          <p className="text-xs font-medium text-[#047857]">
            {isJab ? t.diagColorDepth : t.diagByteCountHeader}
          </p>
          <p className="font-mono tabular-nums text-sm font-semibold text-[#0F172A] mt-1.5">
            {isJab
              ? t.diagColorsBpp(result.palette.length, result.bitsPerModule)
              : t.diagBitIndicator(result.byteCountLength)}
          </p>
        </div>
      </div>
    </section>
  );
};
