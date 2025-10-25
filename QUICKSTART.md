# 🚀 Quick Start Guide

## What You Get

A complete **web-based camera control panel** that runs locally on your machine:

- 🎥 **Live camera preview** in your browser
- 🎮 **PTZ controls** (pan, tilt, zoom) with adjustable duration
- 🔴 **Local recording** using FFmpeg (saves to your server)
- 📸 **Instant snapshots** with download capability
- ⚙️ **Device settings** (night vision, motion detection)
- 📁 **File browser** for recordings and snapshots

## Prerequisites

1. **Node.js** (v16+) - [Download here](https://nodejs.org/)
2. **FFmpeg** - For recording functionality
3. **Imou Developer Account** - Get App ID/Secret from [Imou Open Platform](https://open.imoulife.com/)

### Install FFmpeg

**macOS:**
```bash
brew install ffmpeg
```

**Windows:**
Download from https://ffmpeg.org/ and add to PATH

**Linux:**
```bash
sudo apt install ffmpeg
```

## Setup (5 minutes)

### 1. Configure Credentials
```bash
# Copy the template
cp .env.example .env

# Edit with your Imou credentials
nano .env
```

Add your credentials to `.env`:
```env
IMOU_APP_ID=your_app_id_from_imou_platform
IMOU_APP_SECRET=your_app_secret_from_imou_platform
PORT=3000
```

### 2. Install & Run
```bash
# Install dependencies
npm install

# Start everything (builds + runs server + serves web interface)
./start.sh
```

### 3. Open Browser
Navigate to: **http://localhost:3000**

## How It Works

```
Your Browser ──→ Node.js Server ──→ Imou Cloud ──→ Your Camera
     ↑              ↑                    ↑           ↑
 Web Interface   REST API           Imou API    Live Stream
     ↑              ↑                              ↑
 Live Preview ←── FFmpeg ←──────────────────────────┘
 Recordings       Recording
```

## Usage

1. **Select Device**: Choose your camera from the dropdown
2. **Live Preview**: Click "Start Preview" to see live feed
3. **PTZ Control**: Use arrow buttons to move camera
4. **Record**: Click red record button to start local recording
5. **Snapshot**: Take instant photos
6. **Settings**: Adjust night vision and motion detection

## File Storage

- **Recordings**: `./recordings/[deviceId]/[channelId]/`
- **Snapshots**: `./snapshots/`
- Both are accessible via the web interface

## Troubleshooting

**"Connection failed"**: Check your App ID/Secret in `.env`
**"No devices"**: Ensure devices are bound to your Imou account
**"Recording failed"**: Verify FFmpeg is installed
**"Preview not working"**: Check device online status

## What's Different

Unlike other solutions, this:
- ✅ Runs **locally on your machine** (your data stays private)
- ✅ Records **directly to your storage** (not cloud-dependent)
- ✅ Provides **complete web interface** (no additional setup)
- ✅ Uses **FFmpeg** for high-quality recording
- ✅ **TypeScript-based** for reliability and maintainability

## Next Steps

- Customize the web interface in `public/`
- Add more devices to your Imou account
- Set up automated recording schedules
- Integrate with home automation systems

**Need help?** Check `setup.md` for detailed instructions or the server logs for error messages.