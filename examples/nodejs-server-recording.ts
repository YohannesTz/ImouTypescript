import express from 'express';
import { ImouClient } from '../src';
import * as path from 'path';
import * as fs from 'fs';
import { createWriteStream } from 'fs';
import axios from 'axios';
import { spawn, ChildProcess } from 'child_process';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Express server for handling Imou recording operations
const app = express();
app.use(express.json());

// Storage configuration
const RECORDINGS_DIR = process.env.RECORDINGS_DIR || path.join(__dirname, '../recordings');
const SNAPSHOTS_DIR = process.env.SNAPSHOTS_DIR || path.join(__dirname, '../snapshots');
const FFMPEG_PATH = process.env.FFMPEG_PATH || 'ffmpeg';

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Serve recordings and snapshots
app.use('/recordings', express.static(RECORDINGS_DIR));
app.use('/snapshots', express.static(SNAPSHOTS_DIR));

// Initialize Imou client
const imouClient = new ImouClient({
  appId: process.env.IMOU_APP_ID || 'your-app-id',
  appSecret: process.env.IMOU_APP_SECRET || 'your-app-secret'
});

// Active recordings map
const activeRecordings = new Map<string, {
  process: ChildProcess;
  startTime: Date;
  filename: string;
}>();

// Active live streams map
const activeLiveStreams = new Map<string, {
  token: string;
  url: string;
  startTime: Date;
}>();

