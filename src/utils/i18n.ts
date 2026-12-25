export type Language = 'en' | 'bn' | 'hi' | 'es' | 'fr' | 'it' | 'ja' | 'ko';

export interface LanguageOption {
  code: Language;
  nativeLabel: string;
  englishLabel: string;
  shortCode: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English', shortCode: 'EN' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali', shortCode: 'BN' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi', shortCode: 'HI' },
  { code: 'es', nativeLabel: 'Español', englishLabel: 'Spanish', shortCode: 'ES' },
  { code: 'fr', nativeLabel: 'Français', englishLabel: 'French', shortCode: 'FR' },
  { code: 'it', nativeLabel: 'Italiano', englishLabel: 'Italian', shortCode: 'IT' },
  { code: 'ja', nativeLabel: '日本語', englishLabel: 'Japanese', shortCode: 'JA' },
  { code: 'ko', nativeLabel: '한국어', englishLabel: 'Korean', shortCode: 'KO' },
];

const LANGUAGE_STORAGE_KEY = 'colordecode_language_v1';

export function isValidLanguage(value: string | null | undefined): value is Language {
  return (
    value === 'en' ||
    value === 'bn' ||
    value === 'hi' ||
    value === 'es' ||
    value === 'fr' ||
    value === 'it' ||
    value === 'ja' ||
    value === 'ko'
  );
}

export function loadLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguage(saved)) return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function saveLanguage(lang: Language): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export interface Translations {
  // Header & nav
  homeAria: string;
  navAria: string;
  navDecode: string;
  navInspect: string;
  navHistory: string;
  navSpec: string;
  languageAria: string;
  languageMenuLabel: string;
  soundMuteAria: string;
  soundEnableAria: string;
  soundOnTitle: string;
  soundOffTitle: string;
  openImage: string;
  fileInputAria: string;

  // Hero
  heroTitleBefore: string;
  heroTitleAccent: string;
  heroTitleAfter: string;
  heroSubtitle: string;
  sourceLabel: string;

  // Input rail
  inputSource: string;
  uploadImageFile: string;
  dragDropHint: string;
  paste: string;
  camera: string;
  hcc2d4Sample: string;
  jabCodeSample: string;
  noCodePrompt: string;
  getHcc2d: string;
  getJabCode: string;

  // Inspection layers
  inspectionLayer: string;
  layerOriginal: string;
  layerGrid: string;
  layerCpp: string;
  layerJabMeta: string;
  layerReconstructed: string;
  layerPlane0: string;
  layerPlane1: string;
  layerPlane1Lsb: string;
  layerPlane2: string;

  // Calibration
  calibration: string;
  symbolMode: string;
  modeAuto: string;
  modeHcc2d4: string;
  modeHcc2d8: string;
  modeJab: string;
  modeQr: string;
  jabAutoCalNote: string;
  referencePalette: string;
  paletteAuto: string;
  paletteScreen: string;
  palettePrint: string;
  useCppBorder: string;
  manualBlackThreshold: string;
  luminanceCutoff: string;
  luminanceCutoffAria: string;

  // Errors
  canvasUnavailable: string;
  unableToDecode: string;
  couldNotLoadImage: (label: string) => string;
  dropInvalidFile: string;
  pasteShortcutHint: string;
  noImageOnClipboard: string;
  clipboardBlocked: string;

  // Drop overlay
  dropOverlayTitle: string;
  dropOverlaySubtitle: string;

  // Decoded output panel
  decodedOutputAria: string;
  decodedText: string;
  verifiedZero: (algo: string) => string;
  verifiedRepaired: (count: number, algo: string) => string;
  partialDecode: (algo: string) => string;
  outputRepAria: string;
  tabText: string;
  tabHex: string;
  tabBinary: string;
  copy: string;
  copied: string;
  save: string;
  downloadAria: string;
  couldNotDecodeSymbol: string;
  emptyOutputPrompt: string;
  metaVersion: (v: number) => string;
  metaDataGrid: (inner: number) => string;
  metaMask: (m: number) => string;
  metaBytes: (n: number) => string;

  // Inspector canvas
  captionOriginal: string;
  captionGrid: string;
  captionCpp: string;
  captionJabMeta: string;
  captionReconstructed: string;
  captionPlane0: string;
  captionPlane1: string;
  captionPlane2: string;
  zoomOutAria: string;
  zoomInAria: string;
  resetZoomAria: string;
  decodingMatrix: string;
  emptyCanvasTitle: string;
  emptyCanvasSubtitle: string;
  chooseImageFile: string;
  probeClass: string;
  probePaletteMeta: string;
  probeCppBorder: string;
  probeFunctionPattern: string;
  probeQuietSeparator: string;
  probeMaskBits: (mask: number, bits: string) => string;
  canvasErrorHint: string;
  canvasHoverHint: string;

  // Camera scanner
  cameraRequesting: string;
  cameraNotSupported: string;
  cameraAlignHint: string;
  cameraPermissionDenied: string;
  cameraOpenError: (msg: string) => string;
  cameraScannerTitle: string;
  cameraCloseAria: string;
  cameraClose: string;
  cameraUnavailable: string;
  cameraReturnUpload: string;

  // Diagnostics
  diagPaletteTitle: string;
  diagPaletteJabSub: (n: number) => string;
  diagPaletteCppSub: (n: number) => string;
  diagPaletteRefSub: (model: string) => string;
  diagColColor: string;
  diagColBits: string;
  diagColPalette: string;
  diagColCpp: string;
  diagColDataCells: string;
  diagLdpcTitle: string;
  diagRsTitle: string;
  diagLdpcSub: (ecc: string, total: number, ec: number, mask: number) => string;
  diagRsSub: (total: number, ec: number, maskApp: string) => string;
  diagColSubBlock: string;
  diagColBlock: string;
  diagColNetBits: string;
  diagColData: string;
  diagColCheckBits: string;
  diagColEc: string;
  diagColParityChecks: string;
  diagColZeroSyndromes: string;
  diagColBitsFlipped: string;
  diagColRepaired: string;
  diagColResult: string;
  diagValid: string;
  diagFailed: string;
  diagDetectionMethod: string;
  diagExactGrid: string;
  diagHomography: string;
  diagMetadataLdpc: string;
  diagFormatBch: string;
  diagVerifiedWcWr: (ecc: string) => string;
  diagBitErrorsCopy: (dist: number, copy: number) => string;
  diagModulePitch: string;
  diagColorDepth: string;
  diagByteCountHeader: string;
  diagColorsBpp: (colors: number, bpp: number) => string;
  diagBitIndicator: (bits: number) => string;

  // History
  historyTitle: string;
  historySubtitle: string;
  clearHistory: string;
  historyEmpty: string;
  historyEmptyPayload: string;
  historyRepaired: (count: number) => string;

  // Specification cards
  specPaletteTitle: string;
  specPaletteBody: string;
  specMappingTitle: string;
  specMappingBody: string;
  specEcTitle: string;
  specEcBody: string;

  // Footer
  footerClientSide: string;
  footerSupports: string;
}

const en: Translations = {
  homeAria: 'ColorDecode Home',
  navAria: 'Primary navigation',
  navDecode: 'Decode',
  navInspect: 'Inspect',
  navHistory: 'History',
  navSpec: 'Specification',
  languageAria: 'Change language',
  languageMenuLabel: 'Language',
  soundMuteAria: 'Mute button sounds',
  soundEnableAria: 'Enable button sounds',
  soundOnTitle: 'Button sounds on (click to mute)',
  soundOffTitle: 'Button sounds muted',
  openImage: 'Open Image',
  fileInputAria: 'Upload HCC2D, JAB Code, or QR image',

  heroTitleBefore: 'Decode ',
  heroTitleAccent: 'Color',
  heroTitleAfter: ' Matrices Instantly',
  heroSubtitle:
    'Extract text from HCC2D4, HCC2D8, JAB Code, and QR symbols locally with automatic color palette calibration.',
  sourceLabel: 'Source:',

  inputSource: 'Input Source',
  uploadImageFile: 'Upload Image File',
  dragDropHint: 'Drag & drop a JAB Code or HCC2D image anywhere',
  paste: 'Paste',
  camera: 'Camera',
  hcc2d4Sample: 'HCC2D4 Sample',
  jabCodeSample: 'JAB Code Sample',
  noCodePrompt: "Don't have HCC2D or JAB Code?",
  getHcc2d: 'Get HCC2D',
  getJabCode: 'Get JAB Code',

  inspectionLayer: 'Inspection Layer',
  layerOriginal: 'Original image',
  layerGrid: 'Matrix grid & finders',
  layerCpp: 'CPP calibration border',
  layerJabMeta: 'Embedded palette & metadata',
  layerReconstructed: 'Classified matrix',
  layerPlane0: 'Bit plane 0 (MSB)',
  layerPlane1: 'Bit plane 1',
  layerPlane1Lsb: 'Bit plane 1 (LSB)',
  layerPlane2: 'Bit plane 2 (LSB)',

  calibration: 'Calibration',
  symbolMode: 'Symbol Mode',
  modeAuto: 'Auto detect',
  modeHcc2d4: 'HCC2D4 (4-color, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8-color, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'QR Code (2-color, 1 bpp)',
  jabAutoCalNote:
    'JAB Code symbols calibrate automatically from their 4 corner embedded palette slots and LDPC metadata.',
  referencePalette: 'Reference Palette',
  paletteAuto: 'Auto (Screen / Print)',
  paletteScreen: 'Screen (model1)',
  palettePrint: 'Print / CMYK (model2)',
  useCppBorder: 'Use CPP border calibration',
  manualBlackThreshold: 'Manual black threshold',
  luminanceCutoff: 'Luminance cutoff',
  luminanceCutoffAria: 'Black threshold luminance cutoff',

  canvasUnavailable: 'Canvas 2D context is unavailable.',
  unableToDecode: 'Unable to decode this image.',
  couldNotLoadImage: (label) => `Could not load image "${label}".`,
  dropInvalidFile: 'Please drop an image file (PNG, JPG, WebP, GIF, or BMP).',
  pasteShortcutHint: 'Use Ctrl+V (or Cmd+V) to paste an image directly into this page.',
  noImageOnClipboard: 'No image found on the clipboard.',
  clipboardBlocked: 'Clipboard access was blocked. Try pressing Ctrl+V / Cmd+V instead.',

  dropOverlayTitle: 'Drop JAB Code, HCC2D, or QR image',
  dropOverlaySubtitle:
    'Release anywhere to automatically detect and decode locally in your browser.',

  decodedOutputAria: 'Decoded output',
  decodedText: 'Decoded Text',
  verifiedZero: (algo) => `Verified (0 ${algo} errors)`,
  verifiedRepaired: (count, algo) => `Verified (${count} ${algo} repaired)`,
  partialDecode: (algo) => `Partial decode (uncorrected ${algo} blocks)`,
  outputRepAria: 'Output representation',
  tabText: 'Text',
  tabHex: 'Hex',
  tabBinary: 'Binary',
  copy: 'Copy',
  copied: 'Copied',
  save: 'Save',
  downloadAria: 'Download decoded text',
  couldNotDecodeSymbol: 'Could not decode symbol',
  emptyOutputPrompt:
    'Open, drop, paste, or scan an HCC2D, JAB Code, or QR image to view its decoded text here.',
  metaVersion: (v) => `Version ${v}`,
  metaDataGrid: (inner) => `(${inner}×${inner} data grid)`,
  metaMask: (m) => `Mask ${m}`,
  metaBytes: (n) => `${n} bytes`,

  captionOriginal: 'Source image preview',
  captionGrid: 'Detected matrix grid and finder centers',
  captionCpp: 'Color Palette Pattern calibration border',
  captionJabMeta: 'Embedded palette & metadata modules',
  captionReconstructed: 'Classified digital module matrix',
  captionPlane0: 'Unmasked bit plane 0 (MSB)',
  captionPlane1: 'Unmasked bit plane 1',
  captionPlane2: 'Unmasked bit plane 2 (LSB)',
  zoomOutAria: 'Zoom out',
  zoomInAria: 'Zoom in',
  resetZoomAria: 'Reset zoom',
  decodingMatrix: 'Decoding symbol matrix…',
  emptyCanvasTitle: 'Drop an HCC2D, JAB Code, or QR image here',
  emptyCanvasSubtitle:
    'Supports PNG, JPG, and WebP files or images pasted directly from your clipboard.',
  chooseImageFile: 'Choose Image File',
  probeClass: 'Class',
  probePaletteMeta: 'Palette / Metadata',
  probeCppBorder: 'CPP Border',
  probeFunctionPattern: 'Function Pattern',
  probeQuietSeparator: 'Quiet / Separator',
  probeMaskBits: (mask, bits) => `Mask ${mask} · Bits ${bits}`,
  canvasErrorHint:
    'Unable to read matrix coordinates for this image. Drop another JAB Code or HCC2D image anywhere to try again.',
  canvasHoverHint:
    'Drop a JAB Code or HCC2D image anywhere, or hover over any module to inspect RGB and decoded bits.',

  cameraRequesting: 'Requesting camera access…',
  cameraNotSupported: 'Camera capture is not supported in this browser.',
  cameraAlignHint: 'Align the symbol corner finder patterns inside the frame.',
  cameraPermissionDenied: 'Camera permission denied.',
  cameraOpenError: (msg) => `Could not open camera: ${msg}`,
  cameraScannerTitle: 'Live Camera Scanner',
  cameraCloseAria: 'Close camera scanner',
  cameraClose: 'Close',
  cameraUnavailable: 'Camera unavailable',
  cameraReturnUpload: 'Return to Image Upload',

  diagPaletteTitle: 'Calibrated Color Palette',
  diagPaletteJabSub: (n) => `Sampled from ${n} embedded corner palette & metadata modules.`,
  diagPaletteCppSub: (n) => `Sampled from ${n} Color Palette Pattern border modules.`,
  diagPaletteRefSub: (model) => `Using ${model} reference centroids (no CPP calibration applied).`,
  diagColColor: 'Color',
  diagColBits: 'Bits',
  diagColPalette: 'Palette',
  diagColCpp: 'CPP',
  diagColDataCells: 'Data Cells',
  diagLdpcTitle: 'LDPC Verification',
  diagRsTitle: 'Reed-Solomon Verification',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · ${total} total bytes · ${ec} parity bytes · Mask ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `GF(256) interleaved blocks · ${total} total codewords · ${ec} parity bytes · Masking: ${maskApp}`,
  diagColSubBlock: 'Sub-block',
  diagColBlock: 'Block',
  diagColNetBits: 'Net Bits',
  diagColData: 'Data',
  diagColCheckBits: 'Check Bits',
  diagColEc: 'EC',
  diagColParityChecks: 'Parity Checks',
  diagColZeroSyndromes: 'Zero Syndromes',
  diagColBitsFlipped: 'Bits Flipped',
  diagColRepaired: 'Repaired',
  diagColResult: 'Result',
  diagValid: 'Valid',
  diagFailed: 'Failed',
  diagDetectionMethod: 'Detection Method',
  diagExactGrid: 'Exact module grid',
  diagHomography: 'Projective homography',
  diagMetadataLdpc: 'Metadata LDPC',
  diagFormatBch: 'Format BCH Distance',
  diagVerifiedWcWr: (ecc) => `Verified (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} bit errors (Copy ${copy})`,
  diagModulePitch: 'Module Pitch',
  diagColorDepth: 'Color Depth',
  diagByteCountHeader: 'Byte Count Header',
  diagColorsBpp: (colors, bpp) => `${colors} colors (${bpp} bpp)`,
  diagBitIndicator: (bits) => `${bits}-bit indicator`,

  historyTitle: 'Recent Decodes',
  historySubtitle:
    'Stored locally in your browser. Select an entry to restore its decoded output.',
  clearHistory: 'Clear History',
  historyEmpty: 'No previous decodes recorded yet.',
  historyEmptyPayload: '(empty payload)',
  historyRepaired: (count) => `${count} repaired`,

  specPaletteTitle: 'Color Palette Calibration',
  specPaletteBody:
    'HCC2D4 and HCC2D8 wrap the inner QR matrix inside a 1-module outer Color Palette Pattern border. JAB Code (ISO/IEC 23634) embeds 4 redundant color palette samples around its cyan and yellow corner finder patterns for lighting-invariant reading.',
  specMappingTitle: 'Multi-Bit Module Mapping',
  specMappingBody:
    'HCC2D4 encodes 2 bits per module using Black, Red, Cyan, and White. HCC2D8 and standard 8-color JAB Codes extend density to 3 bits per module with distinct palettes, mask formulas, and scan orders for high-capacity payloads.',
  specEcTitle: 'Error Correction Systems',
  specEcBody:
    'HCC2D and QR verify interleaved GF(256) blocks using Reed-Solomon decoding. JAB Code de-interleaves its bitstream and validates metadata and message payloads using low-density parity-check (LDPC) hard-decision decoding.',

  footerClientSide: 'Client-side processing (images never leave your browser)',
  footerSupports: 'Supports HCC2D4, HCC2D8, JAB Code, and QR symbols',
};

