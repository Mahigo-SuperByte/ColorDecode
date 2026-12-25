<img width="100" height="100" alt="svgviewer-png-output (9)" src="https://github.com/user-attachments/assets/3da306ed-faaf-4d32-8457-0c684d0126f1" />

# ColorDecode

ColorDecode is a client-side web decoder and optical matrix inspector for high-capacity color 2D barcodes. Everything runs locally in your browser—images are never uploaded to a server.

## Supported Symbologies

- **HCC2D4** (4-color, 2 bits per module: Black, Red, Cyan, White) with Color Palette Pattern (CPP) border calibration and Reed-Solomon error correction
- **HCC2D8** (8-color, 3 bits per module) with CPP border calibration and Reed-Solomon error correction
- **JAB Code** (ISO/IEC 23634, 8-color) with embedded corner palette sampling and LDPC hard-decision error correction
- **QR Code** (2-color, 1 bit per module) with Reed-Solomon error correction

## Features

- **Unified auto-detection** across HCC2D4, HCC2D8, JAB Code, and QR symbols, or manual mode selection
- **Multiple input methods**: file picker, window-wide drag & drop (`Esc` to cancel), clipboard paste, live camera scanner, and built-in HCC2D4 / JAB Code samples
- **Interactive matrix inspector**: zoom controls, sharp nearest-neighbor rendering, pixel-level hover inspection (RGB and decoded bits), and layer overlays (original image, matrix grid & finders, calibration border/palette, classified matrix, and individual bit planes)
- **Calibration controls**: auto/screen/print reference palette selection, CPP border calibration toggle, and manual black threshold
- **Output views & export**: Text, Hex, and Binary tabs with one-click copy and text download
- **Verification diagnostics**: calibrated color palette table with module counts, Reed-Solomon block verification / LDPC stats, detection method, format distance, and module pitch
- **Local decode history**: recent decodes stored in `localStorage` so entries can be restored or cleared anytime
- **Synthesized button sounds**: offline Web Audio API micro-sounds for clicks, descending back/close/clear/reset/zoom-out actions, ascending forward/open/camera/zoom-in actions, toggles, success chimes, and errors, with a persistent mute toggle in the header

## Built-in Samples

- `/public/assets/aistudio/hcc2d4_10382fd9bd223173_4571ca97.png` (HCC2D4)
- `/public/assets/aistudio/jabcode_1d1e040d.png` (JAB Code, ISO/IEC 23634)

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **Audio**: Web Audio API (zero external audio assets)
- **Production server**: Express (`server.mjs`) serving `dist/` with SPA fallback

## Getting Started

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Start production server (uses process.env.PORT or 3000)
npm start
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port 3000 |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm start` | Runs `server.mjs` to serve the production build |
| `npm run preview` | Previews the built app with Vite |
| `npm run lint` | Runs TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Removes `dist` and `server.js` |

### Running Decoder Tests

```bash
npx tsx --test src/lib/hcc2dDecoder.test.ts src/lib/jabcodeDecoder.test.ts
```

## Project Structure

```text
├── public/
│   ├── favicon.svg              # 3x3 color matrix favicon
│   └── assets/aistudio/         # Built-in HCC2D4 & JAB Code sample images
├── server.mjs                   # Express static server with SPA fallback
├── index.html                   # App title, metadata, favicon, Google Fonts
├── src/
│   ├── App.tsx                  # Main layout, drag & drop, state, and sound wiring
│   ├── index.css                # Tailwind CSS & chromatic theme utilities
│   ├── components/
│   │   ├── CameraScanner.tsx    # Live camera scanning view
│   │   ├── ColorDecodeLogo.tsx  # Inline SVG matrix logo & gradient wordmark
│   │   ├── DecodedOutputPanel.tsx # Text/Hex/Binary output, copy, and download
│   │   ├── DiagnosticsSection.tsx # Palette calibration & EC verification tables
│   │   ├── HistorySection.tsx   # Local decode history list
│   │   └── InspectorCanvas.tsx  # Zoomable canvas inspector with layer overlays
│   ├── lib/
│   │   ├── hcc2dDecoder.ts      # HCC2D4, HCC2D8, and QR decoder
│   │   ├── jabcodeDecoder.ts    # ISO/IEC 23634 JAB Code decoder (LDPC)
│   │   ├── unifiedDecoder.ts    # Auto-detection wrapper across decoders
│   │   ├── homography.ts        # Perspective transform helpers
│   │   ├── qrTables.ts          # QR/HCC2D tables and BCH helpers
│   │   ├── reedSolomon.ts       # GF(256) Reed-Solomon decoder
│   │   ├── hcc2dDecoder.test.ts # HCC2D/QR unit tests
│   │   └── jabcodeDecoder.test.ts # JAB Code unit tests
│   └── utils/
│       ├── sound.ts             # Web Audio API button sound synthesizer
│       └── storage.ts           # localStorage persistence helpers
```

## Deployment

When deploying on platforms like Render:

- **Build command**: `npm install && npm run build` (or `yarn install && yarn build`)
- **Start command**: `npm start` (or `yarn start`)

`server.mjs` listens on `0.0.0.0` using `process.env.PORT || 3000`.

## Privacy

All image decoding, color calibration, error correction, and history storage occur strictly inside the browser. No barcode images or decoded payloads are transmitted externally.
