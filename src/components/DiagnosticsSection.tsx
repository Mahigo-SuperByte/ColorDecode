import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';

interface DiagnosticsSectionProps {
  result: Hcc2dDecodeResult;
}

export const DiagnosticsSection: React.FC<DiagnosticsSectionProps> = ({ result }) => {
  const isJab = result.mode === 'jabcode';

  return (
    <section id="inspect" className="space-y-8 pt-6 border-t border-[#E2E8F0] scroll-mt-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Calibrated Color Palette Table */}
        <div>
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#0F172A]">Calibrated Color Palette</h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isJab
                ? `Sampled from ${result.cppSamplesTotal} embedded corner palette & metadata modules.`
                : result.paletteModelUsed === 'calibrated'
                  ? `Sampled from ${result.cppSamplesTotal} Color Palette Pattern border modules.`
                  : `Using ${result.paletteModelUsed} reference centroids (no CPP calibration applied).`}
            </p>
          </div>
          <div className="overflow-x-auto border border-[#E2E8F0] bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] font-medium">
                  <th className="py-2.5 px-3">Color</th>
                  <th className="py-2.5 px-3">Bits</th>
                  <th className="py-2.5 px-3">RGB</th>
                  <th className="py-2.5 px-3">Hex</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Palette' : 'CPP'}</th>
                  <th className="py-2.5 px-3 text-right">Data Cells</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums">
                {result.palette.map((entry) => (
                  <tr key={entry.index} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-3 font-sans text-[#0F172A]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="w-3.5 h-3.5 border border-[#CBD5E1] shrink-0"
                          style={{ backgroundColor: entry.hex }}
                        />
                        {entry.name}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#0369A1] font-medium">{entry.bits}</td>
                    <td className="py-2.5 px-3 text-[#334155]">
                      {entry.rgb.r}, {entry.rgb.g}, {entry.rgb.b}
                    </td>
                    <td className="py-2.5 px-3 text-[#334155]">{entry.hex}</td>
                    <td className="py-2.5 px-3 text-right text-[#475569]">{entry.cppSamples}</td>
                    <td className="py-2.5 px-3 text-right text-[#0F172A]">{entry.dataModules}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reed-Solomon or LDPC Verification Table */}
        <div>
          <div className="mb-3">
            <h2 className="text-base font-semibold text-[#0F172A]">
              {isJab ? 'LDPC Verification' : 'Reed-Solomon Verification'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isJab
                ? `ISO/IEC 23634 wc/wr = ${result.ecc} · ${result.totalCodewords} total bytes · ${result.ecCodewords} parity bytes · Mask ${result.mask}`
                : `GF(256) interleaved blocks · ${result.totalCodewords} total codewords · ${result.ecCodewords} parity bytes · Masking: ${result.maskApplication}`}
            </p>
          </div>
          <div className="overflow-x-auto border border-[#E2E8F0] bg-white">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569] font-medium">
                  <th className="py-2.5 px-3">{isJab ? 'Sub-block' : 'Block'}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Net Bits' : 'Data'}</th>
                  <th className="py-2.5 px-3 text-right">{isJab ? 'Check Bits' : 'EC'}</th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? 'Parity Checks' : 'Zero Syndromes'}
                  </th>
                  <th className="py-2.5 px-3 text-right">
                    {isJab ? 'Bits Flipped' : 'Repaired'}
                  </th>
                  <th className="py-2.5 px-3">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-mono tabular-nums">
                {result.rsBlocks.map((blk) => (
                  <tr key={blk.blockIndex} className="hover:bg-[#F8FAFC]">
                    <td className="py-2.5 px-3 text-[#0F172A] font-medium">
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
                    <td className="py-2.5 px-3 text-right text-[#0F172A]">
                      {blk.errorsCorrected}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      {blk.ok ? (
                        <span className="inline-flex items-center gap-1 text-[#047857] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Valid
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#B45309] font-medium">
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

      {/* Structural summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t border-[#E2E8F0] pt-6">
        <div>
          <p className="text-xs text-[#64748B]">Detection Method</p>
          <p className="text-sm font-medium text-[#0F172A] mt-0.5 capitalize">
            {result.detectionMethod === 'axis-aligned'
              ? 'Exact module grid'
              : 'Projective homography'}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">
            {isJab ? 'Metadata LDPC' : 'Format BCH Distance'}
          </p>
          <p className="text-sm font-mono tabular-nums font-medium text-[#0F172A] mt-0.5">
            {isJab
              ? `Verified (wc/wr ${result.ecc})`
              : `${result.formatHammingDistance} bit errors (Copy ${result.formatCopyUsed})`}
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">Module Pitch</p>
          <p className="text-sm font-mono tabular-nums font-medium text-[#0F172A] mt-0.5">
            {result.moduleSizePx.toFixed(2)} px
          </p>
        </div>
        <div>
          <p className="text-xs text-[#64748B]">
            {isJab ? 'Color Depth' : 'Byte Count Header'}
          </p>
          <p className="text-sm font-mono tabular-nums font-medium text-[#0F172A] mt-0.5">
            {isJab
              ? `${result.palette.length} colors (${result.bitsPerModule} bpp)`
              : `${result.byteCountLength}-bit indicator`}
          </p>
        </div>
      </div>
    </section>
  );
};
