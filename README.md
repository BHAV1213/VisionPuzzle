# VisionPuzzle

VisionPuzzle is a gesture-controlled browser puzzle game. Move the cursor with your hand, pinch to grab a puzzle piece, and release over another piece to swap it.

## Features

- Webcam-based hand tracking with MediaPipe Hands
- Pinch gesture for selecting and swapping pieces
- Mouse fallback controls
- Custom image upload
- 3 x 3, 4 x 4, and 5 x 5 puzzle sizes
- Timer, move counter, sound feedback, and win confetti

## Run Locally

Serve the folder over localhost so the browser allows camera access:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

The browser version loads MediaPipe and Canvas Confetti from CDNs. If those scripts cannot load, VisionPuzzle still works with mouse controls.

## Controls

- Mouse: click a piece, drag to another piece, release to swap.
- Gesture: enable hand tracking, aim with your index finger, pinch thumb and index finger to grab, release to swap.

## Deploy

This is a static site, so it can be deployed to GitHub Pages, Netlify, Vercel, or any static host. Camera access requires HTTPS in production.
