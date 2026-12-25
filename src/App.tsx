import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, ClipboardPaste, ExternalLink, RotateCcw, Upload, Volume2, VolumeX } from 'lucide-react';
import { CameraScanner } from './components/CameraScanner';
import { ColorDecodeLogo } from './components/ColorDecodeLogo';
import { DecodedOutputPanel } from './components/DecodedOutputPanel';
import { DiagnosticsSection } from './components/DiagnosticsSection';
import { HistorySection } from './components/HistorySection';
import { InspectorCanvas, type InspectionLayer } from './components/InspectorCanvas';
import { LanguageSelector } from './components/LanguageSelector';
import {
  type DecodeOptions,
  type Hcc2dDecodeResult,
  type Hcc2dMode,
  type PaletteModel,
} from './lib/hcc2dDecoder';
import { decodeColorBarcode } from './lib/unifiedDecoder';
import { loadLanguage, saveLanguage, TRANSLATIONS, type Language } from './utils/i18n';
import {
  isSoundEnabled,
  playBack,
  playClick,
  playError,
  playForward,
  playSuccess,
  playToggle,
  setSoundEnabled,
} from './utils/sound';
import {
  loadHistory,
  prependHistoryItem,
  saveHistory,
  type ScanHistoryItem,
} from './utils/storage';

const HCC2D_SAMPLE_URL = '/assets/aistudio/hcc2d4_10382fd9bd223173_4571ca97.png';
const HCC2D_SAMPLE_LABEL = 'hcc2d4_10382fd9bd223173_4571ca97.png';
const JAB_SAMPLE_URL = '/assets/aistudio/jabcode_1d1e040d.png';
const JAB_SAMPLE_LABEL = 'jabcode_1d1e040d.png';

