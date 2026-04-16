# M3U8 Auto Downloader

A custom automation tool designed to efficiently grab `.m3u8` video streaming segments from `vv.god-ys.com`, safely download them, merge them into `.mp4` format, and automatically jump to the next episode.

This project consists of a Firefox Extension for browser interaction and a Local Python Server powered by Nix to handle the actual downloading and file management safely outside the browser sandbox rules.

## Architecture

1. **Firefox Extension (`/firefox_extension`)**:
   - Injects a script into the browser to extract video playlist data (the `.m3u8` URL) and the webpage document title.
   - Provides a Popup menu to control whether to simply download a single episode, or to initiate an autonomous loop sequence.
   - Caches the "auto-loop" state via `sessionStorage` across page reloads. When active, it waits precisely 8 minutes and cleanly traverses routing URL structure to trigger the subsequent episode up to an optional user-defined boundary limit (e.g., stopping exactly at Episode 23).
   - Sends the extracted metadata via HTTP POST to the local backend server.

2. **Local Python Server (`/server`)**:
   - A lightweight HTTP Python server executing within a reproducible `Nix` flake environment.
   - Listens on `localhost:5000` for task requests from the extension.
   - Transparently utilizes `yt-dlp` (with underlying `ffmpeg`) to download and seamlessly merge the `.ts` video stream.
   - **Anti-Scraping Throttler**: The server deliberately throttles the retrieval to a soft `3MB/s` speed ceiling, and forces a distinct `1.5s` sleep delay between downloading every single fragment in the M3U8 list. This closely simulates standard browser buffering behavior and drastically reduces IP ban risks.
   - Consolidates all merged videos directly into `~/Downloads/AutoVideo/` natively, and immediately skips pre-existing files to prevent duplication.

## Prerequisites

- **Operating System**: Linux (Designed with NixOS `flake` in mind).
- **Tooling required**: `nix` and `just` command runner.

## Installation & Setup

### 1. Launch the Backend Server
The backend must be actively running in order for the extension to push tasks. Using the embedded `Justfile`, preparing dependencies and mounting the server is distilled into a single command:

```bash
# Navigate to the project root
cd ~/data/auto_download

# Start the Nix environment & python server automatically
just server
```
*You should see terminal output confirming that the local API is listening.*

### 2. Install the Firefox Extension
1. Open Firefox and enter `about:debugging#/runtime/this-firefox` into the address bar.
2. Locate the **Temporary Extensions** section.
3. Click on the **Load Temporary Add-on...** button.
4. Navigate to `~/data/auto_download/firefox_extension/` and select the `manifest.json` file.
5. The extension's UI icon will now appear in your browser's toolbar.

## Features & Usage

1. **Action Configurator**: Click the M3U8 Downloader icon in your Firefox toolbar while on the target video page.
2. **Set a Cutoff Boundary**: In the menu input box, you can define exactly which episode should be the final episode (e.g. typing `23`). The module will skip triggering any further pagination when this digit is met.
3. **Execution Contexts**:
    - **Single Run ("僅單次下載這集")**: Immediately grabs the video and performs no timer behavior.
    - **Looping Sequence ("開始連續循環作業")**: Initiates grabbing and begins an 8-minute countdown. Upon completion, the browser automatically manipulates the URL scheme to hop to the next episode, and the cycle seamlessly repeats itself.

## Technical Notes

- Because the extension utilizes Firefox's Temporary execution mode, fully closing constraints or restarting the browser will unload it. Remember to remount it via `about:debugging` upon your next session!
- The 8-minute iteration loop expects you to leave the targeted Video Tab continuously open. Closing the tab will abort the background timer and halt progression.