const bn: Translations = {
  homeAria: 'ColorDecode হোম',
  navAria: 'প্রধান নেভিগেশন',
  navDecode: 'ডিকোড',
  navInspect: 'পরিদর্শন',
  navHistory: 'ইতিহাস',
  navSpec: 'বিবরণী',
  languageAria: 'ভাষা পরিবর্তন করুন',
  languageMenuLabel: 'ভাষা',
  soundMuteAria: 'বোতামের শব্দ বন্ধ করুন',
  soundEnableAria: 'বোতামের শব্দ চালু করুন',
  soundOnTitle: 'বোতামের শব্দ চালু আছে (বন্ধ করতে ক্লিক করুন)',
  soundOffTitle: 'বোতামের শব্দ বন্ধ আছে',
  openImage: 'ছবি খুলুন',
  fileInputAria: 'HCC2D, JAB Code, বা QR ছবি আপলোড করুন',

  heroTitleBefore: 'মুহূর্তেই ',
  heroTitleAccent: 'রঙিন',
  heroTitleAfter: ' ম্যাট্রিক্স ডিকোড করুন',
  heroSubtitle:
    'স্বয়ংক্রিয় কালার প্যালেট ক্যালিব্রেশনসহ ব্রাউজারেই HCC2D4, HCC2D8, JAB Code এবং QR চিহ্ন থেকে টেক্সট বের করুন।',
  sourceLabel: 'উৎস:',

  inputSource: 'ইনপুট উৎস',
  uploadImageFile: 'ছবি আপলোড করুন',
  dragDropHint: 'যেখানে খুশি JAB Code বা HCC2D ছবি টেনে এনে ছাড়ুন',
  paste: 'পেস্ট',
  camera: 'ক্যামেরা',
  hcc2d4Sample: 'HCC2D4 নমুনা',
  jabCodeSample: 'JAB নমুনা',
  noCodePrompt: 'HCC2D বা JAB Code নেই?',
  getHcc2d: 'HCC2D নিন',
  getJabCode: 'JAB Code নিন',

  inspectionLayer: 'পরিদর্শন স্তর',
  layerOriginal: 'মূল ছবি',
  layerGrid: 'ম্যাট্রিক্স গ্রিড ও ফাইন্ডার',
  layerCpp: 'CPP ক্যালিব্রেশন বর্ডার',
  layerJabMeta: 'প্যালেট ও মেটাডেটা',
  layerReconstructed: 'শ্রেণিবদ্ধ ম্যাট্রিক্স',
  layerPlane0: 'বিট প্লেন 0 (MSB)',
  layerPlane1: 'বিট প্লেন 1',
  layerPlane1Lsb: 'বিট প্লেন 1 (LSB)',
  layerPlane2: 'বিট প্লেন 2 (LSB)',

  calibration: 'ক্যালিব্রেশন',
  symbolMode: 'সিম্বল মোড',
  modeAuto: 'স্বয়ংক্রিয় শনাক্তকরণ',
  modeHcc2d4: 'HCC2D4 (৪-রঙ, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (৮-রঙ, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'QR Code (২-রঙ, 1 bpp)',
  jabAutoCalNote:
    'JAB Code চিহ্নগুলো তাদের ৪ কোণের প্যালেট স্লট এবং LDPC মেটাডেটা থেকে স্বয়ংক্রিয়ভাবে ক্যালিব্রেট হয়।',
  referencePalette: 'রেফারেন্স প্যালেট',
  paletteAuto: 'স্বয়ংক্রিয় (স্ক্রিন / প্রিন্ট)',
  paletteScreen: 'স্ক্রিন (model1)',
  palettePrint: 'প্রিন্ট / CMYK (model2)',
  useCppBorder: 'CPP বর্ডার ক্যালিব্রেশন ব্যবহার করুন',
  manualBlackThreshold: 'ম্যানুয়াল ব্ল্যাক থ্রেশহোল্ড',
  luminanceCutoff: 'উজ্জ্বলতা সীমা',
  luminanceCutoffAria: 'ব্ল্যাক থ্রেশহোল্ড উজ্জ্বলতা সীমা',

  canvasUnavailable: 'Canvas 2D কনটেক্সট উপলব্ধ নয়।',
  unableToDecode: 'এই ছবিটি ডিকোড করা যায়নি।',
  couldNotLoadImage: (label) => `"${label}" ছবিটি লোড করা যায়নি।`,
  dropInvalidFile: 'অনুগ্রহ করে একটি ছবির ফাইল (PNG, JPG, WebP, GIF, বা BMP) ছাড়ুন।',
  pasteShortcutHint: 'ছবি পেস্ট করতে Ctrl+V (বা Cmd+V) ব্যবহার করুন।',
  noImageOnClipboard: 'ক্লিপবোর্ডে কোনো ছবি পাওয়া যায়নি।',
  clipboardBlocked: 'ক্লিপবোর্ড অ্যাক্সেস ব্লক করা হয়েছে। Ctrl+V / Cmd+V চেপে চেষ্টা করুন।',

  dropOverlayTitle: 'JAB Code, HCC2D, বা QR ছবি ছাড়ুন',
  dropOverlaySubtitle: 'স্বয়ংক্রিয়ভাবে শনাক্ত ও ডিকোড করতে যেখানে খুশি ছেড়ে দিন।',

  decodedOutputAria: 'ডিকোড করা আউটপুট',
  decodedText: 'ডিকোড করা টেক্সট',
  verifiedZero: (algo) => `যাচাইকৃত (0 ${algo} ত্রুটি)`,
  verifiedRepaired: (count, algo) => `যাচাইকৃত (${count}টি ${algo} সংশোধিত)`,
  partialDecode: (algo) => `আংশিক ডিকোড (অসংশোধিত ${algo} ব্লক)`,
  outputRepAria: 'আউটপুট ফরম্যাট',
  tabText: 'টেক্সট',
  tabHex: 'হেক্স',
  tabBinary: 'বাইনারি',
  copy: 'কপি',
  copied: 'কপি হয়েছে',
  save: 'সংরক্ষণ',
  downloadAria: 'ডিকোড করা টেক্সট ডাউনলোড করুন',
  couldNotDecodeSymbol: 'সিম্বল ডিকোড করা যায়নি',
  emptyOutputPrompt:
    'ডিকোড করা টেক্সট দেখতে একটি HCC2D, JAB Code, বা QR ছবি খুলুন, ছাড়ুন, পেস্ট করুন বা স্ক্যান করুন।',
  metaVersion: (v) => `ভার্সন ${v}`,
  metaDataGrid: (inner) => `(${inner}×${inner} ডেটা গ্রিড)`,
  metaMask: (m) => `মাস্ক ${m}`,
  metaBytes: (n) => `${n} বাইট`,

  captionOriginal: 'মূল ছবির প্রিভিউ',
  captionGrid: 'শনাক্তকৃত ম্যাট্রিক্স গ্রিড ও ফাইন্ডার কেন্দ্র',
  captionCpp: 'কালার প্যালেট প্যাটার্ন ক্যালিব্রেশন বর্ডার',
  captionJabMeta: 'এমবেডেড প্যালেট ও মেটাডেটা মডিউল',
  captionReconstructed: 'শ্রেণিবদ্ধ ডিজিটাল মডিউল ম্যাট্রিক্স',
  captionPlane0: 'আনমাস্কড বিট প্লেন 0 (MSB)',
  captionPlane1: 'আনমাস্কড বিট প্লেন 1',
  captionPlane2: 'আনমাস্কড বিট প্লেন 2 (LSB)',
  zoomOutAria: 'জুম আউট',
  zoomInAria: 'জুম ইন',
  resetZoomAria: 'জুম রিসেট',
  decodingMatrix: 'সিম্বল ম্যাট্রিক্স ডিকোড হচ্ছে…',
  emptyCanvasTitle: 'এখানে HCC2D, JAB Code, বা QR ছবি ছাড়ুন',
  emptyCanvasSubtitle: 'PNG, JPG, WebP ফাইল অথবা ক্লিপবোর্ড থেকে পেস্ট করা ছবি সমর্থিত।',
  chooseImageFile: 'ছবি নির্বাচন করুন',
  probeClass: 'শ্রেণি',
  probePaletteMeta: 'প্যালেট / মেটাডেটা',
  probeCppBorder: 'CPP বর্ডার',
  probeFunctionPattern: 'ফাংশন প্যাটার্ন',
  probeQuietSeparator: 'কোয়ায়েট / সেপারেটর',
  probeMaskBits: (mask, bits) => `মাস্ক ${mask} · বিট ${bits}`,
  canvasErrorHint:
    'এই ছবির ম্যাট্রিক্স স্থানাঙ্ক পড়া যায়নি। অন্য একটি JAB Code বা HCC2D ছবি ছেড়ে আবার চেষ্টা করুন।',
  canvasHoverHint:
    'যেখানে খুশি JAB Code বা HCC2D ছবি ছাড়ুন, অথবা RGB ও বিট দেখতে মডিউলের ওপর মাউস রাখুন।',

  cameraRequesting: 'ক্যামেরার অনুমতি চাওয়া হচ্ছে…',
  cameraNotSupported: 'এই ব্রাউজারে ক্যামেরা সমর্থিত নয়।',
  cameraAlignHint: 'সিম্বলের কোণের ফাইন্ডার প্যাটার্নগুলো ফ্রেমের ভেতরে রাখুন।',
  cameraPermissionDenied: 'ক্যামেরার অনুমতি প্রত্যাখ্যাত হয়েছে।',
  cameraOpenError: (msg) => `ক্যামেরা খোলা যায়নি: ${msg}`,
  cameraScannerTitle: 'লাইভ ক্যামেরা স্ক্যানার',
  cameraCloseAria: 'ক্যামেরা স্ক্যানার বন্ধ করুন',
  cameraClose: 'বন্ধ করুন',
  cameraUnavailable: 'ক্যামেরা উপলব্ধ নয়',
  cameraReturnUpload: 'ছবি আপলোডে ফিরে যান',

  diagPaletteTitle: 'ক্যালিব্রেটেড কালার প্যালেট',
  diagPaletteJabSub: (n) => `${n}টি এমবেডেড প্যালেট ও মেটাডেটা মডিউল থেকে সংগৃহীত।`,
  diagPaletteCppSub: (n) => `${n}টি কালার প্যালেট প্যাটার্ন বর্ডার মডিউল থেকে সংগৃহীত।`,
  diagPaletteRefSub: (model) => `${model} রেফারেন্স সেন্ট্রয়েড ব্যবহৃত (CPP ক্যালিব্রেশন ছাড়া)।`,
  diagColColor: 'রঙ',
  diagColBits: 'বিট',
  diagColPalette: 'প্যালেট',
  diagColCpp: 'CPP',
  diagColDataCells: 'ডেটা সেল',
  diagLdpcTitle: 'LDPC যাচাইকরণ',
  diagRsTitle: 'Reed-Solomon যাচাইকরণ',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · মোট ${total} বাইট · ${ec} প্যারিটি বাইট · মাস্ক ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `GF(256) ইন্টারলিভড ব্লক · মোট ${total} কোডওয়ার্ড · ${ec} প্যারিটি বাইট · মাস্কিং: ${maskApp}`,
  diagColSubBlock: 'সাব-ব্লক',
  diagColBlock: 'ব্লক',
  diagColNetBits: 'নিট বিট',
  diagColData: 'ডেটা',
  diagColCheckBits: 'চেক বিট',
  diagColEc: 'EC',
  diagColParityChecks: 'প্যারিটি চেক',
  diagColZeroSyndromes: 'জিরো সিনড্রোম',
  diagColBitsFlipped: 'ফ্লিপড বিট',
  diagColRepaired: 'সংশোধিত',
  diagColResult: 'ফলাফল',
  diagValid: 'বৈধ',
  diagFailed: 'ব্যর্থ',
  diagDetectionMethod: 'শনাক্তকরণ পদ্ধতি',
  diagExactGrid: 'সঠিক মডিউল গ্রিড',
  diagHomography: 'প্রজেক্টিভ হোমোগ্রাফি',
  diagMetadataLdpc: 'মেটাডেটা LDPC',
  diagFormatBch: 'ফরম্যাট BCH দূরত্ব',
  diagVerifiedWcWr: (ecc) => `যাচাইকৃত (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} বিট ত্রুটি (কপি ${copy})`,
  diagModulePitch: 'মডিউল পিচ',
  diagColorDepth: 'কালার ডেপথ',
  diagByteCountHeader: 'বাইট কাউন্ট হেডার',
  diagColorsBpp: (colors, bpp) => `${colors}টি রঙ (${bpp} bpp)`,
  diagBitIndicator: (bits) => `${bits}-বিট নির্দেশক`,

  historyTitle: 'সাম্প্রতিক ডিকোড',
  historySubtitle: 'আপনার ব্রাউজারে স্থানীয়ভাবে সংরক্ষিত। পুনরায় দেখতে একটি এন্ট্রি নির্বাচন করুন।',
  clearHistory: 'ইতিহাস মুছুন',
  historyEmpty: 'এখনও কোনো ডিকোড রেকর্ড করা হয়নি।',
  historyEmptyPayload: '(খালি ডেটা)',
  historyRepaired: (count) => `${count}টি সংশোধিত`,

  specPaletteTitle: 'কালার প্যালেট ক্যালিব্রেশন',
  specPaletteBody:
    'HCC2D4 এবং HCC2D8 অভ্যন্তরীণ QR ম্যাট্রিক্সকে ১-মডিউল বাইরের কালার প্যালেট প্যাটার্ন বর্ডারে আবৃত করে। JAB Code (ISO/IEC 23634) আলোর পার্থক্যে নির্ভুল পাঠের জন্য এর সায়ান ও হলুদ কোণের ফাইন্ডার প্যাটার্নের পাশে ৪টি প্যালেট নমুনা যুক্ত করে।',
  specMappingTitle: 'মাল্টি-বিট মডিউল ম্যাপিং',
  specMappingBody:
    'HCC2D4 কালো, লাল, সায়ান ও সাদা ব্যবহার করে প্রতি মডিউলে ২ বিট এনকোড করে। HCC2D8 এবং ৮-রঙের JAB Code উচ্চ ক্ষমতার ডেটার জন্য প্রতি মডিউলে ৩ বিট পর্যন্ত ধারণক্ষমতা বাড়ায়।',
  specEcTitle: 'ত্রুটি সংশোধন ব্যবস্থা',
  specEcBody:
    'HCC2D ও QR ইন্টারলিভড GF(256) ব্লকগুলো Reed-Solomon ডিকোডিংয়ের মাধ্যমে যাচাই করে। JAB Code বিটস্ট্রিম ডি-ইন্টারলিভ করে এবং LDPC হার্ড-ডিসিশন ডিকোডিংয়ে মেটাডেটা ও বার্তা যাচাই করে।',

  footerClientSide: 'সম্পূর্ণ ব্রাউজারেই প্রসেস হয় (ছবি কখনো সার্ভারে পাঠানো হয় না)',
  footerSupports: 'HCC2D4, HCC2D8, JAB Code এবং QR সিম্বল সমর্থিত',
};