function extractImagePixels(img: HTMLImageElement): ImageData {
  const canvas = document.createElement('canvas');
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceLabel, setSourceLabel] = useState<string>(HCC2D_SAMPLE_LABEL);
  const [result, setResult] = useState<Hcc2dDecodeResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  const [layer, setLayer] = useState<InspectionLayer>('original');
  const [paletteModel, setPaletteModel] = useState<PaletteModel>('auto');
  const [forcedMode, setForcedMode] = useState<'auto' | Hcc2dMode>('auto');
  const [useCppCalibration, setUseCppCalibration] = useState(true);
  const [useManualThreshold, setUseManualThreshold] = useState(false);
  const [manualThreshold, setManualThreshold] = useState(110);

  const [history, setHistory] = useState<ScanHistoryItem[]>(() => loadHistory());
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const [language, setLanguage] = useState<Language>(() => loadLanguage());
  const hasUserInteractedRef = useRef(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    saveLanguage(language);
  }, [language]);

  const handleLanguageChange = (nextLang: Language) => {
    hasUserInteractedRef.current = true;
    setLanguage(nextLang);
    saveLanguage(nextLang);
  };

  const handleToggleSound = () => {
    hasUserInteractedRef.current = true;
    if (soundEnabled) {
      // Play soft descending off-chime before muting
      playBack();
      setSoundEnabled(false);
      setSoundEnabledState(false);
    } else {
      setSoundEnabled(true);
      setSoundEnabledState(true);
      playToggle();
    }
  };

  const runDecodeOnImage = useCallback(
    (
      img: HTMLImageElement,
      label: string,
      options: DecodeOptions,
      recordInHistory = true,
      playFeedback = false,
    ) => {
      setIsDecoding(true);
      setErrorMessage(null);
      try {
        const pixels = extractImagePixels(img);
        const decoded = decodeColorBarcode(
          { data: pixels.data, width: pixels.width, height: pixels.height },
          options,
        );
        setResult(decoded);
        if (playFeedback && hasUserInteractedRef.current) {
          playSuccess();
        }
        if (recordInHistory) {
          setHistory((prev) =>
            prependHistoryItem(prev, {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              timestamp: Date.now(),
              label,
              format: decoded.mode === 'jabcode' ? 'JABCODE' : decoded.mode.toUpperCase(),
              version: decoded.version,
              ecc: decoded.ecc,
              mask: decoded.mask,
              byteLength: decoded.rawBytes.length,
              errorsCorrected: decoded.totalErrorsCorrected,
              text: decoded.text,
            }),
          );
        }
      } catch (err) {
        setResult(null);
        setErrorMessage(err instanceof Error ? err.message : t.unableToDecode);
        if (playFeedback && hasUserInteractedRef.current) {
          playError();
        }
      } finally {
        setIsDecoding(false);
      }
    },
    [t.unableToDecode],
  );

  const loadImageUrl = useCallback(
    (
      url: string,
      label: string,
      options: DecodeOptions,
      recordInHistory = true,
      playFeedback = false,
    ) => {
      setIsCameraOpen(false);
      setIsDecoding(true);
      setErrorMessage(null);
      setSourceLabel(label);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        setSourceImage(img);
        runDecodeOnImage(img, label, options, recordInHistory, playFeedback);
      };
      img.onerror = () => {
        setSourceImage(null);
        setResult(null);
        setIsDecoding(false);
        setErrorMessage(t.couldNotLoadImage(label));
        if (playFeedback && hasUserInteractedRef.current) {
          playError();
        }
      };
      img.src = url;
    },
    [runDecodeOnImage, t],
  );

  const currentOptions: DecodeOptions = {
    paletteModel,
    useCppCalibration,
    forcedMode,
    darkThreshold: useManualThreshold ? manualThreshold : undefined,
  };

  // Load and decode the user-supplied sample HCC2D4 image on initial mount
  useEffect(() => {
    loadImageUrl(
      HCC2D_SAMPLE_URL,
      HCC2D_SAMPLE_LABEL,
      { paletteModel: 'auto', useCppCalibration: true, forcedMode: 'auto' },
      true,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-decode immediately when calibration parameters change
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!sourceImage) return;
    runDecodeOnImage(
      sourceImage,
      sourceLabel,
      {
        paletteModel,
        useCppCalibration,
        forcedMode,
        darkThreshold: useManualThreshold ? manualThreshold : undefined,
      },
      false,
    );
  }, [
    paletteModel,
    useCppCalibration,
    forcedMode,
    useManualThreshold,
    manualThreshold,
    sourceImage,
    sourceLabel,
    runDecodeOnImage,
  ]);

  const handleFileSelected = useCallback(
    (file: File) => {
      hasUserInteractedRef.current = true;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          loadImageUrl(reader.result, file.name, currentOptions, true, true);
        }
      };
      reader.readAsDataURL(file);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loadImageUrl, paletteModel, useCppCalibration, forcedMode, useManualThreshold, manualThreshold],
  );

  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const dragDepthRef = useRef(0);

  const isSupportedImageFile = (file: File): boolean =>
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name);

  // Global drag-and-drop support across the entire window
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types ?? []).includes('Files');

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current += 1;
      setIsDraggingFile(true);
    };

    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      if (!isDraggingFile) setIsDraggingFile(true);
    };

    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsDraggingFile(false);
      }
    };

    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepthRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      if (!isSupportedImageFile(file)) {
        hasUserInteractedRef.current = true;
        playError();
        setErrorMessage(t.dropInvalidFile);
        return;
      }
      handleFileSelected(file);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dragDepthRef.current > 0) {
        dragDepthRef.current = 0;
        setIsDraggingFile(false);
        playBack();
      }
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [handleFileSelected, isDraggingFile, t.dropInvalidFile]);

  // Global clipboard paste support (Ctrl/Cmd + V with image)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) {
            handleFileSelected(
              new File([blob], `clipboard-${Date.now()}.png`, { type: blob.type || 'image/png' }),
            );
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFileSelected]);

  const handlePasteClick = async () => {
    hasUserInteractedRef.current = true;
    playClick();
    if (!navigator.clipboard?.read) {
      playError();
      setErrorMessage(t.pasteShortcutHint);
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const imgType = item.types.find((t) => t.startsWith('image/'));
        if (imgType) {
          const blob = await item.getType(imgType);
          handleFileSelected(new File([blob], `clipboard-${Date.now()}.png`, { type: imgType }));
          return;
        }
      }
      playError();
      setErrorMessage(t.noImageOnClipboard);
    } catch {
      playError();
      setErrorMessage(t.clipboardBlocked);
    }
  };

  const handleCameraDecoded = useCallback(
    (decoded: Hcc2dDecodeResult, dataUrl: string) => {
      const label = `camera-${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })}.png`;
      setIsCameraOpen(false);
      setSourceLabel(label);
      setResult(decoded);
      setErrorMessage(null);
      playSuccess();
      const img = new Image();
      img.onload = () => setSourceImage(img);
      img.src = dataUrl;
      setHistory((prev) =>
        prependHistoryItem(prev, {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: Date.now(),
          label,
          format: decoded.mode === 'jabcode' ? 'JABCODE' : decoded.mode.toUpperCase(),
          version: decoded.version,
          ecc: decoded.ecc,
          mask: decoded.mask,
          byteLength: decoded.rawBytes.length,
          errorsCorrected: decoded.totalErrorsCorrected,
          text: decoded.text,
        }),
      );
    },
    [],
  );

  const handleSelectHistory = (item: ScanHistoryItem) => {
    hasUserInteractedRef.current = true;
    playClick();
    setErrorMessage(null);
    if (item.label === HCC2D_SAMPLE_LABEL) {
      loadImageUrl(HCC2D_SAMPLE_URL, HCC2D_SAMPLE_LABEL, currentOptions, false, false);
      return;
    }
    if (item.label === JAB_SAMPLE_LABEL) {
      loadImageUrl(JAB_SAMPLE_URL, JAB_SAMPLE_LABEL, currentOptions, false, false);
      return;
    }
    setResult((prev) =>
      prev
        ? { ...prev, text: item.text, rawBytes: new TextEncoder().encode(item.text) }
        : prev,
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleClearHistory = () => {
    hasUserInteractedRef.current = true;
    playBack();
    setHistory([]);
    saveHistory([]);
  };

  const handleLoadSample = (kind: 'hcc2d4' | 'jabcode') => {
    hasUserInteractedRef.current = true;
    playToggle();
    setPaletteModel('auto');
    setForcedMode('auto');
    setUseCppCalibration(true);
    setUseManualThreshold(false);
    setLayer('original');
    const url = kind === 'jabcode' ? JAB_SAMPLE_URL : HCC2D_SAMPLE_URL;
    const label = kind === 'jabcode' ? JAB_SAMPLE_LABEL : HCC2D_SAMPLE_LABEL;
    loadImageUrl(
      url,
      label,
      { paletteModel: 'auto', useCppCalibration: true, forcedMode: 'auto' },
      true,
      true,
    );
  };

  const isJabActive = result?.mode === 'jabcode' || forcedMode === 'jabcode';

  const layerOptions: Array<{
    id: InspectionLayer;
    label: string;
    activeClass: string;
    disabled?: boolean;
  }> = [
    {
      id: 'original',
      label: t.layerOriginal,
      activeClass: 'bg-[#EEF2FF] text-[#4338CA] ring-1 ring-inset ring-[#C7D2FE]',
    },
    {
      id: 'grid',
      label: t.layerGrid,
      activeClass: 'bg-[#E0F2FE] text-[#0369A1] ring-1 ring-inset ring-[#BAE6FD]',
    },
    {
      id: 'cpp',
      label: isJabActive ? t.layerJabMeta : t.layerCpp,
      activeClass: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-inset ring-[#FDE68A]',
      disabled: result ? !result.hasCppBorder : false,
    },
    {
      id: 'reconstructed',
      label: t.layerReconstructed,
      activeClass: 'bg-[#FDF4FF] text-[#A21CAF] ring-1 ring-inset ring-[#F5D0FE]',
    },
    {
      id: 'plane0',
      label: t.layerPlane0,
      activeClass: 'bg-[#EEF2FF] text-[#3730A3] ring-1 ring-inset ring-[#C7D2FE]',
    },
    {
      id: 'plane1',
      label: result?.bitsPerModule === 3 ? t.layerPlane1 : t.layerPlane1Lsb,
      activeClass: 'bg-[#ECFEFF] text-[#0E7490] ring-1 ring-inset ring-[#A5F3FC]',
      disabled: result ? result.bitsPerModule < 2 : false,
    },
    ...(result?.bitsPerModule === 3
      ? [
          {
            id: 'plane2' as const,
            label: t.layerPlane2,
            activeClass: 'bg-[#FFF1F2] text-[#BE123C] ring-1 ring-inset ring-[#FECDD3]',
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col text-[#111827]">
      {/* Hidden file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-label={t.fileInputAria}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-white/88 backdrop-blur-md border-b border-indigo-100/90">
        <div className="h-[3px] w-full spectrum-bar" aria-hidden="true" />
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-[60px] flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: ColorDecode logo mark + expressive wordmark */}
          <a
            href="#decode"
            className="whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-offset-4"
            aria-label={t.homeAria}
          >
            <ColorDecodeLogo size={32} />
          </a>

          {/* Zone 2: 4 concise single-line text nav links */}
          <nav
            aria-label={t.navAria}
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-[#475569]"
          >
            <a
              href="#decode"
              onClick={() => playToggle()}
              className="hover:text-[#4F46E5] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navDecode}
            </a>
            <a
              href="#inspect"
              onClick={() => playToggle()}
              className="hover:text-[#0891B2] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navInspect}
            </a>
            <a
              href="#history"
              onClick={() => playToggle()}
              className="hover:text-[#C026D3] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHistory}
            </a>
            <a
              href="#specification"
              onClick={() => playToggle()}
              className="hover:text-[#D97706] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navSpec}
            </a>
          </nav>

          {/* Zone 3: Language selector + Sound toggle + primary action */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <LanguageSelector
              value={language}
              onChange={handleLanguageChange}
              ariaLabel={t.languageAria}
              menuLabel={t.languageMenuLabel}
            />
            <button
              type="button"
              data-testid="sound-toggle"
              onClick={handleToggleSound}
              aria-label={soundEnabled ? t.soundMuteAria : t.soundEnableAria}
              aria-pressed={soundEnabled}
              title={soundEnabled ? t.soundOnTitle : t.soundOffTitle}
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                soundEnabled
                  ? 'border-indigo-200 bg-white text-[#4F46E5] hover:bg-[#EEF2FF]'
                  : 'border-slate-200 bg-slate-50 text-[#94A3B8] hover:text-[#475569] hover:bg-slate-100'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                hasUserInteractedRef.current = true;
                playForward();
                fileInputRef.current?.click();
              }}
              aria-label={t.openImage}
              title={t.openImage}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-[#4F46E5] to-[#0284C7] text-white hover:from-[#4338CA] hover:to-[#0369A1] transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-[0_4px_14px_-4px_rgba(79,70,229,0.5)]"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">{t.openImage}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="decode"
        className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 space-y-6 scroll-mt-20"
      >
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5 pb-4 border-b border-indigo-100/80">
          <div>
            <h1 className="text-[28px] sm:text-[34px] font-extrabold tracking-[-0.03em] leading-tight text-[#0F172A] text-balance">
              {t.heroTitleBefore}
              <span className="brand-gradient-text">{t.heroTitleAccent}</span>
              {t.heroTitleAfter}
            </h1>
            <p className="text-sm text-[#475569] mt-1">{t.heroSubtitle}</p>
          </div>
          <p className="text-xs font-mono text-[#64748B] truncate max-w-xs shrink-0">
            {t.sourceLabel} <span className="text-[#1E1B4B] font-medium">{sourceLabel}</span>
          </p>
        </div>

        {/* Asymmetric Split Console */}
        <div className="grid grid-cols-1 lg:grid-cols-[296px_1fr] gap-6 items-start">
          {/* Left Control Rail */}
          <aside className="order-2 lg:order-1 chromatic-card rounded-2xl overflow-hidden divide-y divide-indigo-50">
            {/* Input Actions */}
            <div className="p-4 sm:p-5 space-y-3">
              <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">{t.inputSource}</h2>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    hasUserInteractedRef.current = true;
                    playForward();
                    fileInputRef.current?.click();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold bg-[#1E1B4B] text-white hover:bg-[#312E81] transition-colors cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" />
                  {t.uploadImageFile}
                </button>
                <p className="text-[11px] text-center text-[#64748B]">{t.dragDropHint}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handlePasteClick}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border border-indigo-200 bg-white text-[#1E1B4B] hover:bg-[#F5F3FF] transition-colors cursor-pointer"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5 text-[#4F46E5] shrink-0" />
                    {t.paste}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hasUserInteractedRef.current = true;
                      if (isCameraOpen) playBack();
                      else playForward();
                      setIsCameraOpen((v) => !v);
                    }}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      isCameraOpen
                        ? 'border-[#F0ABFC] bg-[#FDF4FF] text-[#A21CAF]'
                        : 'border-indigo-200 bg-white text-[#1E1B4B] hover:bg-[#FDF4FF]'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 text-[#C026D3] shrink-0" />
                    {t.camera}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-indigo-50">
                  <button
                    type="button"
                    onClick={() => handleLoadSample('hcc2d4')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      sourceLabel === HCC2D_SAMPLE_LABEL
                        ? 'bg-[#ECFEFF] text-[#0E7490] ring-1 ring-inset ring-[#67E8F9]'
                        : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#ECFEFF] hover:text-[#0E7490]'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    {t.hcc2d4Sample}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLoadSample('jabcode')}
                    className={`inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                      sourceLabel === JAB_SAMPLE_LABEL
                        ? 'bg-[#FDF4FF] text-[#A21CAF] ring-1 ring-inset ring-[#E879F9]'
                        : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#FDF4FF] hover:text-[#A21CAF]'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    {t.jabCodeSample}
                  </button>
                </div>

                {/* External generator links for users without an HCC2D or JAB Code */}
                <div className="pt-2.5 border-t border-indigo-50 space-y-2">
                  <p className="text-[11px] text-center text-[#64748B] font-medium">
                    {t.noCodePrompt}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href="https://hcc2d.com/en/"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="get-hcc2d-link"
                      onClick={() => {
                        hasUserInteractedRef.current = true;
                        playForward();
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold border border-[#A5F3FC] bg-[#ECFEFF]/75 text-[#0E7490] hover:bg-[#CFFAFE] transition-colors text-center leading-tight"
                    >
                      <span>{t.getHcc2d}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    <a
                      href="https://jabcode.org/create"
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid="get-jabcode-link"
                      onClick={() => {
                        hasUserInteractedRef.current = true;
                        playForward();
                      }}
                      className="inline-flex items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold border border-[#F5D0FE] bg-[#FDF4FF]/75 text-[#A21CAF] hover:bg-[#FAE8FF] transition-colors text-center leading-tight"
                    >
                      <span>{t.getJabCode}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Inspection Layers */}
            <div className="p-4 sm:p-5 space-y-2.5">
              <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">
                {t.inspectionLayer}
              </h2>
              <div className="flex flex-col gap-1" role="radiogroup" aria-label={t.inspectionLayer}>
                {layerOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={layer === opt.id}
                    disabled={opt.disabled}
                    onClick={() => {
                      hasUserInteractedRef.current = true;
                      playToggle();
                      setLayer(opt.id);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      layer === opt.id
                        ? opt.activeClass
                        : 'text-[#334155] hover:bg-[#F5F3FF]/70 hover:text-[#0F172A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Calibration Parameters */}
            <div className="p-4 sm:p-5 space-y-3.5">
              <h2 className="text-sm font-bold tracking-tight text-[#0F172A]">{t.calibration}</h2>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#475569]">{t.symbolMode}</span>
                <select
                  value={forcedMode}
                  onChange={(e) => {
                    hasUserInteractedRef.current = true;
                    playToggle();
                    setForcedMode(e.target.value as 'auto' | Hcc2dMode);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-[#F8FAFF] border border-indigo-200 text-[#0F172A]"
                >
                  <option value="auto">{t.modeAuto}</option>
                  <option value="hcc2d4">{t.modeHcc2d4}</option>
                  <option value="hcc2d8">{t.modeHcc2d8}</option>
                  <option value="jabcode">{t.modeJab}</option>
                  <option value="qr">{t.modeQr}</option>
                </select>
              </label>

              {isJabActive ? (
                <p className="text-[11px] leading-relaxed text-[#701A75] bg-[#FDF4FF] border border-[#F5D0FE] rounded-xl px-3 py-2.5">
                  {t.jabAutoCalNote}
                </p>
              ) : (
                <>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[#475569]">
                      {t.referencePalette}
                    </span>
                    <select
                      value={paletteModel}
                      onChange={(e) => {
                        hasUserInteractedRef.current = true;
                        playToggle();
                        setPaletteModel(e.target.value as PaletteModel);
                      }}
                      className="w-full px-3 py-2 rounded-xl text-xs font-medium bg-[#F8FAFF] border border-indigo-200 text-[#0F172A]"
                    >
                      <option value="auto">{t.paletteAuto}</option>
                      <option value="screen">{t.paletteScreen}</option>
                      <option value="print">{t.palettePrint}</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer pt-0.5">
                    <input
                      type="checkbox"
                      checked={useCppCalibration}
                      onChange={(e) => {
                        hasUserInteractedRef.current = true;
                        playToggle();
                        setUseCppCalibration(e.target.checked);
                      }}
                      className="w-4 h-4 accent-[#4F46E5] rounded"
                    />
                    {t.useCppBorder}
                  </label>

                  <div className="space-y-2 pt-2 border-t border-indigo-50">
                    <label className="flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useManualThreshold}
                        onChange={(e) => {
                          hasUserInteractedRef.current = true;
                          playToggle();
                          setUseManualThreshold(e.target.checked);
                        }}
                        className="w-4 h-4 accent-[#4F46E5] rounded"
                      />
                      {t.manualBlackThreshold}
                    </label>
                    {useManualThreshold && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#64748B]">
                          <span>{t.luminanceCutoff}</span>
                          <span className="text-[#4F46E5] font-semibold">{manualThreshold}</span>
                        </div>
                        <input
                          type="range"
                          min={50}
                          max={200}
                          step={5}
                          value={manualThreshold}
                          onChange={(e) => setManualThreshold(Number(e.target.value))}
                          className="w-full accent-[#4F46E5]"
                          aria-label={t.luminanceCutoffAria}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </aside>

          {/* Main Stage */}
          <div className="order-1 lg:order-2 min-w-0 space-y-5">
            <DecodedOutputPanel
              result={result}
              errorMessage={errorMessage}
              sourceLabel={sourceLabel}
              t={t}
            />

            {isCameraOpen ? (
              <CameraScanner
                onDecoded={handleCameraDecoded}
                onClose={() => setIsCameraOpen(false)}
                t={t}
              />
            ) : (
              <InspectorCanvas
                sourceImage={sourceImage}
                result={result}
                layer={layer}
                errorMessage={errorMessage}
                isDecoding={isDecoding}
                onRequestOpen={() => fileInputRef.current?.click()}
                t={t}
              />
            )}
          </div>
        </div>

        {/* Full-viewport drag-and-drop overlay */}
        {isDraggingFile && (
          <div
            data-testid="drop-overlay"
            aria-live="polite"
            className="fixed inset-0 z-50 bg-[#1E1B4B]/28 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none"
          >
            <div className="bg-white rounded-3xl border-2 border-dashed border-[#4F46E5] shadow-2xl px-8 py-10 text-center max-w-md w-full">
              <div className="w-13 h-13 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#4F46E5] to-[#EC4899] text-white flex items-center justify-center shadow-md">
                <Upload className="w-6 h-6" />
              </div>
              <p className="font-[family-name:var(--font-display)] text-lg font-bold text-[#0F172A]">
                {t.dropOverlayTitle}
              </p>
              <p className="text-xs text-[#64748B] mt-1.5">{t.dropOverlaySubtitle}</p>
            </div>
          </div>
        )}

        {/* Diagnostics: Calibrated Palette + RS / LDPC Blocks */}
        {result && <DiagnosticsSection result={result} t={t} />}

        {/* History */}
        <HistorySection
          items={history}
          onSelect={handleSelectHistory}
          onClear={handleClearHistory}
          t={t}
        />

        {/* Format Reference */}
        <section
          id="specification"
          className="pt-6 border-t border-indigo-100 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs text-[#475569] leading-relaxed scroll-mt-20"
        >
          <div className="rounded-2xl p-5 bg-gradient-to-br from-[#ECFEFF]/90 to-white border border-[#BAE6FD]/80">
            <h2 className="text-[15px] font-bold tracking-tight text-[#0E7490] mb-2">
              {t.specPaletteTitle}
            </h2>
            <p>{t.specPaletteBody}</p>
          </div>
          <div className="rounded-2xl p-5 bg-gradient-to-br from-[#FDF4FF]/90 to-white border border-[#F5D0FE]/80">
            <h2 className="text-[15px] font-bold tracking-tight text-[#A21CAF] mb-2">
              {t.specMappingTitle}
            </h2>
            <p>{t.specMappingBody}</p>
          </div>
          <div className="rounded-2xl p-5 bg-gradient-to-br from-[#FEFCE8]/90 to-white border border-[#FDE68A]/80">
            <h2 className="text-[15px] font-bold tracking-tight text-[#B45309] mb-2">
              {t.specEcTitle}
            </h2>
            <p>{t.specEcBody}</p>
          </div>
        </section>
      </main>

      {/* Clean footer with spectrum hairline */}
      <footer className="bg-white/90 mt-10 border-t border-indigo-100">
        <div className="h-[2px] w-full spectrum-bar opacity-80" aria-hidden="true" />
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#64748B]">
          <span className="inline-flex items-center gap-2">
            <ColorDecodeLogo size={20} showWordmark={false} />
            <span className="font-[family-name:var(--font-display)] font-bold text-[#0F172A]">
              ColorDecode
            </span>
            <span aria-hidden="true">·</span>
            <span>{t.footerClientSide}</span>
          </span>
          <span>{t.footerSupports}</span>
        </div>
      </footer>
    </div>
  );
}
