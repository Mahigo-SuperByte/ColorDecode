import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { Hcc2dDecodeResult, ModuleSample } from '../lib/hcc2dDecoder';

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
  onDropFile: (file: File) => void;
  onRequestOpen: () => void;
}

export const InspectorCanvas: React.FC<InspectorCanvasProps> = ({
  sourceImage,
  result,
  layer,
  errorMessage,
  isDecoding,
  onDropFile,
  onRequestOpen,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [hoveredModule, setHoveredModule] = useState<ModuleSample | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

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

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropFile(file);
    }
  };

  const isJab = result?.mode === 'jabcode';
  const layerCaption: Record<InspectionLayer, string> = {
    original: 'Source image preview',
    grid: 'Detected matrix grid and finder centers',
    cpp: isJab
      ? 'Embedded palette & metadata modules'
      : 'Color Palette Pattern calibration border',
    reconstructed: 'Classified digital module matrix',
    plane0: 'Unmasked bit plane 0 (MSB)',
    plane1: 'Unmasked bit plane 1',
    plane2: 'Unmasked bit plane 2 (LSB)',
  };

  return (
    <div
      className={`border transition-colors bg-white flex flex-col overflow-hidden ${
        isDragOver ? 'border-[#0284C7] ring-2 ring-[#0284C7]/20' : 'border-[#E2E8F0]'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDrop}
    >
      {/* Viewport toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="flex items-center gap-2 text-xs text-[#475569]">
          <span className="font-medium text-[#0F172A]">{layerCaption[layer]}</span>
          {result && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {result.imageWidth}×{result.imageHeight} px
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
            className="p-1.5 text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Zoom out"
            disabled={!sourceImage}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs tabular-nums text-[#334155] w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100))}
            className="p-1.5 text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Zoom in"
            disabled={!sourceImage}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-1.5 text-[#475569] hover:text-[#0F172A] hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer disabled:opacity-40"
            aria-label="Reset zoom"
            disabled={!sourceImage || zoom === 1}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main canvas area */}
      <div className="canvas-grid-bg relative flex items-center justify-center min-h-[300px] sm:min-h-[340px] max-h-[480px] overflow-auto p-4 sm:p-5">
        {isDecoding && !sourceImage ? (
          <div className="text-sm font-medium text-[#475569] py-16">
            Decoding symbol matrix…
          </div>
        ) : sourceImage ? (
          <>
            {isDecoding && (
              <div className="absolute inset-0 bg-white/75 z-10 flex items-center justify-center text-sm font-medium text-[#0F172A]">
                Decoding symbol matrix…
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
              className="bg-white border border-[#E2E8F0] shadow-xs cursor-crosshair shrink-0"
            />
          </>
        ) : (
          <div className="text-center max-w-sm py-12 px-4">
            <p className="text-sm font-medium text-[#0F172A] mb-1">
              Drop an HCC2D, JAB Code, or QR image here
            </p>
            <p className="text-xs text-[#64748B] mb-4">
              Supports PNG, JPG, and WebP files or images pasted directly from your clipboard.
            </p>
            <button
              type="button"
              onClick={onRequestOpen}
              className="px-4 py-2 text-xs font-medium bg-[#0284C7] text-white hover:bg-[#0369A1] transition-colors cursor-pointer"
            >
              Choose Image File
            </button>
          </div>
        )}
      </div>

      {/* Crosshair module probe readout footer */}
      <div className="px-4 py-2.5 border-t border-[#E2E8F0] bg-[#FFFFFF] min-h-[40px] flex flex-wrap items-center justify-between gap-2 text-xs">
        {hoveredModule && result ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[#334155]">
            <span className="text-[#0F172A] font-medium">
              ({hoveredModule.row}, {hoveredModule.col})
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-3 border border-[#CBD5E1]"
                style={{
                  backgroundColor: `rgb(${Math.round(hoveredModule.rgb.r)}, ${Math.round(
                    hoveredModule.rgb.g,
                  )}, ${Math.round(hoveredModule.rgb.b)})`,
                }}
              />
              RGB({Math.round(hoveredModule.rgb.r)}, {Math.round(hoveredModule.rgb.g)},{' '}
              {Math.round(hoveredModule.rgb.b)})
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span>
              Class: {result.palette[hoveredModule.colorIndex]?.name ?? hoveredModule.colorIndex}
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">|</span>
            <span>
              {hoveredModule.isCpp
                ? isJab
                  ? 'Palette / Metadata'
                  : 'CPP Border'
                : hoveredModule.isFunction
                  ? 'Function Pattern'
                  : hoveredModule.isQuietOrSeparator
                    ? 'Quiet / Separator'
                    : `Mask ${hoveredModule.maskBit} · Bits ${hoveredModule.unmaskedBits}`}
            </span>
          </div>
        ) : (
          <span className="text-[#64748B]">
            {errorMessage
              ? 'Unable to read matrix coordinates for this image.'
              : 'Hover over any module on the canvas to inspect coordinates, sampled RGB, and decoded bits.'}
          </span>
        )}
      </div>
    </div>
  );
};