const hi: Translations = {
  homeAria: 'ColorDecode होम',
  navAria: 'मुख्य नेविगेशन',
  navDecode: 'डिकोड',
  navInspect: 'निरीक्षण',
  navHistory: 'इतिहास',
  navSpec: 'विवरण',
  languageAria: 'भाषा बदलें',
  languageMenuLabel: 'भाषा',
  soundMuteAria: 'बटन ध्वनि बंद करें',
  soundEnableAria: 'बटन ध्वनि चालू करें',
  soundOnTitle: 'बटन ध्वनि चालू है (बंद करने के लिए क्लिक करें)',
  soundOffTitle: 'बटन ध्वनि बंद है',
  openImage: 'छवि खोलें',
  fileInputAria: 'HCC2D, JAB Code, या QR छवि अपलोड करें',

  heroTitleBefore: 'तुरंत ',
  heroTitleAccent: 'रंगीन',
  heroTitleAfter: ' मैट्रिक्स डिकोड करें',
  heroSubtitle:
    'स्वचालित कलर पैलेट कैलिब्रेशन के साथ ब्राउज़र में ही HCC2D4, HCC2D8, JAB Code और QR प्रतीकों से टेक्स्ट निकालें।',
  sourceLabel: 'स्रोत:',

  inputSource: 'इनपुट स्रोत',
  uploadImageFile: 'छवि फ़ाइल अपलोड करें',
  dragDropHint: 'कहीं भी JAB Code या HCC2D छवि खींचकर छोड़ें',
  paste: 'पेस्ट',
  camera: 'कैमरा',
  hcc2d4Sample: 'HCC2D4 नमूना',
  jabCodeSample: 'JAB नमूना',
  noCodePrompt: 'HCC2D या JAB Code नहीं है?',
  getHcc2d: 'HCC2D प्राप्त करें',
  getJabCode: 'JAB Code प्राप्त करें',

  inspectionLayer: 'निरीक्षण परत',
  layerOriginal: 'मूल छवि',
  layerGrid: 'मैट्रिक्स ग्रिड और फाइंडर',
  layerCpp: 'CPP कैलिब्रेशन बॉर्डर',
  layerJabMeta: 'पैलेट और मेटाडेटा',
  layerReconstructed: 'वर्गीकृत मैट्रिक्स',
  layerPlane0: 'बिट प्लेन 0 (MSB)',
  layerPlane1: 'बिट प्लेन 1',
  layerPlane1Lsb: 'बिट प्लेन 1 (LSB)',
  layerPlane2: 'बिट प्लेन 2 (LSB)',

  calibration: 'कैलिब्रेशन',
  symbolMode: 'सिंबल मोड',
  modeAuto: 'स्वतः पहचानें',
  modeHcc2d4: 'HCC2D4 (4-रंग, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8-रंग, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'QR Code (2-रंग, 1 bpp)',
  jabAutoCalNote:
    'JAB Code प्रतीक अपने 4 कोनों के एम्बेडेड पैलेट स्लॉट और LDPC मेटाडेटा से स्वतः कैलिब्रेट होते हैं।',
  referencePalette: 'संदर्भ पैलेट',
  paletteAuto: 'स्वतः (स्क्रीन / प्रिंट)',
  paletteScreen: 'स्क्रीन (model1)',
  palettePrint: 'प्रिंट / CMYK (model2)',
  useCppBorder: 'CPP बॉर्डर कैलिब्रेशन उपयोग करें',
  manualBlackThreshold: 'मैनुअल ब्लैक थ्रेशहोल्ड',
  luminanceCutoff: 'चमक सीमा',
  luminanceCutoffAria: 'ब्लैक थ्रेशहोल्ड चमक सीमा',

  canvasUnavailable: 'Canvas 2D कॉन्टेक्स्ट उपलब्ध नहीं है।',
  unableToDecode: 'इस छवि को डिकोड नहीं किया जा सका।',
  couldNotLoadImage: (label) => `"${label}" छवि लोड नहीं हो सकी।`,
  dropInvalidFile: 'कृपया एक छवि फ़ाइल (PNG, JPG, WebP, GIF, या BMP) छोड़ें।',
  pasteShortcutHint: 'सीधे पेस्ट करने के लिए Ctrl+V (या Cmd+V) दबाएं।',
  noImageOnClipboard: 'क्लिपबोर्ड में कोई छवि नहीं मिली।',
  clipboardBlocked: 'क्लिपबोर्ड एक्सेस अवरुद्ध है। इसके बजाय Ctrl+V / Cmd+V दबाएं।',

  dropOverlayTitle: 'JAB Code, HCC2D, या QR छवि छोड़ें',
  dropOverlaySubtitle: 'स्वचालित रूप से पहचानने और डिकोड करने के लिए कहीं भी छोड़ दें।',

  decodedOutputAria: 'डिकोड किया गया आउटपुट',
  decodedText: 'डिकोड किया गया टेक्स्ट',
  verifiedZero: (algo) => `सत्यापित (0 ${algo} त्रुटियाँ)`,
  verifiedRepaired: (count, algo) => `सत्यापित (${count} ${algo} सुधारे गए)`,
  partialDecode: (algo) => `आंशिक डिकोड (अनसुधारे ${algo} ब्लॉक)`,
  outputRepAria: 'आउटपुट प्रारूप',
  tabText: 'टेक्स्ट',
  tabHex: 'हेक्स',
  tabBinary: 'बाइनरी',
  copy: 'कॉपी',
  copied: 'कॉपी हुआ',
  save: 'सहेजें',
  downloadAria: 'डिकोड किया गया टेक्स्ट डाउनलोड करें',
  couldNotDecodeSymbol: 'प्रतीक डिकोड नहीं हो सका',
  emptyOutputPrompt:
    'डिकोड टेक्स्ट देखने के लिए HCC2D, JAB Code, या QR छवि खोलें, छोड़ें, पेस्ट करें या स्कैन करें।',
  metaVersion: (v) => `संस्करण ${v}`,
  metaDataGrid: (inner) => `(${inner}×${inner} डेटा ग्रिड)`,
  metaMask: (m) => `मास्क ${m}`,
  metaBytes: (n) => `${n} बाइट्स`,

  captionOriginal: 'मूल छवि पूर्वावलोकन',
  captionGrid: 'पहचानी गई मैट्रिक्स ग्रिड और फाइंडर केंद्र',
  captionCpp: 'कलर पैलेट पैटर्न कैलिब्रेशन बॉर्डर',
  captionJabMeta: 'एम्बेडेड पैलेट और मेटाडेटा मॉड्यूल',
  captionReconstructed: 'वर्गीकृत डिजिटल मॉड्यूल मैट्रिक्स',
  captionPlane0: 'अनमास्क्ड बिट प्लेन 0 (MSB)',
  captionPlane1: 'अनमास्क्ड बिट प्लेन 1',
  captionPlane2: 'अनमास्क्ड बिट प्लेन 2 (LSB)',
  zoomOutAria: 'ज़ूम आउट',
  zoomInAria: 'ज़ूम इन',
  resetZoomAria: 'ज़ूम रीसेट करें',
  decodingMatrix: 'सिंबल मैट्रिक्स डिकोड हो रही है…',
  emptyCanvasTitle: 'यहाँ HCC2D, JAB Code, या QR छवि छोड़ें',
  emptyCanvasSubtitle: 'PNG, JPG, और WebP फ़ाइलें या क्लिपबोर्ड से पेस्ट की गई छवियाँ समर्थित हैं।',
  chooseImageFile: 'छवि फ़ाइल चुनें',
  probeClass: 'वर्ग',
  probePaletteMeta: 'पैलेट / मेटाडेटा',
  probeCppBorder: 'CPP बॉर्डर',
  probeFunctionPattern: 'फ़ंक्शन पैटर्न',
  probeQuietSeparator: 'क्वाइट / सेपरेटर',
  probeMaskBits: (mask, bits) => `मास्क ${mask} · बिट ${bits}`,
  canvasErrorHint:
    'इस छवि के मैट्रिक्स निर्देशांक पढ़े नहीं जा सके। पुनः प्रयास करने के लिए कोई अन्य JAB Code या HCC2D छवि छोड़ें।',
  canvasHoverHint:
    'कहीं भी JAB Code या HCC2D छवि छोड़ें, या RGB व बिट्स देखने के लिए किसी मॉड्यूल पर होवर करें।',

  cameraRequesting: 'कैमरा अनुमति माँगी जा रही है…',
  cameraNotSupported: 'इस ब्राउज़र में कैमरा कैप्चर समर्थित नहीं है।',
  cameraAlignHint: 'प्रतीक के कोनों के फाइंडर पैटर्न को फ़्रेम के भीतर रखें।',
  cameraPermissionDenied: 'कैमरा अनुमति अस्वीकार कर दी गई।',
  cameraOpenError: (msg) => `कैमरा नहीं खुल सका: ${msg}`,
  cameraScannerTitle: 'लाइव कैमरा स्कैनर',
  cameraCloseAria: 'कैमरा स्कैनर बंद करें',
  cameraClose: 'बंद करें',
  cameraUnavailable: 'कैमरा अनुपलब्ध',
  cameraReturnUpload: 'छवि अपलोड पर लौटें',

  diagPaletteTitle: 'कैलिब्रेटेड कलर पैलेट',
  diagPaletteJabSub: (n) => `${n} एम्बेडेड कोने पैलेट व मेटाडेटा मॉड्यूल से नमूना लिया गया।`,
  diagPaletteCppSub: (n) => `${n} कलर पैलेट पैटर्न बॉर्डर मॉड्यूल से नमूना लिया गया।`,
  diagPaletteRefSub: (model) => `${model} संदर्भ सेंट्रॉइड उपयोग में (बिना CPP कैलिब्रेशन)।`,
  diagColColor: 'रंग',
  diagColBits: 'बिट्स',
  diagColPalette: 'पैलेट',
  diagColCpp: 'CPP',
  diagColDataCells: 'डेटा सेल',
  diagLdpcTitle: 'LDPC सत्यापन',
  diagRsTitle: 'Reed-Solomon सत्यापन',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · कुल ${total} बाइट्स · ${ec} पैरिटी बाइट्स · मास्क ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `GF(256) इंटरलीव्ड ब्लॉक · कुल ${total} कोडवर्ड · ${ec} पैरिटी बाइट्स · मास्किंग: ${maskApp}`,
  diagColSubBlock: 'सब-ब्लॉक',
  diagColBlock: 'ब्लॉक',
  diagColNetBits: 'नेट बिट्स',
  diagColData: 'डेटा',
  diagColCheckBits: 'चेक बिट्स',
  diagColEc: 'EC',
  diagColParityChecks: 'पैरिटी जाँच',
  diagColZeroSyndromes: 'शून्य सिंड्रोम',
  diagColBitsFlipped: 'फ़्लिप बिट्स',
  diagColRepaired: 'सुधारे गए',
  diagColResult: 'परिणाम',
  diagValid: 'वैध',
  diagFailed: 'विफल',
  diagDetectionMethod: 'पहचान विधि',
  diagExactGrid: 'सटीक मॉड्यूल ग्रिड',
  diagHomography: 'प्रोजेक्टिव होमोग्राफ़ी',
  diagMetadataLdpc: 'मेटाडेटा LDPC',
  diagFormatBch: 'फ़ॉर्मेट BCH दूरी',
  diagVerifiedWcWr: (ecc) => `सत्यापित (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} बिट त्रुटियाँ (कॉपी ${copy})`,
  diagModulePitch: 'मॉड्यूल पिच',
  diagColorDepth: 'कलर डेप्थ',
  diagByteCountHeader: 'बाइट काउंट हेडर',
  diagColorsBpp: (colors, bpp) => `${colors} रंग (${bpp} bpp)`,
  diagBitIndicator: (bits) => `${bits}-बिट संकेतक`,

  historyTitle: 'हाल के डिकोड',
  historySubtitle: 'आपके ब्राउज़र में स्थानीय रूप से सहेजे गए। आउटपुट वापस लाने के लिए किसी प्रविष्टि को चुनें।',
  clearHistory: 'इतिहास साफ़ करें',
  historyEmpty: 'अभी तक कोई डिकोड सहेजा नहीं गया है।',
  historyEmptyPayload: '(खाली डेटा)',
  historyRepaired: (count) => `${count} सुधारे गए`,

  specPaletteTitle: 'कलर पैलेट कैलिब्रेशन',
  specPaletteBody:
    'HCC2D4 और HCC2D8 आंतरिक QR मैट्रिक्स को 1-मॉड्यूल बाहरी कलर पैलेट पैटर्न बॉर्डर में लपेटते हैं। JAB Code (ISO/IEC 23634) बेहतर रोशनी सहनशीलता के लिए अपने स्यान और पीले कोने फाइंडर पैटर्न के चारों ओर 4 पैलेट नमूने जोड़ता है।',
  specMappingTitle: 'मल्टी-बिट मॉड्यूल मैपिंग',
  specMappingBody:
    'HCC2D4 काले, लाल, स्यान और सफ़ेद रंगों का उपयोग करके प्रति मॉड्यूल 2 बिट एन्कोड करता है। HCC2D8 और 8-रंग के JAB Code उच्च क्षमता वाले डेटा के लिए इसे 3 बिट प्रति मॉड्यूल तक बढ़ाते हैं।',
  specEcTitle: 'त्रुटि सुधार प्रणालियाँ',
  specEcBody:
    'HCC2D और QR इंटरलीव्ड GF(256) ब्लॉक को Reed-Solomon डिकोडिंग से सत्यापित करते हैं। JAB Code अपनी बिटस्ट्रीम को डी-इंटरलीव करता है और LDPC हार्ड-डिसिज़न डिकोडिंग से मेटाडेटा व संदेश सत्यापित करता है।',

  footerClientSide: 'पूरी तरह ब्राउज़र में प्रोसेसिंग (छवियाँ कभी सर्वर पर नहीं जातीं)',
  footerSupports: 'HCC2D4, HCC2D8, JAB Code और QR प्रतीक समर्थित',
};

