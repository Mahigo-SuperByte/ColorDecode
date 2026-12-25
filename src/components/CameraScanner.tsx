import React, { useEffect, useRef, useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { Hcc2dDecodeResult } from '../lib/hcc2dDecoder';
import { decodeColorBarcode } from '../lib/unifiedDecoder';
import { playBack } from '../utils/sound';

interface CameraScannerProps {
  onDecoded: (result: Hcc2dDecodeResult, dataUrl: string) => void;
  onClose: () => void;
}

export const CameraScanner: React.FC<CameraScannerProps> = ({ onDecoded, onClose }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('Requesting camera access…');

  useEffect(() => {
    let active = true;
    let timerId: number | null = null;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('Camera capture is not supported in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('Align the symbol corner finder patterns inside the frame.');

        const scanFrame = () => {
          if (!active) return;
          const video = videoRef.current;
          const canvas = canvasRef.current;
          if (video && canvas && video.readyState >= 2 && video.videoWidth > 0) {
            const w = Math.min(800, video.videoWidth);
            const h = Math.round((video.videoHeight / video.videoWidth) * w);
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(video, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              try {
                const decoded = decodeColorBarcode({
                  data: imgData.data,
                  width: w,
                  height: h,
                });
                if (decoded.allBlocksValid && decoded.text.length > 0) {
                  const snapshotUrl = canvas.toDataURL('image/png');
                  stream.getTracks().forEach((t) => t.stop());
                  onDecoded(decoded, snapshotUrl);
                  return;
                }
              } catch {
                // Continue scanning until a valid symbol is in view
              }
            }
          }
          timerId = window.setTimeout(scanFrame, 320);
        };

        timerId = window.setTimeout(scanFrame, 500);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Camera permission denied.';
        setError(`Could not open camera: ${msg}`);
      }
    };

    start();

    return () => {
      active = false;
      if (timerId !== null) window.clearTimeout(timerId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [onDecoded]);

  return (
    <div className="chromatic-card rounded-2xl overflow-hidden">
      <div className="h-[3px] w-full spectrum-bar" aria-hidden="true" />
      <div className="flex items-center justify-between px-5 py-3 border-b border-indigo-100/80 bg-gradient-to-r from-[#EEF2FF]/70 via-white to-[#FDF4FF]/70">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#1E1B4B]">
          <Camera className="w-4 h-4 text-[#7C3AED]" />
          Live Camera Scanner
        </div>
        <button
          type="button"
          onClick={() => {
            playBack();
            onClose();
          }}
          aria-label="Close camera scanner"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#475569] hover:text-[#0F172A] hover:bg-indigo-50 transition-colors cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Close
        </button>
      </div>

      <div className="relative bg-[#0F172A] flex items-center justify-center min-h-[320px] max-h-[460px] overflow-hidden">
        {error ? (
          <div className="p-6 text-center max-w-md text-white">
            <p className="text-sm font-semibold mb-1">Camera unavailable</p>
            <p className="text-xs text-[#CBD5E1] mb-4">{error}</p>
            <button
              type="button"
              onClick={() => {
                playBack();
                onClose();
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-white text-[#0F172A] hover:bg-indigo-50 transition-colors cursor-pointer"
            >
              Return to Image Upload
            </button>
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full max-h-[460px] object-contain"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-56 h-56 rounded-2xl border-2 border-[#22D3EE]/90 shadow-[0_0_0_1px_rgba(236,72,153,0.45)]"
            />
          </>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {!error && (
        <div className="px-5 py-2.5 text-xs text-[#475569] border-t border-indigo-100/80 bg-white">
          {status}
        </div>
      )}
    </div>
  );
};
