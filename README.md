# Photobooth

A minimalist, privacy-first web photobooth built for creating traditional multi-shot photo strips directly in the browser. Designed around a clean two-step **Shoot → Keep** workflow, it lets users compose classic vertical strips and download them locally as PNG files—with zero server uploads, no accounts, and no external storage.

## Key Features

- **Live Viewfinder (`01 / SHOOT`):** Real-time webcam stream with corner framing brackets, live status indicator, mirror camera toggle, configurable countdown timer, and start/stop camera controls.
- **Classic Photo Strip Layouts:** Supports **1 shot**, **2 shots**, **4 shots**, and **6-shot strip** formats, automatically stacking captured frames from top to bottom inside a classic printed-style strip.
- **Interactive Photo Tray (`02 / KEEP`):** Displays a live preview of the strip as each slot fills up, complete with a shot counter, **Retake last** recovery, **Clear tray** reset, and one-click **Download PNG** export.
- **100% Client-Side Privacy:** All video capture, canvas compositing, and PNG generation happen locally inside the user's browser. Photos are never transmitted to or saved on a remote server.

## How It Works

1. **Choose a Layout:** Select between 1, 2, 4, or 6 shots depending on the strip format you want.
2. **Configure & Capture:** Set a countdown timer (or shoot instantly at `0 sec`), toggle **Mirror camera** to match a natural mirror view, and click **Take shot** for each frame.
3. **Review & Adjust:** Check your shots in the **Photo tray** on the right. If a pose misses the mark, click **Retake last** to redo the most recent frame or **Clear tray** to start fresh.
4. **Download Locally:** Once your strip is complete, click **Download PNG** to save a copy to your device before leaving or refreshing the page.

## Getting Started

### Prerequisites

- A modern desktop or mobile browser with WebRTC (`navigator.mediaDevices.getUserMedia`) and HTML5 Canvas support
- A working webcam or device camera
- A local HTTP server (browsers restrict camera access on `file://` URLs)

### Local Setup

1. Clone the repository:
   ```bash
   git clone [https://github.com/KFlorendo04/Photobooth.git](https://github.com/KFlorendo04/Photobooth.git)
   cd Photobooth# Photobooth

A minimalist, privacy-first web photobooth built for creating traditional multi-shot photo strips directly in the browser. Designed around a clean two-step **Shoot → Keep** workflow, it lets users compose classic vertical strips and download them locally as PNG files—with zero server uploads, no accounts, and no external storage.

## Key Features

- **Live Viewfinder (`01 / SHOOT`):** Real-time webcam stream with corner framing brackets, live status indicator, mirror camera toggle, configurable countdown timer, and start/stop camera controls.
- **Classic Photo Strip Layouts:** Supports **1 shot**, **2 shots**, **4 shots**, and **6-shot strip** formats, automatically stacking captured frames from top to bottom inside a classic printed-style strip.
- **Interactive Photo Tray (`02 / KEEP`):** Displays a live preview of the strip as each slot fills up, complete with a shot counter, **Retake last** recovery, **Clear tray** reset, and one-click **Download PNG** export.
- **100% Client-Side Privacy:** All video capture, canvas compositing, and PNG generation happen locally inside the user's browser. Photos are never transmitted to or saved on a remote server.

## How It Works

1. **Choose a Layout:** Select between 1, 2, 4, or 6 shots depending on the strip format you want.
2. **Configure & Capture:** Set a countdown timer (or shoot instantly at `0 sec`), toggle **Mirror camera** to match a natural mirror view, and click **Take shot** for each frame.
3. **Review & Adjust:** Check your shots in the **Photo tray** on the right. If a pose misses the mark, click **Retake last** to redo the most recent frame or **Clear tray** to start fresh.
4. **Download Locally:** Once your strip is complete, click **Download PNG** to save a copy to your device before leaving or refreshing the page.

## Getting Started

### Prerequisites

- A modern desktop or mobile browser with WebRTC (`navigator.mediaDevices.getUserMedia`) and HTML5 Canvas support
- A working webcam or device camera
- A local HTTP server (browsers restrict camera access on `file://` URLs)

### Local Setup

1. Clone the repository:
   ```bash
   git clone [https://github.com/KFlorendo04/Photobooth.git](https://github.com/KFlorendo04/Photobooth.git)
   cd Photobooth