const es: Translations = {
  homeAria: 'Inicio de ColorDecode',
  navAria: 'Navegación principal',
  navDecode: 'Decodificar',
  navInspect: 'Inspeccionar',
  navHistory: 'Historial',
  navSpec: 'Especificación',
  languageAria: 'Cambiar idioma',
  languageMenuLabel: 'Idioma',
  soundMuteAria: 'Silenciar sonidos de botones',
  soundEnableAria: 'Activar sonidos de botones',
  soundOnTitle: 'Sonidos activados (clic para silenciar)',
  soundOffTitle: 'Sonidos silenciados',
  openImage: 'Abrir imagen',
  fileInputAria: 'Subir imagen HCC2D, JAB Code o QR',

  heroTitleBefore: 'Decodifica Matrices de ',
  heroTitleAccent: 'Color',
  heroTitleAfter: ' al Instante',
  heroSubtitle:
    'Extrae texto de símbolos HCC2D4, HCC2D8, JAB Code y QR de forma local con calibración automática de paleta.',
  sourceLabel: 'Fuente:',

  inputSource: 'Fuente de entrada',
  uploadImageFile: 'Subir archivo de imagen',
  dragDropHint: 'Arrastra y suelta una imagen JAB Code o HCC2D en cualquier lugar',
  paste: 'Pegar',
  camera: 'Cámara',
  hcc2d4Sample: 'Muestra HCC2D4',
  jabCodeSample: 'Muestra JAB',
  noCodePrompt: '¿No tienes HCC2D o JAB Code?',
  getHcc2d: 'Obtener HCC2D',
  getJabCode: 'Obtener JAB Code',

  inspectionLayer: 'Capa de inspección',
  layerOriginal: 'Imagen original',
  layerGrid: 'Cuadrícula y marcadores',
  layerCpp: 'Borde de calibración CPP',
  layerJabMeta: 'Paleta y metadatos',
  layerReconstructed: 'Matriz clasificada',
  layerPlane0: 'Plano de bits 0 (MSB)',
  layerPlane1: 'Plano de bits 1',
  layerPlane1Lsb: 'Plano de bits 1 (LSB)',
  layerPlane2: 'Plano de bits 2 (LSB)',

  calibration: 'Calibración',
  symbolMode: 'Modo de símbolo',
  modeAuto: 'Detección automática',
  modeHcc2d4: 'HCC2D4 (4 colores, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8 colores, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'Código QR (2 colores, 1 bpp)',
  jabAutoCalNote:
    'Los símbolos JAB Code se calibran automáticamente a partir de sus 4 ranuras de paleta en las esquinas y metadatos LDPC.',
  referencePalette: 'Paleta de referencia',
  paletteAuto: 'Auto (Pantalla / Impresión)',
  paletteScreen: 'Pantalla (model1)',
  palettePrint: 'Impresión / CMYK (model2)',
  useCppBorder: 'Usar calibración de borde CPP',
  manualBlackThreshold: 'Umbral manual de negro',
  luminanceCutoff: 'Corte de luminancia',
  luminanceCutoffAria: 'Corte de luminancia del umbral de negro',

  canvasUnavailable: 'El contexto Canvas 2D no está disponible.',
  unableToDecode: 'No se pudo decodificar esta imagen.',
  couldNotLoadImage: (label) => `No se pudo cargar la imagen "${label}".`,
  dropInvalidFile: 'Suelta un archivo de imagen (PNG, JPG, WebP, GIF o BMP).',
  pasteShortcutHint: 'Usa Ctrl+V (o Cmd+V) para pegar una imagen directamente en esta página.',
  noImageOnClipboard: 'No se encontró ninguna imagen en el portapapeles.',
  clipboardBlocked: 'Acceso al portapapeles bloqueado. Prueba presionar Ctrl+V / Cmd+V.',

  dropOverlayTitle: 'Suelta imagen JAB Code, HCC2D o QR',
  dropOverlaySubtitle:
    'Suéltala en cualquier lugar para detectar y decodificar localmente en tu navegador.',

  decodedOutputAria: 'Salida decodificada',
  decodedText: 'Texto decodificado',
  verifiedZero: (algo) => `Verificado (0 errores ${algo})`,
  verifiedRepaired: (count, algo) => `Verificado (${count} reparados con ${algo})`,
  partialDecode: (algo) => `Decodificación parcial (bloques ${algo} sin corregir)`,
  outputRepAria: 'Representación de salida',
  tabText: 'Texto',
  tabHex: 'Hex',
  tabBinary: 'Binario',
  copy: 'Copiar',
  copied: 'Copiado',
  save: 'Guardar',
  downloadAria: 'Descargar texto decodificado',
  couldNotDecodeSymbol: 'No se pudo decodificar el símbolo',
  emptyOutputPrompt:
    'Abre, suelta, pega o escanea una imagen HCC2D, JAB Code o QR para ver el texto aquí.',
  metaVersion: (v) => `Versión ${v}`,
  metaDataGrid: (inner) => `(${inner}×${inner} cuadrícula de datos)`,
  metaMask: (m) => `Máscara ${m}`,
  metaBytes: (n) => `${n} bytes`,

  captionOriginal: 'Vista previa de imagen fuente',
  captionGrid: 'Cuadrícula detectada y centros de marcadores',
  captionCpp: 'Borde de calibración de paleta CPP',
  captionJabMeta: 'Módulos de paleta y metadatos integrados',
  captionReconstructed: 'Matriz digital de módulos clasificada',
  captionPlane0: 'Plano de bits desenmascarado 0 (MSB)',
  captionPlane1: 'Plano de bits desenmascarado 1',
  captionPlane2: 'Plano de bits desenmascarado 2 (LSB)',
  zoomOutAria: 'Alejar',
  zoomInAria: 'Acercar',
  resetZoomAria: 'Restablecer zoom',
  decodingMatrix: 'Decodificando matriz del símbolo…',
  emptyCanvasTitle: 'Suelta aquí una imagen HCC2D, JAB Code o QR',
  emptyCanvasSubtitle:
    'Admite archivos PNG, JPG y WebP o imágenes pegadas desde el portapapeles.',
  chooseImageFile: 'Elegir archivo de imagen',
  probeClass: 'Clase',
  probePaletteMeta: 'Paleta / Metadatos',
  probeCppBorder: 'Borde CPP',
  probeFunctionPattern: 'Patrón de función',
  probeQuietSeparator: 'Margen / Separador',
  probeMaskBits: (mask, bits) => `Máscara ${mask} · Bits ${bits}`,
  canvasErrorHint:
    'No se pudieron leer las coordenadas de la matriz. Suelta otra imagen JAB Code o HCC2D para reintentar.',
  canvasHoverHint:
    'Suelta una imagen JAB Code o HCC2D en cualquier lugar, o pasa el cursor sobre un módulo para ver RGB y bits.',

  cameraRequesting: 'Solicitando acceso a la cámara…',
  cameraNotSupported: 'La captura de cámara no es compatible con este navegador.',
  cameraAlignHint: 'Alinea los marcadores de esquina del símbolo dentro del marco.',
  cameraPermissionDenied: 'Permiso de cámara denegado.',
  cameraOpenError: (msg) => `No se pudo abrir la cámara: ${msg}`,
  cameraScannerTitle: 'Escáner de cámara en vivo',
  cameraCloseAria: 'Cerrar escáner de cámara',
  cameraClose: 'Cerrar',
  cameraUnavailable: 'Cámara no disponible',
  cameraReturnUpload: 'Volver a subir imagen',

  diagPaletteTitle: 'Paleta de colores calibrada',
  diagPaletteJabSub: (n) => `Muestreado de ${n} módulos integrados de paleta y metadatos.`,
  diagPaletteCppSub: (n) => `Muestreado de ${n} módulos del borde de patrón de paleta CPP.`,
  diagPaletteRefSub: (model) =>
    `Usando centroides de referencia ${model} (sin calibración CPP aplicada).`,
  diagColColor: 'Color',
  diagColBits: 'Bits',
  diagColPalette: 'Paleta',
  diagColCpp: 'CPP',
  diagColDataCells: 'Celdas',
  diagLdpcTitle: 'Verificación LDPC',
  diagRsTitle: 'Verificación Reed-Solomon',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · ${total} bytes totales · ${ec} bytes paridad · Máscara ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `Bloques GF(256) intercalados · ${total} palabras código · ${ec} bytes paridad · Máscara: ${maskApp}`,
  diagColSubBlock: 'Subbloque',
  diagColBlock: 'Bloque',
  diagColNetBits: 'Bits netos',
  diagColData: 'Datos',
  diagColCheckBits: 'Verificación',
  diagColEc: 'EC',
  diagColParityChecks: 'Comprobaciones',
  diagColZeroSyndromes: 'Síndromes cero',
  diagColBitsFlipped: 'Bits invertidos',
  diagColRepaired: 'Reparados',
  diagColResult: 'Resultado',
  diagValid: 'Válido',
  diagFailed: 'Falló',
  diagDetectionMethod: 'Método de detección',
  diagExactGrid: 'Cuadrícula exacta',
  diagHomography: 'Homografía proyectiva',
  diagMetadataLdpc: 'Metadatos LDPC',
  diagFormatBch: 'Distancia BCH de formato',
  diagVerifiedWcWr: (ecc) => `Verificado (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} errores de bit (Copia ${copy})`,
  diagModulePitch: 'Paso de módulo',
  diagColorDepth: 'Profundidad de color',
  diagByteCountHeader: 'Encabezado de longitud',
  diagColorsBpp: (colors, bpp) => `${colors} colores (${bpp} bpp)`,
  diagBitIndicator: (bits) => `indicador de ${bits} bits`,

  historyTitle: 'Decodificaciones recientes',
  historySubtitle:
    'Guardadas localmente en tu navegador. Selecciona una entrada para restaurar su salida.',
  clearHistory: 'Borrar historial',
  historyEmpty: 'Aún no hay decodificaciones registradas.',
  historyEmptyPayload: '(contenido vacío)',
  historyRepaired: (count) => `${count} reparados`,

  specPaletteTitle: 'Calibración de paleta de color',
  specPaletteBody:
    'HCC2D4 y HCC2D8 envuelven la matriz QR interna en un borde exterior CPP de 1 módulo. JAB Code (ISO/IEC 23634) integra 4 muestras redundantes de paleta junto a sus marcadores cian y amarillo para una lectura invariante a la luz.',
  specMappingTitle: 'Mapeo multibit por módulo',
  specMappingBody:
    'HCC2D4 codifica 2 bits por módulo usando negro, rojo, cian y blanco. HCC2D8 y los códigos JAB de 8 colores amplían la densidad a 3 bits por módulo con paletas, máscaras y órdenes de escaneo propios.',
  specEcTitle: 'Sistemas de corrección de errores',
  specEcBody:
    'HCC2D y QR verifican bloques GF(256) intercalados mediante decodificación Reed-Solomon. JAB Code desintercala el flujo de bits y valida metadatos y mensajes con decodificación LDPC de decisión dura.',

  footerClientSide: 'Procesamiento local (las imágenes nunca salen de tu navegador)',
  footerSupports: 'Compatible con HCC2D4, HCC2D8, JAB Code y QR',
};

