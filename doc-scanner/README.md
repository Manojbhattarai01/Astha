# ClearScan — Document Scanner (web version)

A document scanner that runs entirely in the browser. It has no dependencies and no build step, and nothing is uploaded.

## Features
- **Camera scanning** with live edge detection drawn over the video, plus optional **auto-capture** when the page is held steady.
- **Import photos** from the gallery, one or several at a time (multi-page batch).
- **Automatic 4-corner detection.** The steps are: Canny edges, then Hough lines, then the best-scoring quadrilateral, then sub-pixel refinement.
- **Manual corner adjustment.** You can drag the corner handles or the edge handles, and a magnifier loupe shows the spot under your finger. There are also Auto detect, Full image and Rotate buttons.
- **Perspective correction** that keeps the page's true proportions, estimated from the perspective geometry.
- **Filters:** Original, Magic color (removes shadows and keeps color), Enhance text, Grayscale, B&W.
- **Adjustments:** brightness, contrast, rotate, and "Apply to all pages".
- **Export** to a multi-page **PDF** (Fit to scan / A4 / Letter), or to **JPG/PNG** images. You can save to the device or use the Share sheet on mobile.
- Installable **PWA** that works offline.

## Run it
Camera access needs `localhost` or HTTPS:

```bash
cd doc-scanner
python3 -m http.server 8080     # or: npx serve .
```
Open http://localhost:8080. To test on a phone, serve over HTTPS. For example, deploy the folder to GitHub Pages, Netlify or Vercel, or use a tunnel such as `npx localtunnel --port 8080`.

## Code layout
| File | Purpose |
|---|---|
| `js/detect.js` | Edge and corner detection, with refinement |
| `js/warp.js` | Homography and perspective warp, with true aspect-ratio estimation |
| `js/filters.js` | Filters with illumination normalisation, plus brightness and contrast |
| `js/pdf.js` | Minimal multi-page PDF writer (JPEG pages) |
| `js/app.js` | UI: screens, camera, crop handles, editing, export |

## Path to Android
The app is plain HTML/JS, so it can be wrapped with **Capacitor** (`npx cap add android`) for a native APK. The scanning engine can be reused as-is. Native camera and file-save plugins can then replace the browser APIs.
