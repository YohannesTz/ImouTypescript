# 🚀 Imou Camera Control Panel Setup Guide

This guide will help you set up the complete Imou Camera Control Panel with live preview, PTZ controls, and recording capabilities.

## 📋 Prerequisites

1. **Node.js** (v16 or higher)
2. **FFmpeg** (for recording functionality)
3. **Imou Developer Account** with App ID and App Secret

### Installing FFmpeg

**macOS (using Homebrew):**
```bash
brew install ffmpeg
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install ffmpeg
```

**Windows:**
Download from https://ffmpeg.org/download.html and add to PATH

## 🔧 Setup Instructions

### 1. Clone and Install Dependencies

```bash
# Navigate to the project directory
cd ImouTypescript

# Install dependencies
npm install
```

### 2. Configure Environment Variables

```bash
# Copy the example environment file
cp .env.example .env

# Edit the .env file with your credentials
nano .env  # or use your preferred editor
```

Update the `.env` file with your Imou credentials:
```env
# Imou API Configuration
IMOU_APP_ID=your_actual_app_id_here
IMOU_APP_SECRET=your_actual_app_secret_here

# Server Configuration
PORT=3000
NODE_ENV=development

# Storage Directories
RECORDINGS_DIR=./recordings
SNAPSHOTS_DIR=./snapshots

# FFmpeg Configuration (optional - will use system default if not specified)
FFMPEG_PATH=/usr/local/bin/ffmpeg
```

### 3. Build the Project

```bash
npm run build
```

### 4. Start the Server

```bash
npm run server
```

The server will start on http://localhost:3000

## 🌐 Using the Web Interface

1. **Open your browser** and navigate to `http://localhost:3000`
2. **Select a device** from the dropdown menu
3. **Start live preview** to see the camera feed
4. **Use PTZ controls** to move the camera (if supported)
5. **Start recording** to capture video locally
6. **Take snapshots** to capture still images
7. **Adjust settings** like night vision and motion detection

## 📁 File Structure

```
ImouTypescript/
├── public/                 # Web interface files
│   ├── index.html         # Main HTML page
│   ├── styles.css         # Styling
│   └── app.js            # Frontend JavaScript
├── recordings/            # Local video recordings (created automatically)
├── snapshots/            # Captured snapshots (created automatically)
├── examples/
│   └── nodejs-server-recording.ts  # Main server file
└── .env                  # Your configuration (create from .env.example)
```

## 🎮 Features

### Live Preview
- Real-time camera feed display
- Start/stop streaming controls
- Automatic stream management

### PTZ Controls
- 4-directional movement (Up, Down, Left, Right)
- Adjustable movement duration (500ms - 3000ms)
- Home position button (if supported)

### Recording
- Start/stop local recording using FFmpeg
- Automatic file naming with timestamps
- Recording duration display
- Browse and download recorded files

### Device Settings
- Night vision mode control (Auto/Color/Black & White)
- Motion detection enable/disable
- Real-time settings updates

### Snapshots
- Instant photo capture
- Automatic saving to local storage
- Downloadable snapshot files

## 🔧 API Endpoints

The server provides a REST API that the web interface uses:

### Device Management
- `GET /api/devices` - List all devices
- `GET /api/devices/:deviceId` - Get device details

### Live Streaming
- `POST /api/devices/:deviceId/channels/:channelId/live-stream` - Create live stream
- `DELETE /api/live-streams/:token` - Delete live stream

### PTZ Control
- `POST /api/devices/:deviceId/channels/:channelId/ptz` - Move camera

### Recording
- `POST /api/devices/:deviceId/channels/:channelId/recording/start` - Start recording
- `POST /api/devices/:deviceId/channels/:channelId/recording/stop` - Stop recording

### Settings
- `GET/POST /api/devices/:deviceId/channels/:channelId/night-vision` - Night vision control
- `GET/POST /api/devices/:deviceId/channels/:channelId/motion-detection` - Motion detection

### Files
- `GET /recordings/:deviceId/:channelId/` - Browse recordings
- `GET /snapshots/` - Browse snapshots

## 🚨 Troubleshooting

### Common Issues

1. **"Connection failed"**
   - Check your IMOU_APP_ID and IMOU_APP_SECRET in .env
   - Verify your internet connection
   - Ensure the Imou API is accessible

2. **"No devices found"**
   - Make sure you have devices bound to your Imou account
   - Check device online status in the Imou app

3. **"Recording failed"**
   - Verify FFmpeg is installed and accessible
   - Check FFMPEG_PATH in .env file
   - Ensure sufficient disk space

4. **"Live preview not working"**
   - Check if the device supports live streaming
   - Verify network connectivity to the device
   - Try refreshing the page

### Logs and Debugging

Check the server console for detailed error messages. The server logs all API calls and errors.

## 🔒 Security Notes

- Keep your `.env` file secure and never commit it to version control
- The web interface is served locally - don't expose it to the internet without proper security
- Recordings and snapshots are stored locally on your server

## 📞 Support

If you encounter issues:
1. Check the console logs for error messages
2. Verify your Imou API credentials
3. Ensure all dependencies are properly installed
4. Check the GitHub repository for updates and issues