const fr: Translations = {
  homeAria: 'Accueil ColorDecode',
  navAria: 'Navigation principale',
  navDecode: 'Décoder',
  navInspect: 'Inspecter',
  navHistory: 'Historique',
  navSpec: 'Spécification',
  languageAria: 'Changer de langue',
  languageMenuLabel: 'Langue',
  soundMuteAria: 'Couper les sons des boutons',
  soundEnableAria: 'Activer les sons des boutons',
  soundOnTitle: 'Sons activés (cliquer pour couper)',
  soundOffTitle: 'Sons coupés',
  openImage: 'Ouvrir une image',
  fileInputAria: 'Importer une image HCC2D, JAB Code ou QR',

  heroTitleBefore: 'Décodez des Matrices de ',
  heroTitleAccent: 'Couleur',
  heroTitleAfter: ' Instantanément',
  heroSubtitle:
    'Extrayez du texte à partir de symboles HCC2D4, HCC2D8, JAB Code et QR localement avec calibrage automatique de la palette.',
  sourceLabel: 'Source :',

  inputSource: 'Source d’entrée',
  uploadImageFile: 'Importer une image',
  dragDropHint: 'Glissez-déposez une image JAB Code ou HCC2D n’importe où',
  paste: 'Coller',
  camera: 'Caméra',
  hcc2d4Sample: 'Exemple HCC2D4',
  jabCodeSample: 'Exemple JAB',
  noCodePrompt: 'Pas de HCC2D ni de JAB Code ?',
  getHcc2d: 'Obtenir HCC2D',
  getJabCode: 'Obtenir JAB Code',

  inspectionLayer: 'Calque d’inspection',
  layerOriginal: 'Image originale',
  layerGrid: 'Grille et repères',
  layerCpp: 'Bordure de calibrage CPP',
  layerJabMeta: 'Palette et métadonnées',
  layerReconstructed: 'Matrice classifiée',
  layerPlane0: 'Plan de bits 0 (MSB)',
  layerPlane1: 'Plan de bits 1',
  layerPlane1Lsb: 'Plan de bits 1 (LSB)',
  layerPlane2: 'Plan de bits 2 (LSB)',

  calibration: 'Calibrage',
  symbolMode: 'Mode de symbole',
  modeAuto: 'Détection automatique',
  modeHcc2d4: 'HCC2D4 (4 couleurs, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8 couleurs, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'Code QR (2 couleurs, 1 bpp)',
  jabAutoCalNote:
    'Les symboles JAB Code se calibrent automatiquement grâce à leurs 4 emplacements de palette intégrés dans les coins et aux métadonnées LDPC.',
  referencePalette: 'Palette de référence',
  paletteAuto: 'Auto (Écran / Impression)',
  paletteScreen: 'Écran (model1)',
  palettePrint: 'Impression / CMJN (model2)',
  useCppBorder: 'Utiliser le calibrage de bordure CPP',
  manualBlackThreshold: 'Seuil manuel du noir',
  luminanceCutoff: 'Seuil de luminance',
  luminanceCutoffAria: 'Seuil de luminance du noir',

  canvasUnavailable: 'Le contexte Canvas 2D n’est pas disponible.',
  unableToDecode: 'Impossible de décoder cette image.',
  couldNotLoadImage: (label) => `Impossible de charger l’image « ${label} ».`,
  dropInvalidFile: 'Veuillez déposer un fichier image (PNG, JPG, WebP, GIF ou BMP).',
  pasteShortcutHint: 'Utilisez Ctrl+V (ou Cmd+V) pour coller une image directement sur cette page.',
  noImageOnClipboard: 'Aucune image trouvée dans le presse-papiers.',
  clipboardBlocked: 'Accès au presse-papiers bloqué. Essayez Ctrl+V / Cmd+V.',

  dropOverlayTitle: 'Déposez une image JAB Code, HCC2D ou QR',
  dropOverlaySubtitle:
    'Relâchez n’importe où pour détecter et décoder automatiquement dans votre navigateur.',

  decodedOutputAria: 'Sortie décodée',
  decodedText: 'Texte décodé',
  verifiedZero: (algo) => `Vérifié (0 erreur ${algo})`,
  verifiedRepaired: (count, algo) => `Vérifié (${count} réparés par ${algo})`,
  partialDecode: (algo) => `Décodage partiel (blocs ${algo} non corrigés)`,
  outputRepAria: 'Représentation de sortie',
  tabText: 'Texte',
  tabHex: 'Hex',
  tabBinary: 'Binaire',
  copy: 'Copier',
  copied: 'Copié',
  save: 'Enregistrer',
  downloadAria: 'Télécharger le texte décodé',
  couldNotDecodeSymbol: 'Impossible de décoder le symbole',
  emptyOutputPrompt:
    'Ouvrez, déposez, collez ou scannez une image HCC2D, JAB Code ou QR pour afficher son texte ici.',
  metaVersion: (v) => `Version ${v}`,
  metaDataGrid: (inner) => `(grille ${inner}×${inner})`,
  metaMask: (m) => `Masque ${m}`,
  metaBytes: (n) => `${n} octets`,

  captionOriginal: 'Aperçu de l’image source',
  captionGrid: 'Grille matricielle et centres des repères',
  captionCpp: 'Bordure de calibrage de la palette CPP',
  captionJabMeta: 'Modules de palette et métadonnées intégrés',
  captionReconstructed: 'Matrice numérique classifiée',
  captionPlane0: 'Plan de bits démasqué 0 (MSB)',
  captionPlane1: 'Plan de bits démasqué 1',
  captionPlane2: 'Plan de bits démasqué 2 (LSB)',
  zoomOutAria: 'Zoom arrière',
  zoomInAria: 'Zoom avant',
  resetZoomAria: 'Réinitialiser le zoom',
  decodingMatrix: 'Décodage de la matrice…',
  emptyCanvasTitle: 'Déposez ici une image HCC2D, JAB Code ou QR',
  emptyCanvasSubtitle:
    'Prend en charge les fichiers PNG, JPG et WebP ou les images collées depuis le presse-papiers.',
  chooseImageFile: 'Choisir une image',
  probeClass: 'Classe',
  probePaletteMeta: 'Palette / Métadonnées',
  probeCppBorder: 'Bordure CPP',
  probeFunctionPattern: 'Motif de fonction',
  probeQuietSeparator: 'Zone calme / Séparateur',
  probeMaskBits: (mask, bits) => `Masque ${mask} · Bits ${bits}`,
  canvasErrorHint:
    'Impossible de lire les coordonnées de la matrice. Déposez une autre image JAB Code ou HCC2D pour réessayer.',
  canvasHoverHint:
    'Déposez une image JAB Code ou HCC2D n’importe où, ou survolez un module pour voir son RGB et ses bits.',

  cameraRequesting: 'Demande d’accès à la caméra…',
  cameraNotSupported: 'La capture caméra n’est pas prise en charge par ce navigateur.',
  cameraAlignHint: 'Alignez les repères d’angle du symbole à l’intérieur du cadre.',
  cameraPermissionDenied: 'Autorisation de la caméra refusée.',
  cameraOpenError: (msg) => `Impossible d’ouvrir la caméra : ${msg}`,
  cameraScannerTitle: 'Scanner caméra en direct',
  cameraCloseAria: 'Fermer le scanner caméra',
  cameraClose: 'Fermer',
  cameraUnavailable: 'Caméra indisponible',
  cameraReturnUpload: 'Retour à l’import d’image',

  diagPaletteTitle: 'Palette de couleurs calibrée',
  diagPaletteJabSub: (n) => `Échantillonnée sur ${n} modules de palette et métadonnées intégrés.`,
  diagPaletteCppSub: (n) => `Échantillonnée sur ${n} modules de la bordure de calibrage CPP.`,
  diagPaletteRefSub: (model) =>
    `Utilisation des centroïdes de référence ${model} (sans calibrage CPP).`,
  diagColColor: 'Couleur',
  diagColBits: 'Bits',
  diagColPalette: 'Palette',
  diagColCpp: 'CPP',
  diagColDataCells: 'Cellules',
  diagLdpcTitle: 'Vérification LDPC',
  diagRsTitle: 'Vérification Reed-Solomon',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · ${total} octets au total · ${ec} octets de parité · Masque ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `Blocs GF(256) entrelacés · ${total} mots de code · ${ec} octets de parité · Masquage : ${maskApp}`,
  diagColSubBlock: 'Sous-bloc',
  diagColBlock: 'Bloc',
  diagColNetBits: 'Bits nets',
  diagColData: 'Données',
  diagColCheckBits: 'Bits contrôle',
  diagColEc: 'EC',
  diagColParityChecks: 'Contrôles parité',
  diagColZeroSyndromes: 'Syndromes nuls',
  diagColBitsFlipped: 'Bits inversés',
  diagColRepaired: 'Réparés',
  diagColResult: 'Résultat',
  diagValid: 'Valide',
  diagFailed: 'Échec',
  diagDetectionMethod: 'Méthode de détection',
  diagExactGrid: 'Grille exacte',
  diagHomography: 'Homographie projective',
  diagMetadataLdpc: 'Métadonnées LDPC',
  diagFormatBch: 'Distance BCH format',
  diagVerifiedWcWr: (ecc) => `Vérifié (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} erreurs de bit (Copie ${copy})`,
  diagModulePitch: 'Pas de module',
  diagColorDepth: 'Profondeur couleur',
  diagByteCountHeader: 'En-tête de longueur',
  diagColorsBpp: (colors, bpp) => `${colors} couleurs (${bpp} bpp)`,
  diagBitIndicator: (bits) => `indicateur ${bits} bits`,

  historyTitle: 'Décodages récents',
  historySubtitle:
    'Stockés localement dans votre navigateur. Sélectionnez une entrée pour restaurer sa sortie.',
  clearHistory: 'Effacer l’historique',
  historyEmpty: 'Aucun décodage enregistré pour le moment.',
  historyEmptyPayload: '(charge utile vide)',
  historyRepaired: (count) => `${count} réparés`,

  specPaletteTitle: 'Calibrage de la palette',
  specPaletteBody:
    'HCC2D4 et HCC2D8 entourent la matrice QR interne d’une bordure CPP d’un module. JAB Code (ISO/IEC 23634) intègre 4 échantillons de palette redondants près de ses repères cyan et jaune pour résister aux variations d’éclairage.',
  specMappingTitle: 'Mappage multi-bits',
  specMappingBody:
    'HCC2D4 encode 2 bits par module avec le noir, le rouge, le cyan et le blanc. HCC2D8 et les codes JAB 8 couleurs portent la densité à 3 bits par module avec leurs propres palettes, masques et ordres de lecture.',
  specEcTitle: 'Correction d’erreurs',
  specEcBody:
    'HCC2D et QR vérifient les blocs GF(256) entrelacés via Reed-Solomon. JAB Code désentrelace le flux de bits et valide les métadonnées et le message par décodage LDPC à décision dure.',

  footerClientSide: 'Traitement local (les images ne quittent jamais votre navigateur)',
  footerSupports: 'Compatible avec HCC2D4, HCC2D8, JAB Code et QR',
};

