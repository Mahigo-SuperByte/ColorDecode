import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { Hcc2dDecodeResult, ModuleSample } from '../lib/hcc2dDecoder';
import type { Translations } from '../utils/i18n';
import { playBack, playForward } from '../utils/sound';

export type InspectionLayer =
  | 'original'
  | 'grid'
  | 'cpp'
  | 'reconstructed'
  | 'plane0'
  | 'plane1'
  | 'plane2';

interface InspectorCanvasProps {
  sourceImage: HTMLImageElement | null;
  result: Hcc2dDecodeResult | null;
  layer: InspectionLayer;
  errorMessage: string | null;
  isDecoding: boolean;
  onRequestOpen: () => void;
  t: Translations;
}

export const InspectorCanvas: React.FC<InspectorCanvasProps> = ({
  sourceImage,
  result,
  layer,
  errorMessage,
  isDecoding,
  onRequestOpen,
  t,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hoveredModule, setHoveredModule] = useState<ModuleSample | null>(null);

  // Reset zoom when a new image is decoded
  useEffect(() => {
    setZoom(1);
    setHoveredModule(null);
  }, [sourceImage]);

  // Draw the active layer onto the crisp canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !sourceImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = sourceImage.naturalWidth || sourceImage.width;
    const h = sourceImage.naturalHeight || sourceImage.height;
    canvas.width = w;
    canvas.height = h;

    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;

    if (!result || layer === 'original') {
      ctx.drawImage(sourceImage, 0, 0, w, h);
      return;
    }

    const { grid, outerSize, outerCorners, finders, palette, bitsPerModule } = result;

    // Estimate axis-aligned module bounds for clean crisp rectangles
    const tl = outerCorners[0];
    const br = outerCorners[2];
    const isAxisAligned = result.detectionMethod === 'axis-aligned';
    const modW = (br.x - tl.x) / outerSize;
    const modH = (br.y - tl.y) / outerSize;

    const drawModuleCell = (cell: ModuleSample, fillStyle: string, alpha = 1) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = fillStyle;
      if (isAxisAligned) {
        ctx.fillRect(
          tl.x + cell.col * modW,
          tl.y + cell.row * modH,
          modW + 0.35,
          modH + 0.35,
        );
      } else {
        const s = result.moduleSizePx * 0.96;
        ctx.fillRect(cell.imageX - s / 2, cell.imageY - s / 2, s, s);
      }
      ctx.restore();
    };

    if (layer === 'reconstructed') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      for (let r = 0; r < outerSize; r++) {
        for (let c = 0; c < outerSize; c++) {
          const cell = grid[r][c];
          const pal = palette[cell.colorIndex];
          drawModuleCell(cell, pal ? pal.hex : '#FFFFFF', 1);
        }
      }
    } else if (layer === 'plane0' || layer === 'plane1' || layer === 'plane2') {
      const bitPos = layer === 'plane0' ? 0 : layer === 'plane1' ? 1 : 2;
      if (bitPos >= bitsPerModule) {
        ctx.drawImage(sourceImage, 0, 0, w, h);
      } else {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(0, 0, w, h);
        for (let r = 0; r < outerSize; r++) {
          for (let c = 0; c < outerSize; c++) {
            const cell = grid[r][c];
            if (cell.isQuietOrSeparator) {
              drawModuleCell(cell, '#FFFFFF', 1);
            } else if (cell.isFunction) {
              // Keep function patterns softly rendered in muted slate for spatial orientation
              const isDark = cell.colorIndex === 0;
              drawModuleCell(cell, isDark ? '#475569' : '#F1F5F9', 1);
            } else if (cell.isCpp) {
              drawModuleCell(cell, palette[cell.colorIndex]?.hex ?? '#CBD5E1', 0.55);
            } else {
              const bit = cell.unmaskedBits[bitPos] === '1';
              // Bit 1 in dark ink, Bit 0 in crisp white (accent tinted subtly for plane distinction)
              const activeHex = layer === 'plane0' ? '#0F172A' : layer === 'plane1' ? '#0369A1' : '#B91C1C';
              drawModuleCell(cell, bit ? activeHex : '#FFFFFF', 1);
            }
          }
        }
        // Subtle hairline grid so individual bit modules are easy to inspect
        if (isAxisAligned) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
          ctx.lineWidth = Math.max(0.5, Math.min(1, modW / 12));
          for (let i = 0; i <= outerSize; i++) {
            ctx.beginPath();
            ctx.moveTo(tl.x + i * modW, tl.y);
            ctx.lineTo(tl.x + i * modW, br.y);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(tl.x, tl.y + i * modH);
            ctx.lineTo(br.x, tl.y + i * modH);
            ctx.stroke();
          }
        }
      }
    } else {
      // 'grid' or 'cpp' overlays drawn over the original image
      ctx.drawImage(sourceImage, 0, 0, w, h);

      if (layer === 'cpp') {
        // Dim interior slightly so the Color Palette Pattern border stands out immediately
        ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.fillRect(0, 0, w, h);

        for (let r = 0; r < outerSize; r++) {
          for (let c = 0; c < outerSize; c++) {
            const cell = grid[r][c];
            if (cell.isCpp) {
              drawModuleCell(cell, palette[cell.colorIndex]?.hex ?? '#000000', 1);
              if (isAxisAligned) {
                ctx.strokeStyle = '#0284C7';
                ctx.lineWidth = Math.max(1.2, modW * 0.12);
                ctx.strokeRect(
                  tl.x + cell.col * modW + 0.5,
                  tl.y + cell.row * modH + 0.5,
                  modW - 1,
                  modH - 1,
                );
              }
            }
          }
        }
      }

      if (layer === 'grid') {
        // Draw crisp module gridlines
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.35)';
        ctx.lineWidth = Math.max(0.75, Math.min(1.5, result.moduleSizePx / 12));

        if (isAxisAligned) {
          for (let i = 0; i <= outerSize; i++) {
            ctx.beginPath();
            ctx.moveTo(tl.x + i * modW, tl.y);
            ctx.lineTo(tl.x + i * modW, br.y);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(tl.x, tl.y + i * modH);
            ctx.lineTo(br.x, tl.y + i * modH);
            ctx.stroke();
          }
        }

        // Draw outer symbol quad border
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = Math.max(2, result.moduleSizePx * 0.18);
        ctx.beginPath();
        ctx.moveTo(outerCorners[0].x, outerCorners[0].y);
        ctx.lineTo(outerCorners[1].x, outerCorners[1].y);
        ctx.lineTo(outerCorners[2].x, outerCorners[2].y);
        ctx.lineTo(outerCorners[3].x, outerCorners[3].y);
        ctx.closePath();
        ctx.stroke();

        // Highlight finder pattern centers
        for (const f of finders) {
          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.arc(f.x, f.y, Math.max(3, result.moduleSizePx * 0.38), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = Math.max(1.5, result.moduleSizePx * 0.16);
          ctx.stroke();
        }
      }
    }

    // Highlight hovered module crosshair box
    if (hoveredModule) {
      ctx.save();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = Math.max(2, result.moduleSizePx * 0.22);
      if (isAxisAligned) {
        ctx.strokeRect(
          tl.x + hoveredModule.col * modW,
          tl.y + hoveredModule.row * modH,
          modW,
          modH,
        );
      } else {
        const s = result.moduleSizePx;
        ctx.strokeRect(hoveredModule.imageX - s / 2, hoveredModule.imageY - s / 2, s, s);
      }
      ctx.restore();
    }
  }, [sourceImage, result, layer, hoveredModule]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!result || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;
    const ix = (e.clientX - rect.left) * scaleX;
    const iy = (e.clientY - rect.top) * scaleY;

    if (result.detectionMethod === 'axis-aligned') {
      const tl = result.outerCorners[0];
      const br = result.outerCorners[2];
      const col = Math.floor(((ix - tl.x) / (br.x - tl.x)) * result.outerSize);
      const row = Math.floor(((iy - tl.y) / (br.y - tl.y)) * result.outerSize);
      if (row >= 0 && row < result.outerSize && col >= 0 && col < result.outerSize) {
        setHoveredModule(result.grid[row][col]);
        return;
      }
    } else {
      // Find nearest module center in homography mode
      let best: ModuleSample | null = null;
      let bestDist = result.moduleSizePx * result.moduleSizePx * 0.65;
      for (const row of result.grid) {
        for (const cell of row) {
          const d = (cell.imageX - ix) ** 2 + (cell.imageY - iy) ** 2;
          if (d < bestDist) {
            bestDist = d;
            best = cell;
          }
        }
      }
      setHoveredModule(best);
      return;
    }
    setHoveredModule(null);
  };

  const isJab = result?.mode === 'jabcode';
  const layerCaption: Record<InspectionLayer, string> = {
    original: t.captionOriginal,
    grid: t.captionGrid,
    cpp: isJab ? t.captionJabMeta : t.captionCpp,
    reconstructed: t.captionReconstructed,
    plane0: t.captionPlane0,
    plane1: t.captionPlane1,
    plane2: t.captionPlane2,
  };

  return (
    <div className="chromatic-card rounded-2xl overflow-hidden flex flex-col">
      {/* Viewport toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-indigo-100/80 bg-gradient-to-r from-[#F8FAFF] via-white to-[#ECFEFF]/50">
        <div className="flex items-center gap-2 text-xs text-[#475569]">
          <span className="font-semibold text-[#0F172A]">{layerCaption[layer]}</span>
          {result && (
            <>
              <span aria-hidden="true" className="text-indigo-200">·</span>
              <span className="font-mono tabular-nums">
                {result.imageWidth}×{result.imageHeight} px
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              playBack();
              setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100));
            }}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#4F46E5] hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-40"
            aria-label={t.zoomOutAria}
            disabled={!sourceImage}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs font-medium tabular-nums text-[#334155] w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => {
              playForward();
              setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100));
            }}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#4F46E5] hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-40"
            aria-label={t.zoomInAria}
            disabled={!sourceImage}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playBack();
              setZoom(1);
            }}
            className="p-1.5 rounded-lg text-[#475569] hover:text-[#4F46E5] hover:bg-indigo-50 transition-colors cursor-pointer disabled:opacity-40"
            aria-label={t.resetZoomAria}
            disabled={!sourceImage || zoom === 1}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main canvas area */}
      <div className="canvas-grid-bg relative flex items-center justify-center min-h-[300px] sm:min-h-[348px] max-h-[480px] overflow-auto p-5 sm:p-6">
        {isDecoding && !sourceImage ? (
          <div className="text-sm font-medium text-[#4F46E5] py-16">
            {t.decodingMatrix}
          </div>
        ) : sourceImage ? (
          <>
            {isDecoding && (
              <div className="absolute inset-0 bg-white/75 backdrop-blur-[1px] z-10 flex items-center justify-center text-sm font-semibold text-[#4F46E5]">
                {t.decodingMatrix}
              </div>
            )}
            <canvas
              ref={canvasRef}
              data-testid="inspector-canvas"
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoveredModule(null)}
              style={{
                width: `${Math.round(Math.min(340, sourceImage.naturalWidth || 340) * zoom)}px`,
                maxWidth: zoom > 1 ? 'none' : '100%',
                height: 'auto',
                imageRendering: 'pixelated',
              }}
              className="bg-white border border-indigo-100 shadow-[0_8px_24px_-10px_rgba(15,23,42,0.18)] cursor-crosshair shrink-0"
            />
          </>
        ) : (
          <div className="text-center max-w-sm py-12 px-4">
            <p className="text-sm font-semibold text-[#0F172A] mb-1">
              {t.emptyCanvasTitle}
            </p>
            <p className="text-xs text-[#64748B] mb-4">
              {t.emptyCanvasSubtitle}
            </p>
            <button
              type="button"
              onClick={() => {
                playForward();
                onRequestOpen();
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] transition-colors cursor-pointer"
            >
              {t.chooseImageFile}
            </button>
            <div className="mt-5 pt-4 border-t border-indigo-100/80 space-y-2">
              <p className="text-[11px] text-[#64748B] font-medium">{t.noCodePrompt}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <a
                  href="https://hcc2d.com/en/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playForward()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#A5F3FC] bg-[#ECFEFF] text-[#0E7490] hover:bg-[#CFFAFE] transition-colors"
                >
                  <span>{t.getHcc2d}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <a
                  href="https://jabcode.org/create"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => playForward()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#F5D0FE] bg-[#FDF4FF] text-[#A21CAF] hover:bg-[#FAE8FF] transition-colors"
                >
                  <span>{t.getJabCode}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Crosshair module probe readout footer */}
      <div className="px-5 py-3 border-t border-indigo-100/80 bg-white min-h-[42px] flex flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredModule && result ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[#334155]">
            <span className="text-[#4F46E5] font-semibold">
              ({hoveredModule.row}, {hoveredModule.col})
            </span>
            <span aria-hidden="true" className="text-indigo-200">|</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-3.5 h-3.5 rounded-sm ring-1 ring-black/15"
                style={{
                  backgroundColor: `rgb(${Math.round(hoveredModule.rgb.r)}, ${Math.round(
                    hoveredModule.rgb.g,
                  )}, ${Math.round(hoveredModule.rgb.b)})`,
                }}
              />
              RGB({Math.round(hoveredModule.rgb.r)}, {Math.round(hoveredModule.rgb.g)},{' '}
              {Math.round(hoveredModule.rgb.b)})
            </span>
            <span aria-hidden="true" className="text-indigo-200">|</span>
            <span>
              {t.probeClass}: {result.palette[hoveredModule.colorIndex]?.name ?? hoveredModule.colorIndex}
            </span>
            <span aria-hidden="true" className="text-indigo-200">|</span>
            <span>
              {hoveredModule.isCpp
                ? isJab
                  ? t.probePaletteMeta
                  : t.probeCppBorder
                : hoveredModule.isFunction
                  ? t.probeFunctionPattern
                  : hoveredModule.isQuietOrSeparator
                    ? t.probeQuietSeparator
                    : t.probeMaskBits(hoveredModule.maskBit, hoveredModule.unmaskedBits)}
            </span>
          </div>
        ) : (
          <span className="text-[#64748B]">
            {errorMessage ? t.canvasErrorHint : t.canvasHoverHint}
          </span>
        )}
      </div>
    </div>
  );
};