// Ensure directories exist
[RECORDINGS_DIR, SNAPSHOTS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Initialize client on startup
let clientInitialized = false;

async function initializeClient() {
  if (!clientInitialized) {
    try {
      await imouClient.initialize();
      clientInitialized = true;
      console.log('✅ Imou client initialized successfully');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('❌ Failed to initialize Imou client:', errorMessage);
      throw error;
    }
  }
}

// Middleware to ensure client is initialized
app.use(async (req, res, next) => {
  try {
    await initializeClient();
    next();
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to initialize Imou client';
    res.status(500).json({ error: errorMessage });
  }
});

// === PTZ CONTROL ENDPOINTS ===

// Control PTZ movement
app.post('/api/devices/:deviceId/channels/:channelId/ptz', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { direction, duration = 1000 } = req.body;

    const operationMap: Record<string, number> = {
      'up': 0,
      'down': 1,
      'left': 2,
      'right': 3
    };

    const operation = operationMap[direction];
    if (operation === undefined) {
      return res.status(400).json({ success: false, error: 'Invalid direction' });
    }

    await imouClient.deviceManager.controlDevicePTZ({
      deviceId,
      channelId,
      operation,
      duration
    });

    res.json({ success: true, message: `PTZ moved ${direction}` });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === LIVE STREAMING ENDPOINTS ===

// Delete live stream
app.delete('/api/live-streams/:token', async (req, res) => {
  try {
    const { token } = req.params;

    await imouClient.liveStreamManager.deleteLiveStream(token);
    activeLiveStreams.delete(token);

    res.json({ success: true, message: 'Live stream deleted' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === RECORDING CONTROL ENDPOINTS ===

// Start recording
app.post('/api/devices/:deviceId/channels/:channelId/recording/start', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const recordingKey = `${deviceId}_${channelId}`;

    if (activeRecordings.has(recordingKey)) {
      return res.status(400).json({ success: false, error: 'Recording already in progress' });
    }

    // Get live stream URL first
    const streams = await imouClient.liveStreamManager.getDeviceLiveStreams(deviceId, channelId);
    if (streams.length === 0) {
      // Create a live stream for recording
      const liveStream = await imouClient.liveStreamManager.createLiveStream({
        deviceId,
        channelId,
        streamId: 0
      });
      streams.push(liveStream);
    }

    const streamUrl = streams[0].url;
    if (!streamUrl) {
      return res.status(500).json({ success: false, error: 'No stream URL available' });
    }

    // Create recording directory
    const deviceDir = path.join(RECORDINGS_DIR, deviceId, channelId);
    if (!fs.existsSync(deviceDir)) {
      fs.mkdirSync(deviceDir, { recursive: true });
    }

    // Generate filename
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `recording_${timestamp}.mp4`;
    const filePath = path.join(deviceDir, filename);

    // Start FFmpeg recording
    const ffmpegArgs = [
      '-i', streamUrl,
      '-c', 'copy',
      '-f', 'mp4',
      filePath
    ];

    const ffmpegProcess = spawn(FFMPEG_PATH, ffmpegArgs);

    ffmpegProcess.on('error', (error) => {
      console.error('FFmpeg error:', error);
      activeRecordings.delete(recordingKey);
    });

    activeRecordings.set(recordingKey, {
      process: ffmpegProcess,
      startTime: new Date(),
      filename
    });

    res.json({
      success: true,
      message: 'Recording started',
      filename,
      startTime: new Date().toISOString()
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Stop recording
app.post('/api/devices/:deviceId/channels/:channelId/recording/stop', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const recordingKey = `${deviceId}_${channelId}`;

    const recording = activeRecordings.get(recordingKey);
    if (!recording) {
      return res.status(400).json({ success: false, error: 'No active recording' });
    }

    // Stop FFmpeg process
    recording.process.kill('SIGTERM');

    // Wait a moment for the process to finish
    setTimeout(() => {
      if (!recording.process.killed) {
        recording.process.kill('SIGKILL');
      }
    }, 5000);

    const duration = Date.now() - recording.startTime.getTime();
    activeRecordings.delete(recordingKey);

    res.json({
      success: true,
      message: 'Recording stopped',
      filename: recording.filename,
      duration: Math.round(duration / 1000) + ' seconds'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === DEVICE SETTINGS ENDPOINTS ===

// Get night vision mode
app.get('/api/devices/:deviceId/channels/:channelId/night-vision', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;

    const result = await imouClient.deviceManager.getDeviceNightVisionMode(deviceId, channelId);

    res.json({
      success: true,
      mode: result.mode
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set night vision mode
app.post('/api/devices/:deviceId/channels/:channelId/night-vision', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { mode } = req.body;

    await imouClient.deviceManager.setDeviceNightVisionMode({
      deviceId,
      channelId,
      mode
    });

    res.json({ success: true, message: 'Night vision mode updated' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get motion detection status
app.get('/api/devices/:deviceId/channels/:channelId/motion-detection', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;

    const result = await imouClient.deviceManager.getDeviceStatus({
      deviceId,
      channelId,
      enableType: 'motionDetect'
    });

    res.json({
      success: true,
      enabled: result.status === 'true'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set motion detection
app.post('/api/devices/:deviceId/channels/:channelId/motion-detection', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { enabled } = req.body;

    await imouClient.deviceManager.setDeviceStatus({
      deviceId,
      channelId,
      enableType: 'motionDetect',
      enable: enabled
    });

    res.json({ success: true, message: 'Motion detection updated' });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === DEVICE ENDPOINTS ===

// Get all devices
app.get('/api/devices', async (req, res) => {
  try {
    const devices = await imouClient.deviceManager.getDevices();
    res.json({
      success: true,
      count: devices.length,
      devices: devices.map(device => ({
        deviceId: device.deviceId,
        deviceName: device.deviceName,
        deviceStatus: device.deviceStatus,
        brand: device.brand,
        model: device.deviceModel,
        isOnline: device.isOnline,
        capabilities: device.getCapabilities(),
        channels: device.channelList.map(channel => ({
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelStatus: channel.channelStatus
        }))
      }))
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get device details
app.get('/api/devices/:deviceId', async (req, res) => {
  try {
    const { deviceId } = req.params;
    const devices = await imouClient.deviceManager.getDevices();
    const device = devices.find(d => d.deviceId === deviceId);

    if (!device) {
      return res.status(404).json({ success: false, error: 'Device not found' });
    }

    // Get additional device info
    const onlineStatus = await imouClient.deviceManager.getDeviceOnlineStatus(deviceId);

    res.json({
      success: true,
      device: {
        ...device.toJSON(),
        onlineStatus: onlineStatus.onLine,
        capabilities: device.getCapabilities()
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === RECORDING ENDPOINTS ===

// Get recordings for a device
app.get('/api/devices/:deviceId/channels/:channelId/recordings', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { beginTime, endTime, type = 'local', limit = '10' } = req.query;

    if (!beginTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'beginTime and endTime are required'
      });
    }

    let recordings;
    if (type === 'cloud') {
      recordings = await imouClient.recordingManager.queryCloudRecords({
        deviceId,
        channelId,
        beginTime: beginTime as string,
        endTime: endTime as string,
        queryRange: `1-${limit}`
      });
    } else {
      recordings = await imouClient.recordingManager.queryLocalRecords({
        deviceId,
        channelId,
        beginTime: beginTime as string,
        endTime: endTime as string,
        queryRange: `1-${limit}`
      });
    }

    res.json({
      success: true,
      count: recordings.length,
      recordings
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Download and save recording to local storage
app.post('/api/devices/:deviceId/channels/:channelId/recordings/:recordId/download', async (req, res) => {
  try {
    const { deviceId, channelId, recordId } = req.params;
    const { filename } = req.body;

    // Generate filename if not provided
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const defaultFilename = `${deviceId}_${channelId}_${timestamp}.mp4`;
    const finalFilename = filename || defaultFilename;
    const filePath = path.join(RECORDINGS_DIR, finalFilename);

    // This is a placeholder implementation
    // In a real scenario, you would need to get the actual download URL from Imou API
    // and then download the file

    try {
      // Simulate recording download
      console.log(`📥 Downloading recording ${recordId} to ${filePath}`);

      // In a real implementation, you would:
      // 1. Get the download URL from Imou API
      // 2. Download the file using axios or similar
      // 3. Save it to the local file system

      // For demonstration, we'll create a placeholder file
      fs.writeFileSync(filePath, `Placeholder recording file for ${recordId}`);

      res.json({
        success: true,
        message: 'Recording downloaded successfully',
        filePath,
        filename: finalFilename,
        size: fs.statSync(filePath).size
      });
    } catch (downloadError) {
      const errorMessage = downloadError instanceof Error ? downloadError.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: `Download failed: ${errorMessage}`
      });
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Batch download recordings
app.post('/api/devices/:deviceId/channels/:channelId/recordings/batch-download', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { beginTime, endTime, type = 'local', maxRecordings = 10 } = req.body;

    if (!beginTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'beginTime and endTime are required'
      });
    }

    // Get recordings
    let recordings;
    if (type === 'cloud') {
      recordings = await imouClient.recordingManager.queryCloudRecords({
        deviceId,
        channelId,
        beginTime,
        endTime,
        queryRange: `1-${maxRecordings}`
      });
    } else {
      recordings = await imouClient.recordingManager.queryLocalRecords({
        deviceId,
        channelId,
        beginTime,
        endTime,
        queryRange: `1-${maxRecordings}`
      });
    }

    if (recordings.length === 0) {
      return res.json({
        success: true,
        message: 'No recordings found for the specified time range',
        downloadedFiles: []
      });
    }

    // Create device-specific directory
    const deviceDir = path.join(RECORDINGS_DIR, deviceId, channelId);
    if (!fs.existsSync(deviceDir)) {
      fs.mkdirSync(deviceDir, { recursive: true });
    }

    // Download recordings
    const downloadedFiles: Array<{
      recordId: string;
      filename: string;
      filePath: string;
      size: number;
      beginTime: string;
      endTime: string;
    }> = [];
    for (let i = 0; i < recordings.length; i++) {
      const recording = recordings[i];
      const filename = `recording_${i + 1}_${recording.beginTime.replace(/[: -]/g, '_')}.mp4`;
      const filePath = path.join(deviceDir, filename);

      try {
        // Placeholder download implementation
        fs.writeFileSync(filePath, `Placeholder recording file for ${recording.recordId}`);

        downloadedFiles.push({
          recordId: recording.recordId,
          filename,
          filePath,
          size: fs.statSync(filePath).size,
          beginTime: recording.beginTime,
          endTime: recording.endTime
        });

        console.log(`✅ Downloaded recording ${i + 1}/${recordings.length}: ${filename}`);
      } catch (downloadError) {
        const errorMessage = downloadError instanceof Error ? downloadError.message : 'Unknown error';
        console.error(`❌ Failed to download recording ${recording.recordId}:`, errorMessage);
      }
    }

    res.json({
      success: true,
      message: `Downloaded ${downloadedFiles.length} out of ${recordings.length} recordings`,
      downloadedFiles,
      totalRecordings: recordings.length,
      downloadDirectory: deviceDir
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === SNAPSHOT ENDPOINTS ===

// Take and save snapshot
app.post('/api/devices/:deviceId/channels/:channelId/snapshot', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { filename } = req.body;

    // Take snapshot
    const snapshot = await imouClient.deviceManager.getDeviceSnap(deviceId, channelId);

    if (!snapshot.url) {
      return res.status(500).json({
        success: false,
        error: 'Failed to get snapshot URL'
      });
    }

    // Generate filename if not provided
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const defaultFilename = `${deviceId}_${channelId}_${timestamp}.jpg`;
    const finalFilename = filename || defaultFilename;
    const filePath = path.join(SNAPSHOTS_DIR, finalFilename);

    // Download and save snapshot
    const response = await axios({
      method: 'GET',
      url: snapshot.url,
      responseType: 'stream'
    });

    const writer = createWriteStream(filePath);
    response.data.pipe(writer);

    await new Promise<void>((resolve, reject) => {
      writer.on('finish', () => resolve());
      writer.on('error', reject);
    });

    res.json({
      success: true,
      message: 'Snapshot saved successfully',
      filePath,
      filename: finalFilename,
      size: fs.statSync(filePath).size,
      snapshotUrl: snapshot.url
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === LIVE STREAMING ENDPOINTS ===

// Create live stream
app.post('/api/devices/:deviceId/channels/:channelId/live-stream', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;
    const { streamId = 0, schedule } = req.body;

    const liveStream = await imouClient.liveStreamManager.createLiveStream({
      deviceId,
      channelId,
      streamId
    });

    // Set schedule if provided
    if (schedule) {
      await imouClient.liveStreamManager.setLiveSchedule(
        liveStream.token,
        schedule.beginTime,
        schedule.endTime,
        schedule.weekDay
      );
    }

    // Enable the stream
    await imouClient.liveStreamManager.enableLiveStream(liveStream.token);

    res.json({
      success: true,
      liveStream,
      message: 'Live stream created and enabled successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get live streams for device
app.get('/api/devices/:deviceId/channels/:channelId/live-streams', async (req, res) => {
  try {
    const { deviceId, channelId } = req.params;

    const liveStreams = await imouClient.liveStreamManager.getDeviceLiveStreams(deviceId, channelId);

    res.json({
      success: true,
      count: liveStreams.length,
      liveStreams
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === STORAGE MANAGEMENT ENDPOINTS ===

// Get local storage info
app.get('/api/storage/local', async (req, res) => {
  try {
    const stats: {
      recordingsDirectory: string;
      snapshotsDirectory: string;
      recordings: Array<{
        deviceId: string;
        size: number;
        fileCount: number;
      }>;
      snapshots: Array<{
        filename: string;
        size: number;
        created: Date;
      }>;
    } = {
      recordingsDirectory: RECORDINGS_DIR,
      snapshotsDirectory: SNAPSHOTS_DIR,
      recordings: [],
      snapshots: []
    };

    // Get recordings info
    if (fs.existsSync(RECORDINGS_DIR)) {
      const getDirectorySize = (dirPath: string): number => {
        let totalSize = 0;
        const files = fs.readdirSync(dirPath);

        for (const file of files) {
          const filePath = path.join(dirPath, file);
          const stat = fs.statSync(filePath);

          if (stat.isDirectory()) {
            totalSize += getDirectorySize(filePath);
          } else {
            totalSize += stat.size;
          }
        }

        return totalSize;
      };

      stats.recordings = fs.readdirSync(RECORDINGS_DIR, { withFileTypes: true })
        .filter(dirent => dirent.isDirectory())
        .map(dirent => {
          const deviceDir = path.join(RECORDINGS_DIR, dirent.name);
          return {
            deviceId: dirent.name,
            size: getDirectorySize(deviceDir),
            fileCount: fs.readdirSync(deviceDir).length
          };
        });
    }

    // Get snapshots info
    if (fs.existsSync(SNAPSHOTS_DIR)) {
      stats.snapshots = fs.readdirSync(SNAPSHOTS_DIR)
        .filter(file => file.endsWith('.jpg') || file.endsWith('.png'))
        .map(file => {
          const filePath = path.join(SNAPSHOTS_DIR, file);
          const stat = fs.statSync(filePath);
          return {
            filename: file,
            size: stat.size,
            created: stat.birthtime
          };
        });
    }

    res.json({
      success: true,
      storage: stats
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await initializeClient();
    res.json({
      success: true,
      status: 'healthy',
      imouClientInitialized: clientInitialized,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      status: 'unhealthy',
      error: errorMessage
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Imou Recording Server running on port ${PORT}`);
  console.log(`📁 Recordings directory: ${RECORDINGS_DIR}`);
  console.log(`📸 Snapshots directory: ${SNAPSHOTS_DIR}`);
  console.log('\n📋 Available endpoints:');
  console.log('  GET  /api/health - Health check');
  console.log('  GET  /api/devices - List all devices');
  console.log('  GET  /api/devices/:deviceId - Get device details');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/recordings - Get recordings');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/recordings/:recordId/download - Download recording');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/recordings/batch-download - Batch download');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/snapshot - Take snapshot');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/live-stream - Create live stream');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/live-streams - Get live streams');
  console.log('  GET  /api/storage/local - Get local storage info');
});

export default app;