const it: Translations = {
  homeAria: 'Home ColorDecode',
  navAria: 'Navigazione principale',
  navDecode: 'Decodifica',
  navInspect: 'Ispeziona',
  navHistory: 'Cronologia',
  navSpec: 'Specifiche',
  languageAria: 'Cambia lingua',
  languageMenuLabel: 'Lingua',
  soundMuteAria: 'Disattiva i suoni dei pulsanti',
  soundEnableAria: 'Attiva i suoni dei pulsanti',
  soundOnTitle: 'Suoni attivi (clic per disattivare)',
  soundOffTitle: 'Suoni disattivati',
  openImage: 'Apri immagine',
  fileInputAria: 'Carica immagine HCC2D, JAB Code o QR',

  heroTitleBefore: 'Decodifica Matrici a ',
  heroTitleAccent: 'Colori',
  heroTitleAfter: ' all’Istante',
  heroSubtitle:
    'Estrai testo da simboli HCC2D4, HCC2D8, JAB Code e QR localmente con calibrazione automatica della tavolozza.',
  sourceLabel: 'Sorgente:',

  inputSource: 'Sorgente di input',
  uploadImageFile: 'Carica file immagine',
  dragDropHint: 'Trascina e rilascia un’immagine JAB Code o HCC2D ovunque',
  paste: 'Incolla',
  camera: 'Fotocamera',
  hcc2d4Sample: 'Esempio HCC2D4',
  jabCodeSample: 'Esempio JAB',
  noCodePrompt: 'Non hai HCC2D o JAB Code?',
  getHcc2d: 'Ottieni HCC2D',
  getJabCode: 'Ottieni JAB Code',

  inspectionLayer: 'Livello di ispezione',
  layerOriginal: 'Immagine originale',
  layerGrid: 'Griglia e marcatori',
  layerCpp: 'Bordo calibrazione CPP',
  layerJabMeta: 'Tavolozza e metadati',
  layerReconstructed: 'Matrice classificata',
  layerPlane0: 'Piano di bit 0 (MSB)',
  layerPlane1: 'Piano di bit 1',
  layerPlane1Lsb: 'Piano di bit 1 (LSB)',
  layerPlane2: 'Piano di bit 2 (LSB)',

  calibration: 'Calibrazione',
  symbolMode: 'Modalità simbolo',
  modeAuto: 'Rilevamento automatico',
  modeHcc2d4: 'HCC2D4 (4 colori, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8 colori, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'Codice QR (2 colori, 1 bpp)',
  jabAutoCalNote:
    'I simboli JAB Code si calibrano automaticamente tramite i 4 slot di tavolozza negli angoli e i metadati LDPC.',
  referencePalette: 'Tavolozza di riferimento',
  paletteAuto: 'Auto (Schermo / Stampa)',
  paletteScreen: 'Schermo (model1)',
  palettePrint: 'Stampa / CMYK (model2)',
  useCppBorder: 'Usa calibrazione bordo CPP',
  manualBlackThreshold: 'Soglia nero manuale',
  luminanceCutoff: 'Soglia di luminanza',
  luminanceCutoffAria: 'Soglia di luminanza del nero',

  canvasUnavailable: 'Contesto Canvas 2D non disponibile.',
  unableToDecode: 'Impossibile decodificare questa immagine.',
  couldNotLoadImage: (label) => `Impossibile caricare l’immagine "${label}".`,
  dropInvalidFile: 'Rilascia un file immagine (PNG, JPG, WebP, GIF o BMP).',
  pasteShortcutHint: 'Usa Ctrl+V (o Cmd+V) per incollare un’immagine direttamente in questa pagina.',
  noImageOnClipboard: 'Nessuna immagine trovata negli appunti.',
  clipboardBlocked: 'Accesso agli appunti bloccato. Prova a premere Ctrl+V / Cmd+V.',

  dropOverlayTitle: 'Rilascia immagine JAB Code, HCC2D o QR',
  dropOverlaySubtitle:
    'Rilascia ovunque per rilevare e decodificare localmente nel browser.',

  decodedOutputAria: 'Output decodificato',
  decodedText: 'Testo decodificato',
  verifiedZero: (algo) => `Verificato (0 errori ${algo})`,
  verifiedRepaired: (count, algo) => `Verificato (${count} riparati con ${algo})`,
  partialDecode: (algo) => `Decodifica parziale (blocchi ${algo} non corretti)`,
  outputRepAria: 'Rappresentazione output',
  tabText: 'Testo',
  tabHex: 'Hex',
  tabBinary: 'Binario',
  copy: 'Copia',
  copied: 'Copiato',
  save: 'Salva',
  downloadAria: 'Scarica testo decodificato',
  couldNotDecodeSymbol: 'Impossibile decodificare il simbolo',
  emptyOutputPrompt:
    'Apri, trascina, incolla o scansiona un’immagine HCC2D, JAB Code o QR per visualizzare il testo qui.',
  metaVersion: (v) => `Versione ${v}`,
  metaDataGrid: (inner) => `(griglia ${inner}×${inner})`,
  metaMask: (m) => `Maschera ${m}`,
  metaBytes: (n) => `${n} byte`,

  captionOriginal: 'Anteprima immagine sorgente',
  captionGrid: 'Griglia rilevata e centri marcatori',
  captionCpp: 'Bordo calibrazione tavolozza CPP',
  captionJabMeta: 'Moduli tavolozza e metadati integrati',
  captionReconstructed: 'Matrice digitale classificata',
  captionPlane0: 'Piano di bit smascherato 0 (MSB)',
  captionPlane1: 'Piano di bit smascherato 1',
  captionPlane2: 'Piano di bit smascherato 2 (LSB)',
  zoomOutAria: 'Riduci zoom',
  zoomInAria: 'Aumenta zoom',
  resetZoomAria: 'Reimposta zoom',
  decodingMatrix: 'Decodifica della matrice…',
  emptyCanvasTitle: 'Rilascia qui un’immagine HCC2D, JAB Code o QR',
  emptyCanvasSubtitle:
    'Supporta file PNG, JPG e WebP o immagini incollate dagli appunti.',
  chooseImageFile: 'Scegli file immagine',
  probeClass: 'Classe',
  probePaletteMeta: 'Tavolozza / Metadati',
  probeCppBorder: 'Bordo CPP',
  probeFunctionPattern: 'Pattern di funzione',
  probeQuietSeparator: 'Margine / Separatore',
  probeMaskBits: (mask, bits) => `Maschera ${mask} · Bit ${bits}`,
  canvasErrorHint:
    'Impossibile leggere le coordinate della matrice. Rilascia un’altra immagine JAB Code o HCC2D per riprovare.',
  canvasHoverHint:
    'Rilascia un’immagine JAB Code o HCC2D ovunque, o passa il cursore su un modulo per vedere RGB e bit.',

  cameraRequesting: 'Richiesta accesso alla fotocamera…',
  cameraNotSupported: 'La fotocamera non è supportata in questo browser.',
  cameraAlignHint: 'Allinea i marcatori d’angolo del simbolo all’interno del riquadro.',
  cameraPermissionDenied: 'Autorizzazione fotocamera negata.',
  cameraOpenError: (msg) => `Impossibile aprire la fotocamera: ${msg}`,
  cameraScannerTitle: 'Scanner fotocamera live',
  cameraCloseAria: 'Chiudi scanner fotocamera',
  cameraClose: 'Chiudi',
  cameraUnavailable: 'Fotocamera non disponibile',
  cameraReturnUpload: 'Torna al caricamento',

  diagPaletteTitle: 'Tavolozza colori calibrata',
  diagPaletteJabSub: (n) => `Campionata da ${n} moduli di tavolozza e metadati integrati.`,
  diagPaletteCppSub: (n) => `Campionata da ${n} moduli del bordo CPP.`,
  diagPaletteRefSub: (model) =>
    `Uso dei centroidi di riferimento ${model} (calibrazione CPP non applicata).`,
  diagColColor: 'Colore',
  diagColBits: 'Bit',
  diagColPalette: 'Tavolozza',
  diagColCpp: 'CPP',
  diagColDataCells: 'Celle dati',
  diagLdpcTitle: 'Verifica LDPC',
  diagRsTitle: 'Verifica Reed-Solomon',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · ${total} byte totali · ${ec} byte parità · Maschera ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `Blocchi GF(256) interlacciati · ${total} codeword · ${ec} byte parità · Mascheratura: ${maskApp}`,
  diagColSubBlock: 'Sottoblocco',
  diagColBlock: 'Blocco',
  diagColNetBits: 'Bit netti',
  diagColData: 'Dati',
  diagColCheckBits: 'Bit controllo',
  diagColEc: 'EC',
  diagColParityChecks: 'Controlli parità',
  diagColZeroSyndromes: 'Sindromi zero',
  diagColBitsFlipped: 'Bit invertiti',
  diagColRepaired: 'Riparati',
  diagColResult: 'Esito',
  diagValid: 'Valido',
  diagFailed: 'Fallito',
  diagDetectionMethod: 'Metodo di rilevamento',
  diagExactGrid: 'Griglia esatta',
  diagHomography: 'Omografia proiettiva',
  diagMetadataLdpc: 'Metadati LDPC',
  diagFormatBch: 'Distanza BCH formato',
  diagVerifiedWcWr: (ecc) => `Verificato (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} errori di bit (Copia ${copy})`,
  diagModulePitch: 'Passo modulo',
  diagColorDepth: 'Profondità colore',
  diagByteCountHeader: 'Intestazione lunghezza',
  diagColorsBpp: (colors, bpp) => `${colors} colori (${bpp} bpp)`,
  diagBitIndicator: (bits) => `indicatore ${bits} bit`,

  historyTitle: 'Decodifiche recenti',
  historySubtitle:
    'Salvate localmente nel browser. Seleziona una voce per ripristinare l’output.',
  clearHistory: 'Cancella cronologia',
  historyEmpty: 'Nessuna decodifica registrata al momento.',
  historyEmptyPayload: '(contenuto vuoto)',
  historyRepaired: (count) => `${count} riparati`,

  specPaletteTitle: 'Calibrazione tavolozza colori',
  specPaletteBody:
    'HCC2D4 e HCC2D8 racchiudono la matrice QR interna in un bordo CPP esterno di 1 modulo. JAB Code (ISO/IEC 23634) integra 4 campioni ridondanti di tavolozza vicino ai marcatori ciano e giallo per letture stabili alla luce.',
  specMappingTitle: 'Mappatura moduli multi-bit',
  specMappingBody:
    'HCC2D4 codifica 2 bit per modulo usando nero, rosso, ciano e bianco. HCC2D8 e i codici JAB a 8 colori portano la densità a 3 bit per modulo con tavolozze, maschere e ordini di scansione distinti.',
  specEcTitle: 'Sistemi di correzione errori',
  specEcBody:
    'HCC2D e QR verificano i blocchi GF(256) interlacciati tramite Reed-Solomon. JAB Code de-interlaccia il flusso di bit e convalida metadati e messaggi tramite decodifica LDPC hard-decision.',

  footerClientSide: 'Elaborazione locale (le immagini non lasciano mai il browser)',
  footerSupports: 'Supporta simboli HCC2D4, HCC2D8, JAB Code e QR',
};

const ja: Translations = {
  homeAria: 'ColorDecode ホーム',
  navAria: 'メインナビゲーション',
  navDecode: 'デコード',
  navInspect: '検査',
  navHistory: '履歴',
  navSpec: '仕様',
  languageAria: '言語を変更',
  languageMenuLabel: '言語',
  soundMuteAria: 'ボタン音をミュート',
  soundEnableAria: 'ボタン音を有効化',
  soundOnTitle: 'ボタン音オン（クリックでミュート）',
  soundOffTitle: 'ボタン音ミュート中',
  openImage: '画像を開く',
  fileInputAria: 'HCC2D、JAB Code、または QR 画像をアップロード',

  heroTitleBefore: '',
  heroTitleAccent: 'カラー',
  heroTitleAfter: 'マトリクスを即座にデコード',
  heroSubtitle:
    '自動カラーパレット補正により、ブラウザ上で HCC2D4・HCC2D8・JAB Code・QR からテキストを抽出します。',
  sourceLabel: 'ソース:',

  inputSource: '入力ソース',
  uploadImageFile: '画像ファイルをアップロード',
  dragDropHint: 'JAB Code または HCC2D 画像をどこへでもドラッグ＆ドロップ',
  paste: '貼り付け',
  camera: 'カメラ',
  hcc2d4Sample: 'HCC2D4 サンプル',
  jabCodeSample: 'JAB サンプル',
  noCodePrompt: 'HCC2D / JAB Code をお持ちでない場合',
  getHcc2d: 'HCC2D を作成',
  getJabCode: 'JAB Code を作成',

  inspectionLayer: '検査レイヤー',
  layerOriginal: '元画像',
  layerGrid: 'グリッドとファインダ',
  layerCpp: 'CPP 補正ボーダー',
  layerJabMeta: '埋め込みパレット＆メタデータ',
  layerReconstructed: '分類済みマトリクス',
  layerPlane0: 'ビットプレーン 0 (MSB)',
  layerPlane1: 'ビットプレーン 1',
  layerPlane1Lsb: 'ビットプレーン 1 (LSB)',
  layerPlane2: 'ビットプレーン 2 (LSB)',

  calibration: 'キャリブレーション',
  symbolMode: 'シンボルモード',
  modeAuto: '自動検出',
  modeHcc2d4: 'HCC2D4 (4色, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8色, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'QR Code (2色, 1 bpp)',
  jabAutoCalNote:
    'JAB Code は4隅の埋め込みパレットスロットと LDPC メタデータから自動的にキャリブレーションされます。',
  referencePalette: '参照パレット',
  paletteAuto: '自動 (画面 / 印刷)',
  paletteScreen: '画面 (model1)',
  palettePrint: '印刷 / CMYK (model2)',
  useCppBorder: 'CPP ボーダー補正を使用',
  manualBlackThreshold: '手動黒しきい値',
  luminanceCutoff: '輝度カットオフ',
  luminanceCutoffAria: '黒しきい値の輝度カットオフ',

  canvasUnavailable: 'Canvas 2D コンテキストが利用できません。',
  unableToDecode: 'この画像をデコードできませんでした。',
  couldNotLoadImage: (label) => `画像「${label}」を読み込めませんでした。`,
  dropInvalidFile: '画像ファイル（PNG、JPG、WebP、GIF、BMP）をドロップしてください。',
  pasteShortcutHint: '画像を直接貼り付けるには Ctrl+V（または Cmd+V）を押してください。',
  noImageOnClipboard: 'クリップボードに画像が見つかりませんでした。',
  clipboardBlocked: 'クリップボードへのアクセスがブロックされました。Ctrl+V / Cmd+V をお試しください。',

  dropOverlayTitle: 'JAB Code・HCC2D・QR 画像をドロップ',
  dropOverlaySubtitle: 'どこで離してもブラウザ内で自動検出・デコードします。',

  decodedOutputAria: 'デコード結果',
  decodedText: 'デコードされたテキスト',
  verifiedZero: (algo) => `検証済み (${algo} エラー 0)`,
  verifiedRepaired: (count, algo) => `検証済み (${algo} ${count}件修復)`,
  partialDecode: (algo) => `部分デコード (未訂正の ${algo} ブロックあり)`,
  outputRepAria: '出力形式',
  tabText: 'テキスト',
  tabHex: 'Hex',
  tabBinary: 'バイナリ',
  copy: 'コピー',
  copied: 'コピー済み',
  save: '保存',
  downloadAria: 'デコードされたテキストをダウンロード',
  couldNotDecodeSymbol: 'シンボルをデコードできませんでした',
  emptyOutputPrompt:
    'HCC2D・JAB Code・QR 画像を開く、ドロップ、貼り付け、またはスキャンすると結果が表示されます。',
  metaVersion: (v) => `バージョン ${v}`,
  metaDataGrid: (inner) => `(データグリッド ${inner}×${inner})`,
  metaMask: (m) => `マスク ${m}`,
  metaBytes: (n) => `${n} バイト`,

  captionOriginal: '元画像プレビュー',
  captionGrid: '検出されたグリッドとファインダ中心',
  captionCpp: 'CPP カラーパレット補正ボーダー',
  captionJabMeta: '埋め込みパレット＆メタデータモジュール',
  captionReconstructed: '分類済みデジタルマトリクス',
  captionPlane0: 'マスク解除ビットプレーン 0 (MSB)',
  captionPlane1: 'マスク解除ビットプレーン 1',
  captionPlane2: 'マスク解除ビットプレーン 2 (LSB)',
  zoomOutAria: '縮小',
  zoomInAria: '拡大',
  resetZoomAria: 'ズームをリセット',
  decodingMatrix: 'シンボルマトリクスをデコード中…',
  emptyCanvasTitle: 'HCC2D・JAB Code・QR 画像をここにドロップ',
  emptyCanvasSubtitle: 'PNG・JPG・WebP ファイルやクリップボード貼り付けに対応しています。',
  chooseImageFile: '画像ファイルを選択',
  probeClass: '分類',
  probePaletteMeta: 'パレット / メタデータ',
  probeCppBorder: 'CPP ボーダー',
  probeFunctionPattern: '機能パターン',
  probeQuietSeparator: 'クワイエット / セパレータ',
  probeMaskBits: (mask, bits) => `マスク ${mask} · ビット ${bits}`,
  canvasErrorHint:
    'この画像のマトリクス座標を読み取れませんでした。別の JAB Code または HCC2D 画像をドロップしてください。',
  canvasHoverHint:
    'JAB Code または HCC2D 画像をドロップするか、モジュールにホバーして RGB とビットを確認できます。',

  cameraRequesting: 'カメラへのアクセスを要求中…',
  cameraNotSupported: 'このブラウザはカメラキャプチャに対応していません。',
  cameraAlignHint: 'シンボルの角のファインダパターンを枠内に合わせてください。',
  cameraPermissionDenied: 'カメラの権限が拒否されました。',
  cameraOpenError: (msg) => `カメラを開けませんでした: ${msg}`,
  cameraScannerTitle: 'ライブカメラスキャナー',
  cameraCloseAria: 'カメラスキャナーを閉じる',
  cameraClose: '閉じる',
  cameraUnavailable: 'カメラを利用できません',
  cameraReturnUpload: '画像アップロードに戻る',

  diagPaletteTitle: '補正済みカラーパレット',
  diagPaletteJabSub: (n) => `埋め込みパレット＆メタデータ ${n} モジュールからサンプリング。`,
  diagPaletteCppSub: (n) => `CPP ボーダー ${n} モジュールからサンプリング。`,
  diagPaletteRefSub: (model) => `${model} 参照セントロイドを使用中（CPP 補正なし）。`,
  diagColColor: '色',
  diagColBits: 'ビット',
  diagColPalette: 'パレット',
  diagColCpp: 'CPP',
  diagColDataCells: 'データセル',
  diagLdpcTitle: 'LDPC 検証',
  diagRsTitle: 'Reed-Solomon 検証',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · 合計 ${total} バイト · パリティ ${ec} バイト · マスク ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `GF(256) インターリーブ · 合計 ${total} コードワード · パリティ ${ec} バイト · マスク: ${maskApp}`,
  diagColSubBlock: 'サブブロック',
  diagColBlock: 'ブロック',
  diagColNetBits: '実効ビット',
  diagColData: 'データ',
  diagColCheckBits: '検査ビット',
  diagColEc: 'EC',
  diagColParityChecks: 'パリティ検査',
  diagColZeroSyndromes: 'ゼロシンドローム',
  diagColBitsFlipped: '反転ビット',
  diagColRepaired: '修復数',
  diagColResult: '結果',
  diagValid: '正常',
  diagFailed: '失敗',
  diagDetectionMethod: '検出方法',
  diagExactGrid: '完全モジュールグリッド',
  diagHomography: '射影ホモグラフィ',
  diagMetadataLdpc: 'メタデータ LDPC',
  diagFormatBch: 'フォーマット BCH 距離',
  diagVerifiedWcWr: (ecc) => `検証済み (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} ビットエラー (コピー ${copy})`,
  diagModulePitch: 'モジュールピッチ',
  diagColorDepth: '色深度',
  diagByteCountHeader: 'バイト数ヘッダー',
  diagColorsBpp: (colors, bpp) => `${colors}色 (${bpp} bpp)`,
  diagBitIndicator: (bits) => `${bits}ビット指示子`,

  historyTitle: '最近のデコード',
  historySubtitle: 'ブラウザ内にローカル保存されています。項目を選ぶと出力を復元します。',
  clearHistory: '履歴を消去',
  historyEmpty: 'デコード履歴はまだありません。',
  historyEmptyPayload: '(空のデータ)',
  historyRepaired: (count) => `${count}件修復`,

  specPaletteTitle: 'カラーパレット補正',
  specPaletteBody:
    'HCC2D4 と HCC2D8 は内部 QR マトリクスを1モジュールの CPP ボーダーで囲みます。JAB Code (ISO/IEC 23634) はシアンとイエローの角ファインダ周辺に4つのパレットサンプルを埋め込み、照明変化に強い読み取りを実現します。',
  specMappingTitle: 'マルチビット・マッピング',
  specMappingBody:
    'HCC2D4 は黒・赤・シアン・白で1モジュール2ビットを符号化します。HCC2D8 と8色 JAB Code は独自のパレット・マスク式・スキャン順により1モジュール3ビットまで高密度化します。',
  specEcTitle: '誤り訂正システム',
  specEcBody:
    'HCC2D と QR は GF(256) インターリーブブロックを Reed-Solomon で検証します。JAB Code はビット列をデインターリーブし、LDPC 硬判定復号でメタデータとメッセージを検証します。',

  footerClientSide: 'クライアント側で処理（画像はブラウザ外へ送信されません）',
  footerSupports: 'HCC2D4・HCC2D8・JAB Code・QR シンボル対応',
};

const ko: Translations = {
  homeAria: 'ColorDecode 홈',
  navAria: '주요 탐색',
  navDecode: '디코드',
  navInspect: '검사',
  navHistory: '기록',
  navSpec: '사양',
  languageAria: '언어 변경',
  languageMenuLabel: '언어',
  soundMuteAria: '버튼 소리 음소거',
  soundEnableAria: '버튼 소리 켜기',
  soundOnTitle: '버튼 소리 켜짐 (클릭하여 음소거)',
  soundOffTitle: '버튼 소리 음소거됨',
  openImage: '이미지 열기',
  fileInputAria: 'HCC2D, JAB Code 또는 QR 이미지 업로드',

  heroTitleBefore: '',
  heroTitleAccent: '컬러',
  heroTitleAfter: ' 매트릭스 즉시 디코딩',
  heroSubtitle:
    '자동 색상 팔레트 보정으로 브라우저에서 HCC2D4, HCC2D8, JAB Code 및 QR 심볼의 텍스트를 추출합니다.',
  sourceLabel: '소스:',

  inputSource: '입력 소스',
  uploadImageFile: '이미지 파일 업로드',
  dragDropHint: 'JAB Code 또는 HCC2D 이미지를 아무 곳에나 끌어다 놓으세요',
  paste: '붙여넣기',
  camera: '카메라',
  hcc2d4Sample: 'HCC2D4 샘플',
  jabCodeSample: 'JAB 샘플',
  noCodePrompt: 'HCC2D 또는 JAB Code가 없으신가요?',
  getHcc2d: 'HCC2D 만들기',
  getJabCode: 'JAB Code 만들기',

  inspectionLayer: '검사 레이어',
  layerOriginal: '원본 이미지',
  layerGrid: '그리드 및 파인더',
  layerCpp: 'CPP 보정 테두리',
  layerJabMeta: '내장 팔레트 및 메타데이터',
  layerReconstructed: '분류된 매트릭스',
  layerPlane0: '비트 플레인 0 (MSB)',
  layerPlane1: '비트 플레인 1',
  layerPlane1Lsb: '비트 플레인 1 (LSB)',
  layerPlane2: '비트 플레인 2 (LSB)',

  calibration: '보정',
  symbolMode: '심볼 모드',
  modeAuto: '자동 감지',
  modeHcc2d4: 'HCC2D4 (4색, 2 bpp)',
  modeHcc2d8: 'HCC2D8 (8색, 3 bpp)',
  modeJab: 'JAB Code (ISO/IEC 23634)',
  modeQr: 'QR Code (2색, 1 bpp)',
  jabAutoCalNote:
    'JAB Code 심볼은 4개 모서리의 내장 팔레트 슬롯과 LDPC 메타데이터로 자동 보정됩니다.',
  referencePalette: '참조 팔레트',
  paletteAuto: '자동 (화면 / 인쇄)',
  paletteScreen: '화면 (model1)',
  palettePrint: '인쇄 / CMYK (model2)',
  useCppBorder: 'CPP 테두리 보정 사용',
  manualBlackThreshold: '수동 검정 임계값',
  luminanceCutoff: '휘도 기준값',
  luminanceCutoffAria: '검정 임계값 휘도 기준값',

  canvasUnavailable: 'Canvas 2D 컨텍스트를 사용할 수 없습니다.',
  unableToDecode: '이 이미지를 디코딩할 수 없습니다.',
  couldNotLoadImage: (label) => `"${label}" 이미지를 불러올 수 없습니다.`,
  dropInvalidFile: '이미지 파일(PNG, JPG, WebP, GIF 또는 BMP)을 놓아주세요.',
  pasteShortcutHint: '이미지를 직접 붙여넣으려면 Ctrl+V(또는 Cmd+V)를 누르세요.',
  noImageOnClipboard: '클립보드에 이미지가 없습니다.',
  clipboardBlocked: '클립보드 접근이 차단되었습니다. Ctrl+V / Cmd+V를 눌러보세요.',

  dropOverlayTitle: 'JAB Code, HCC2D 또는 QR 이미지 놓기',
  dropOverlaySubtitle: '아무 곳에나 놓으면 브라우저에서 자동으로 감지 및 디코딩합니다.',

  decodedOutputAria: '디코딩 결과',
  decodedText: '디코딩된 텍스트',
  verifiedZero: (algo) => `검증됨 (${algo} 오류 0)`,
  verifiedRepaired: (count, algo) => `검증됨 (${algo} ${count}개 복구)`,
  partialDecode: (algo) => `부분 디코딩 (미복구 ${algo} 블록 있음)`,
  outputRepAria: '출력 형식',
  tabText: '텍스트',
  tabHex: 'Hex',
  tabBinary: '바이너리',
  copy: '복사',
  copied: '복사됨',
  save: '저장',
  downloadAria: '디코딩된 텍스트 다운로드',
  couldNotDecodeSymbol: '심볼을 디코딩할 수 없음',
  emptyOutputPrompt:
    'HCC2D, JAB Code 또는 QR 이미지를 열거나 드롭, 붙여넣기, 스캔하면 결과가 여기에 표시됩니다.',
  metaVersion: (v) => `버전 ${v}`,
  metaDataGrid: (inner) => `(${inner}×${inner} 데이터 그리드)`,
  metaMask: (m) => `마스크 ${m}`,
  metaBytes: (n) => `${n} 바이트`,

  captionOriginal: '원본 이미지 미리보기',
  captionGrid: '감지된 매트릭스 그리드 및 파인더 중심',
  captionCpp: '색상 팔레트 패턴(CPP) 보정 테두리',
  captionJabMeta: '내장 팔레트 및 메타데이터 모듈',
  captionReconstructed: '분류된 디지털 모듈 매트릭스',
  captionPlane0: '마스크 해제 비트 플레인 0 (MSB)',
  captionPlane1: '마스크 해제 비트 플레인 1',
  captionPlane2: '마스크 해제 비트 플레인 2 (LSB)',
  zoomOutAria: '축소',
  zoomInAria: '확대',
  resetZoomAria: '확대/축소 초기화',
  decodingMatrix: '심볼 매트릭스 디코딩 중…',
  emptyCanvasTitle: '여기에 HCC2D, JAB Code 또는 QR 이미지를 놓으세요',
  emptyCanvasSubtitle: 'PNG, JPG, WebP 파일 또는 클립보드 붙여넣기를 지원합니다.',
  chooseImageFile: '이미지 파일 선택',
  probeClass: '분류',
  probePaletteMeta: '팔레트 / 메타데이터',
  probeCppBorder: 'CPP 테두리',
  probeFunctionPattern: '기능 패턴',
  probeQuietSeparator: '여백 / 구분선',
  probeMaskBits: (mask, bits) => `마스크 ${mask} · 비트 ${bits}`,
  canvasErrorHint:
    '이 이미지의 매트릭스 좌표를 읽을 수 없습니다. 다른 JAB Code 또는 HCC2D 이미지를 놓아 다시 시도하세요.',
  canvasHoverHint:
    'JAB Code 또는 HCC2D 이미지를 놓거나, 모듈 위에 마우스를 올려 RGB와 비트를 확인하세요.',

  cameraRequesting: '카메라 권한 요청 중…',
  cameraNotSupported: '이 브라우저에서는 카메라 캡처를 지원하지 않습니다.',
  cameraAlignHint: '심볼 모서리의 파인더 패턴을 프레임 안에 맞추세요.',
  cameraPermissionDenied: '카메라 권한이 거부되었습니다.',
  cameraOpenError: (msg) => `카메라를 열 수 없습니다: ${msg}`,
  cameraScannerTitle: '실시간 카메라 스캐너',
  cameraCloseAria: '카메라 스캐너 닫기',
  cameraClose: '닫기',
  cameraUnavailable: '카메라 사용 불가',
  cameraReturnUpload: '이미지 업로드로 돌아가기',

  diagPaletteTitle: '보정된 색상 팔레트',
  diagPaletteJabSub: (n) => `내장 모서리 팔레트 및 메타데이터 모듈 ${n}개에서 샘플링됨.`,
  diagPaletteCppSub: (n) => `색상 팔레트 패턴 테두리 모듈 ${n}개에서 샘플링됨.`,
  diagPaletteRefSub: (model) => `${model} 참조 중심값 사용 중(CPP 보정 미적용).`,
  diagColColor: '색상',
  diagColBits: '비트',
  diagColPalette: '팔레트',
  diagColCpp: 'CPP',
  diagColDataCells: '데이터 셀',
  diagLdpcTitle: 'LDPC 검증',
  diagRsTitle: 'Reed-Solomon 검증',
  diagLdpcSub: (ecc, total, ec, mask) =>
    `ISO/IEC 23634 wc/wr = ${ecc} · 전체 ${total} 바이트 · 패리티 ${ec} 바이트 · 마스크 ${mask}`,
  diagRsSub: (total, ec, maskApp) =>
    `GF(256) 인터리브 블록 · 전체 ${total} 코드워드 · 패리티 ${ec} 바이트 · 마스킹: ${maskApp}`,
  diagColSubBlock: '서브블록',
  diagColBlock: '블록',
  diagColNetBits: '순 비트',
  diagColData: '데이터',
  diagColCheckBits: '체크 비트',
  diagColEc: 'EC',
  diagColParityChecks: '패리티 검사',
  diagColZeroSyndromes: '제로 신드롬',
  diagColBitsFlipped: '반전된 비트',
  diagColRepaired: '복구됨',
  diagColResult: '결과',
  diagValid: '정상',
  diagFailed: '실패',
  diagDetectionMethod: '감지 방식',
  diagExactGrid: '정확한 모듈 그리드',
  diagHomography: '사영 호모그래피',
  diagMetadataLdpc: '메타데이터 LDPC',
  diagFormatBch: '포맷 BCH 거리',
  diagVerifiedWcWr: (ecc) => `검증됨 (wc/wr ${ecc})`,
  diagBitErrorsCopy: (dist, copy) => `${dist} 비트 오류 (사본 ${copy})`,
  diagModulePitch: '모듈 피치',
  diagColorDepth: '색상 깊이',
  diagByteCountHeader: '바이트 길이 헤더',
  diagColorsBpp: (colors, bpp) => `${colors}색 (${bpp} bpp)`,
  diagBitIndicator: (bits) => `${bits}비트 표시자`,

  historyTitle: '최근 디코딩',
  historySubtitle: '브라우저에 로컬로 저장됩니다. 항목을 선택해 결과를 복원하세요.',
  clearHistory: '기록 지우기',
  historyEmpty: '아직 저장된 디코딩 기록이 없습니다.',
  historyEmptyPayload: '(빈 데이터)',
  historyRepaired: (count) => `${count}개 복구`,

  specPaletteTitle: '색상 팔레트 보정',
  specPaletteBody:
    'HCC2D4와 HCC2D8은 내부 QR 매트릭스를 1모듈 두께의 CPP 테두리로 감쌉니다. JAB Code(ISO/IEC 23634)는 시안 및 노란색 모서리 파인더 주변에 4개의 팔레트 샘플을 내장해 조명 변화에도 안정적으로 읽습니다.',
  specMappingTitle: '멀티비트 모듈 매핑',
  specMappingBody:
    'HCC2D4는 검정, 빨강, 시안, 흰색으로 모듈당 2비트를 인코딩합니다. HCC2D8과 8색 JAB Code는 고유한 팔레트, 마스크 수식, 스캔 순서로 모듈당 3비트까지 밀도를 확장합니다.',
  specEcTitle: '오류 정정 시스템',
  specEcBody:
    'HCC2D와 QR은 인터리브된 GF(256) 블록을 Reed-Solomon으로 검증합니다. JAB Code는 비트스트림을 디인터리브하고 LDPC 경판정 디코딩으로 메타데이터와 메시지를 검증합니다.',

  footerClientSide: '클라이언트 측 처리 (이미지는 브라우저 밖으로 전송되지 않음)',
  footerSupports: 'HCC2D4, HCC2D8, JAB Code, QR 심볼 지원',
};

export const TRANSLATIONS: Record<Language, Translations> = {
  en,
  bn,
  hi,
  es,
  fr,
  it,
  ja,
  ko,
};
