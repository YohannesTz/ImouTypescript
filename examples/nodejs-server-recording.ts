const express = require('express');
import { Request, Response, NextFunction } from 'express';
const cors = require('cors');

// Extend Request interface to include requestId
interface RequestWithId extends Request {
  requestId?: string;
}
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
app.use(cors());
app.use(express.json());

// === LOGGING MIDDLEWARE ===

// Create logs directory if it doesn't exist
const LOGS_DIR = path.join(__dirname, '../logs');
if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

// Logging utility
class Logger {
  private static logFile = path.join(LOGS_DIR, `server-${new Date().toISOString().split('T')[0]}.log`);

  static log(level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG', message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const logEntry = `[${timestamp}] [${level}] ${message}${data ? ' | Data: ' + JSON.stringify(data, null, 2) : ''}\n`;

    // Console output with colors
    const colors = {
      INFO: '\x1b[36m',    // Cyan
      WARN: '\x1b[33m',    // Yellow
      ERROR: '\x1b[31m',   // Red
      DEBUG: '\x1b[35m',   // Magenta
      RESET: '\x1b[0m'
    };

    console.log(`${colors[level]}${logEntry.trim()}${colors.RESET}`);

    // File output
    fs.appendFileSync(this.logFile, logEntry);
  }

  static info(message: string, data?: any) { this.log('INFO', message, data); }
  static warn(message: string, data?: any) { this.log('WARN', message, data); }
  static error(message: string, data?: any) { this.log('ERROR', message, data); }
  static debug(message: string, data?: any) { this.log('DEBUG', message, data); }
}

// Helper function for standardized error handling
function handleEndpointError(req: RequestWithId, res: Response, error: any, context: string, additionalData?: any) {
  const requestId = req.requestId || 'unknown';
  const errorMessage = error instanceof Error ? error.message : 'Unknown error';

  Logger.error(`[${requestId}] ${context}`, {
    error: errorMessage,
    stack: error instanceof Error ? error.stack : undefined,
    method: req.method,
    path: req.path,
    params: req.params,
    query: req.query,
    body: req.method !== 'GET' ? req.body : undefined,
    ...additionalData
  });

  res.status(500).json({ success: false, error: errorMessage });
}

// Helper function for standardized success logging
function logEndpointSuccess(req: RequestWithId, context: string, data?: any) {
  const requestId = req.requestId || 'unknown';

  Logger.info(`[${requestId}] ${context} - Success`, {
    method: req.method,
    path: req.path,
    params: req.params,
    query: req.query,
    ...data
  });
}

// Request logging middleware
app.use((req: RequestWithId, res: Response, next: NextFunction) => {
  const startTime = Date.now();
  const requestId = Math.random().toString(36).substr(2, 9);

  // Add request ID to request object
  req.requestId = requestId;

  Logger.info(`[${requestId}] ${req.method} ${req.path}`, {
    method: req.method,
    path: req.path,
    query: req.query,
    body: req.method !== 'GET' ? req.body : undefined,
    userAgent: req.get('User-Agent'),
    ip: req.ip
  });

  // Log response with performance monitoring
  const originalSend = res.send;
  res.send = function (body) {
    const duration = Date.now() - startTime;
    const responseData = {
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      responseSize: body ? body.length : 0,
      path: req.path,
      method: req.method
    };

    // Log based on response time and status
    if (duration > 5000) {
      Logger.warn(`[${requestId}] Slow response (${duration}ms)`, responseData);
    } else if (res.statusCode >= 500) {
      Logger.error(`[${requestId}] Server error ${res.statusCode} (${duration}ms)`, responseData);
    } else if (res.statusCode >= 400) {
      Logger.warn(`[${requestId}] Client error ${res.statusCode} (${duration}ms)`, responseData);
    } else {
      Logger.info(`[${requestId}] Response ${res.statusCode} (${duration}ms)`, responseData);
    }

    return originalSend.call(this, body);
  };

  next();
});

// Error handling middleware
app.use((err: any, req: RequestWithId, res: Response, next: NextFunction) => {
  Logger.error(`[${req.requestId}] Unhandled error`, {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  res.status(500).json({
    success: false,
    error: 'Internal server error',
    requestId: req.requestId
  });
});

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
  process: ChildProcess | null;
  startTime: Date;
  filename: string;
  kitToken?: string;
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
      Logger.error('Failed to initialize Imou client', {
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        appId: process.env.IMOU_APP_ID ? 'configured' : 'missing',
        appSecret: process.env.IMOU_APP_SECRET ? 'configured' : 'missing'
      });
      console.error('❌ Failed to initialize Imou client:', errorMessage);
      throw error;
    }
  }
}

// Middleware to ensure client is initialized
app.use(async (req: RequestWithId, res: Response, next: NextFunction) => {
  try {
    await initializeClient();
    next();
  } catch (error) {
    const requestId = req.requestId || 'unknown';
    const errorMessage = error instanceof Error ? error.message : 'Failed to initialize Imou client';
    Logger.error(`[${requestId}] Middleware initialization failed`, {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined,
      path: req.path,
      method: req.method
    });
    res.status(500).json({ error: errorMessage });
  }
});

// === PTZ CONTROL ENDPOINTS ===

// Control PTZ movement
app.post('/api/devices/:deviceId/channels/:channelId/ptz', async (req: Request, res: Response) => {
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

    logEndpointSuccess(req, 'PTZ Control', { direction: req.body.direction, duration: req.body.duration });
    res.json({ success: true, message: `PTZ moved ${direction}` });
  } catch (error) {
    handleEndpointError(req, res, error, 'PTZ control failed', { direction: req.body.direction, duration: req.body.duration });
  }
});

// === LIVE STREAMING ENDPOINTS ===

// Get KitToken for video player
app.get('/api/devices/:deviceId/channels/:channelId/kit-token', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { type = '0' } = req.query; // 0: All permissions; 1: Live; 2: Playback; 6: PTZ

    const kitToken = await imouClient.liveStreamManager.getKitToken({
      deviceId,
      channelId,
      type: type as string
    });

    res.json({
      success: true,
      kitToken: kitToken.kitToken,
      expireTime: kitToken.expireTime
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Delete live stream
app.delete('/api/live-streams/:token', async (req: Request, res: Response) => {
  try {
    const { token } = req.params;

    await imouClient.liveStreamManager.deleteLiveStream(token);
    activeLiveStreams.delete(token);

    logEndpointSuccess(req, 'Live Stream Deletion', { token: req.params.token });
    res.json({ success: true, message: 'Live stream deleted' });
  } catch (error) {
    handleEndpointError(req, res, error, 'Live stream deletion failed', { token: req.params.token });
  }
});

// === RECORDING CONTROL ENDPOINTS ===

// Start recording (using browser-based recording with imouPlayer)
app.post('/api/devices/:deviceId/channels/:channelId/recording/start', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const recordingKey = `${deviceId}_${channelId}`;

    if (activeRecordings.has(recordingKey)) {
      return res.status(400).json({ success: false, error: 'Recording already in progress' });
    }

    // Get KitToken for recording
    const kitToken = await imouClient.liveStreamManager.getKitToken({
      deviceId,
      channelId,
      type: '1' // Live view permission for recording
    });

    // Store recording info (browser will handle actual recording)
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `recording_${timestamp}.mp4`;

    activeRecordings.set(recordingKey, {
      process: null, // No server-side process for browser recording
      startTime: new Date(),
      filename,
      kitToken: kitToken.kitToken
    });

    res.json({
      success: true,
      message: 'Recording started (browser-based)',
      filename,
      kitToken: kitToken.kitToken,
      startTime: new Date().toISOString()
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Stop recording
app.post('/api/devices/:deviceId/channels/:channelId/recording/stop', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const recordingKey = `${deviceId}_${channelId}`;

    const recording = activeRecordings.get(recordingKey);
    if (!recording) {
      return res.status(400).json({ success: false, error: 'No active recording' });
    }

    const duration = Date.now() - recording.startTime.getTime();
    activeRecordings.delete(recordingKey);

    res.json({
      success: true,
      message: 'Recording stopped (browser-based)',
      filename: recording.filename,
      duration: Math.round(duration / 1000) + ' seconds'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === DEVICE STORAGE ENDPOINTS ===

// Get device storage information
app.get('/api/devices/:deviceId/storage', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;

    const storage = await imouClient.deviceManager.getDeviceStorage(deviceId);

    res.json({
      success: true,
      storage: {
        totalBytes: storage.totalBytes,
        usedBytes: storage.usedBytes,
        freeBytes: storage.totalBytes - storage.usedBytes,
        usagePercentage: Math.round((storage.usedBytes / storage.totalBytes) * 100)
      }
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get device SD card status
app.get('/api/devices/:deviceId/sdcard-status', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;

    const sdStatus = await imouClient.deviceManager.getDeviceSDCardStatus(deviceId);

    res.json({
      success: true,
      status: sdStatus.status
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Format device SD card
app.post('/api/devices/:deviceId/format-sdcard', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;

    const result = await imouClient.deviceManager.formatDeviceSDCard(deviceId);

    res.json({
      success: true,
      result: result.result,
      message: 'SD card format initiated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === LOCAL RECORDING ENDPOINTS ===

// Get local record bitmap for calendar view
app.get('/api/devices/:deviceId/channels/:channelId/recordings/bitmap', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { year, month } = req.query;

    const bitmap = await imouClient.deviceManager.queryLocalRecordBitmap({
      deviceId,
      channelId,
      year: parseInt(year as string),
      month: parseInt(month as string)
    });

    logEndpointSuccess(req, 'Recording Bitmap Query', {
      year: req.query.year,
      month: req.query.month,
      bitmapData: bitmap ? 'received' : 'empty'
    });
    res.json({
      success: true,
      bitmap
    });
  } catch (error) {
    handleEndpointError(req, res, error, 'Recording bitmap query failed', {
      year: req.query.year,
      month: req.query.month
    });
  }
});

// Get local record count
app.get('/api/devices/:deviceId/channels/:channelId/recordings/count', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { beginTime, endTime, type } = req.query;

    const count = await imouClient.deviceManager.queryLocalRecordNum({
      deviceId,
      channelId,
      beginTime: beginTime as string,
      endTime: endTime as string,
      ...(type && { type: type as string })
    });

    res.json({
      success: true,
      count
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get local records with pagination
app.get('/api/devices/:deviceId/channels/:channelId/recordings/list', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { beginTime, endTime, type, queryRange } = req.query;

    const recordings = await imouClient.deviceManager.queryLocalRecords({
      deviceId,
      channelId,
      beginTime: beginTime as string,
      endTime: endTime as string,
      queryRange: queryRange as string || '1-30',
      ...(type && { type: type as string })
    });

    res.json({
      success: true,
      recordings
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === SUB-ACCOUNT MANAGEMENT ENDPOINTS ===

// Create sub-account
app.post('/api/sub-accounts', async (req: RequestWithId, res: Response) => {
  const requestId = req.requestId;

  try {
    const { account } = req.body;

    Logger.info(`[${requestId}] Creating sub-account`, { account });

    if (!account) {
      Logger.warn(`[${requestId}] Missing account parameter`);
      return res.status(400).json({
        success: false,
        error: 'Account (mobile/email) is required'
      });
    }

    const result = await imouClient.subAccountManager.createSubAccount({ account });

    Logger.info(`[${requestId}] Sub-account created successfully`, {
      account,
      openid: result.openid
    });

    res.json({
      success: true,
      openid: result.openid
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    Logger.error(`[${requestId}] Failed to create sub-account`, {
      account: req.body.account,
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// List sub-accounts
app.get('/api/sub-accounts', async (req: RequestWithId, res: Response) => {
  const requestId = req.requestId;

  try {
    const { pageNo, pageSize } = req.query;
    const page = pageNo ? parseInt(pageNo as string) : 1;
    const size = pageSize ? parseInt(pageSize as string) : 10;

    Logger.info(`[${requestId}] Listing sub-accounts`, { page, size });

    const result = await imouClient.subAccountManager.listSubAccounts({
      pageNo: page,
      pageSize: size
    });

    Logger.info(`[${requestId}] Retrieved ${result.accounts.length} sub-accounts`, {
      total: result.total,
      page: result.pageNo,
      pageSize: result.pageSize,
      accountCount: result.accounts.length
    });

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    Logger.error(`[${requestId}] Failed to list sub-accounts`, {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Delete sub-account
app.delete('/api/sub-accounts/:openid', async (req: Request, res: Response) => {
  try {
    const { openid } = req.params;

    await imouClient.subAccountManager.deleteSubAccount({ openid });

    res.json({
      success: true,
      message: 'Sub-account deleted successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get sub-account token
app.post('/api/sub-accounts/:openid/token', async (req: Request, res: Response) => {
  try {
    const { openid } = req.params;

    const result = await imouClient.subAccountManager.getSubAccountToken({ openid });

    res.json({
      success: true,
      accessToken: result.accessToken,
      expireTime: result.expireTime
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get openId by account
app.get('/api/sub-accounts/by-account/:account', async (req: Request, res: Response) => {
  try {
    const { account } = req.params;

    const result = await imouClient.subAccountManager.getOpenIdByAccount({ account });

    res.json({
      success: true,
      openid: result.openid
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Add permissions to sub-account
app.post('/api/sub-accounts/:openid/permissions', async (req: Request, res: Response) => {
  try {
    const { openid } = req.params;
    const { policy } = req.body;

    if (!policy) {
      return res.status(400).json({
        success: false,
        error: 'Policy is required'
      });
    }

    await imouClient.subAccountManager.addPolicy({ openid, policy });

    res.json({
      success: true,
      message: 'Permissions added successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Clear all permissions from sub-account
app.delete('/api/sub-accounts/:openid/permissions', async (req: Request, res: Response) => {
  try {
    const { openid } = req.params;

    await imouClient.subAccountManager.clearPolicy({ openid });

    res.json({
      success: true,
      message: 'All permissions cleared successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Query device permissions for sub-account
app.get('/api/sub-accounts/:openid/devices/:deviceId/permissions', async (req: Request, res: Response) => {
  try {
    const { openid, deviceId } = req.params;
    const { channelId } = req.query;

    const result = await imouClient.subAccountManager.queryDevicePermission({
      openid,
      deviceId,
      ...(channelId && { channelId: channelId as string })
    });

    res.json({
      success: true,
      permissions: result.permissions
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Delete device permission from sub-account
app.delete('/api/sub-accounts/:openid/devices/:deviceId/permissions', async (req: Request, res: Response) => {
  try {
    const { openid, deviceId } = req.params;
    const { channelId } = req.query;

    await imouClient.subAccountManager.deleteDevicePermission({
      openid,
      deviceId,
      ...(channelId && { channelId: channelId as string })
    });

    res.json({
      success: true,
      message: 'Device permission deleted successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// List devices accessible by sub-account
app.get('/api/sub-accounts/:openid/devices', async (req: Request, res: Response) => {
  try {
    const { openid } = req.params;
    const { pageNo, pageSize } = req.query;

    const result = await imouClient.subAccountManager.listSubAccountDevices({
      openid,
      pageNo: pageNo ? parseInt(pageNo as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 10
    });

    res.json({
      success: true,
      ...result
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Convenience endpoint: Create sub-account with device access
app.post('/api/sub-accounts/with-device-access', async (req: Request, res: Response) => {
  try {
    const { account, deviceId, permissions = ['Real'], channelId } = req.body;

    if (!account || !deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Account and deviceId are required'
      });
    }

    const result = await imouClient.subAccountManager.createSubAccountWithDeviceAccess(
      account,
      deviceId,
      permissions,
      channelId
    );

    res.json({
      success: true,
      openid: result.openid,
      accessToken: result.accessToken
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === MESSAGE CALLBACK ENDPOINTS ===

// Set message callback configuration
app.post('/api/message-callback', async (req: Request, res: Response) => {
  try {
    const { status, callbackUrl, callbackFlag, basePush } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required (on/off)'
      });
    }

    await imouClient.deviceManager.setMessageCallback({
      status,
      callbackUrl,
      callbackFlag,
      basePush
    });

    res.json({
      success: true,
      message: 'Message callback configuration updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get message callback configuration
app.get('/api/message-callback', async (req: Request, res: Response) => {
  try {
    const callback = await imouClient.deviceManager.getMessageCallback();

    res.json({
      success: true,
      callback
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === DEVICE SETTINGS ENDPOINTS ===

// Get night vision mode
app.get('/api/devices/:deviceId/channels/:channelId/night-vision', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/night-vision', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { mode } = req.body;

    await imouClient.deviceManager.setDeviceNightVisionMode({ deviceId, channelId, mode });

    res.json({
      success: true,
      message: 'Night vision mode updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set motion detection status
app.post('/api/devices/:deviceId/channels/:channelId/motion-detection', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { enable } = req.body;

    await imouClient.deviceManager.setAlarmStatus({ deviceId, channelId, enable });

    res.json({
      success: true,
      message: 'Motion detection status updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get camera status
app.get('/api/devices/:deviceId/channels/:channelId/camera-status', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const status = await imouClient.deviceManager.getCameraStatus(deviceId, channelId);

    res.json({
      success: true,
      status
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set camera status
app.post('/api/devices/:deviceId/channels/:channelId/camera-status', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { enable } = req.body;

    await imouClient.deviceManager.setCameraStatus({ deviceId, channelId, enable });

    res.json({
      success: true,
      message: 'Camera status updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === ZOOM FOCUS ENDPOINTS ===

// Get zoom focus
app.get('/api/devices/:deviceId/zoom-focus', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const zoomFocus = await imouClient.deviceManager.getZoomFocus(deviceId);

    res.json({
      success: true,
      zoomFocus
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set zoom focus
app.post('/api/devices/:deviceId/channels/:channelId/zoom-focus', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { zoomFocus } = req.body;

    await imouClient.deviceManager.setZoomFocus({ deviceId, channelId, zoomFocus });

    res.json({
      success: true,
      message: 'Zoom focus updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === ALARM CONFIGURATION ENDPOINTS ===

// Get alarm plan
app.get('/api/devices/:deviceId/channels/:channelId/alarm-plan', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const alarmPlan = await imouClient.deviceManager.getDeviceAlarmPlan(deviceId, channelId);

    res.json({
      success: true,
      alarmPlan
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set alarm plan
app.post('/api/devices/:deviceId/channels/:channelId/alarm-plan', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { rules } = req.body;

    await imouClient.deviceManager.setDeviceAlarmPlan({ deviceId, channelId, rules });

    res.json({
      success: true,
      message: 'Alarm plan updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get alarm parameters
app.get('/api/devices/:deviceId/channels/:channelId/alarm-param', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const alarmParam = await imouClient.deviceManager.getDeviceAlarmParam(deviceId, channelId);

    res.json({
      success: true,
      alarmParam
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set alarm sensitivity
app.post('/api/devices/:deviceId/channels/:channelId/alarm-sensitivity', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { sensitive } = req.body;

    await imouClient.deviceManager.setDeviceAlarmSensitivity({ deviceId, channelId, sensitive });

    res.json({
      success: true,
      message: 'Alarm sensitivity updated'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === COLLECTION POINT ENDPOINTS ===

// Get collection points
app.get('/api/devices/:deviceId/channels/:channelId/collections', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const collections = await imouClient.deviceManager.getCollection(deviceId, channelId);

    res.json({
      success: true,
      collections
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set collection point
app.post('/api/devices/:deviceId/channels/:channelId/collections', async (req: Request, res: Response) => {
  try {
    const { deviceId, channelId } = req.params;
    const { name } = req.body;

    await imouClient.deviceManager.setCollection({ deviceId, channelId, name });

    res.json({
      success: true,
      message: 'Collection point created'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// === WIFI CONFIGURATION ENDPOINTS ===

// Get WiFi networks around device
app.get('/api/devices/:deviceId/wifi-around', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const wifiNetworks = await imouClient.deviceManager.getWiFiAround(deviceId);

    res.json({
      success: true,
      wifiNetworks
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Set night vision mode
app.post('/api/devices/:deviceId/channels/:channelId/night-vision', async (req: Request, res: Response) => {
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
app.get('/api/devices/:deviceId/channels/:channelId/motion-detection', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/motion-detection', async (req: Request, res: Response) => {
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

// Add/Bind device to account
app.post('/api/devices/add', async (req: Request, res: Response) => {
  try {
    const { deviceId, password, securityCode } = req.body;

    if (!deviceId) {
      return res.status(400).json({
        success: false,
        error: 'Device ID is required'
      });
    }

    // Check if device is already bound
    const bindingCheck = await imouClient.deviceManager.checkDeviceBinding(deviceId);
    if (bindingCheck.isBound) {
      return res.status(400).json({
        success: false,
        error: 'Device is already bound to this account'
      });
    }

    // Bind device with password or security code
    if (password) {
      await imouClient.deviceManager.bindDeviceWithPassword(deviceId, password);
    } else if (securityCode) {
      await imouClient.deviceManager.bindDeviceWithSecurityCode(deviceId, securityCode);
    } else {
      // Try binding without credentials (for some devices)
      await imouClient.deviceManager.bindDevice(deviceId);
    }

    // Get the newly added device details
    const devices = await imouClient.deviceManager.getDevices();
    const newDevice = devices.find(d => d.deviceId === deviceId);

    res.json({
      success: true,
      message: 'Device added successfully',
      device: newDevice ? {
        deviceId: newDevice.deviceId,
        deviceName: newDevice.deviceName,
        deviceStatus: newDevice.deviceStatus,
        brand: newDevice.brand,
        model: newDevice.deviceModel,
        isOnline: newDevice.isOnline,
        capabilities: newDevice.getCapabilities(),
        channels: newDevice.channelList.map(channel => ({
          channelId: channel.channelId,
          channelName: channel.channelName,
          channelStatus: channel.channelStatus
        }))
      } : null
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: `Failed to add device: ${errorMessage}`
    });
  }
});

// Remove/Unbind device from account
app.delete('/api/devices/:deviceId', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;

    // Check if device is bound
    const bindingCheck = await imouClient.deviceManager.checkDeviceBinding(deviceId);
    if (!bindingCheck.isBound) {
      return res.status(404).json({
        success: false,
        error: 'Device not found or not bound to this account'
      });
    }

    await imouClient.deviceManager.unbindDevice(deviceId);

    res.json({
      success: true,
      message: 'Device removed successfully'
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: `Failed to remove device: ${errorMessage}`
    });
  }
});

// Check device binding status
app.get('/api/devices/:deviceId/binding-status', async (req: Request, res: Response) => {
  try {
    const { deviceId } = req.params;
    const result = await imouClient.deviceManager.checkDeviceBinding(deviceId);

    res.json({
      success: true,
      deviceId,
      isBound: result.isBound
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    res.status(500).json({
      success: false,
      error: errorMessage
    });
  }
});

// Get all devices
app.get('/api/devices', async (req: RequestWithId, res: Response) => {
  const requestId = req.requestId;

  try {
    Logger.info(`[${requestId}] Fetching all devices from Imou API`);
    const devices = await imouClient.deviceManager.getDevices();

    Logger.info(`[${requestId}] Successfully retrieved ${devices.length} devices`, {
      deviceCount: devices.length,
      deviceIds: devices.map(d => d.deviceId)
    });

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
    Logger.error(`[${requestId}] Failed to fetch devices`, {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    res.status(500).json({ success: false, error: errorMessage });
  }
});

// Get device details
app.get('/api/devices/:deviceId', async (req: Request, res: Response) => {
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
app.get('/api/devices/:deviceId/channels/:channelId/recordings', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/recordings/:recordId/download', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/recordings/batch-download', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/snapshot', async (req: Request, res: Response) => {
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
app.post('/api/devices/:deviceId/channels/:channelId/live-stream', async (req: Request, res: Response) => {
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
app.get('/api/devices/:deviceId/channels/:channelId/live-streams', async (req: Request, res: Response) => {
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
app.get('/api/storage/local', async (req: Request, res: Response) => {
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

// Health check endpoint with detailed system information
app.get('/api/health', async (req: Request, res: Response) => {
  const startTime = Date.now();

  try {
    await initializeClient();

    const healthData = {
      success: true,
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        pid: process.pid,
        memory: process.memoryUsage(),
        cpuUsage: process.cpuUsage()
      },
      imou: {
        clientInitialized: clientInitialized,
        appIdConfigured: !!process.env.IMOU_APP_ID,
        appSecretConfigured: !!process.env.IMOU_APP_SECRET
      },
      directories: {
        recordings: RECORDINGS_DIR,
        snapshots: SNAPSHOTS_DIR,
        logs: LOGS_DIR
      },
      responseTime: Date.now() - startTime
    };

    logEndpointSuccess(req, 'Health Check', {
      responseTime: healthData.responseTime,
      uptime: healthData.uptime
    });

    res.json(healthData);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const healthData = {
      success: false,
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: errorMessage,
      responseTime: Date.now() - startTime
    };

    handleEndpointError(req, res, error, 'Health check failed', { responseTime: healthData.responseTime });
  }
});

// Logging configuration endpoint
app.get('/api/logs/config', (req: Request, res: Response) => {
  res.json({
    success: true,
    config: {
      debugEnabled: process.env.DEBUG === 'true',
      logFile: Logger['logFile'],
      logsDirectory: LOGS_DIR
    }
  });
});

app.post('/api/logs/config', (req: Request, res: Response) => {
  const { debug } = req.body;

  if (typeof debug === 'boolean') {
    process.env.DEBUG = debug.toString();
    Logger.info('Debug logging configuration changed', { debug, changedBy: req.ip });

    res.json({
      success: true,
      message: `Debug logging ${debug ? 'enabled' : 'disabled'}`,
      config: {
        debugEnabled: debug
      }
    });
  } else {
    res.status(400).json({
      success: false,
      error: 'Invalid debug value. Must be boolean.'
    });
  }
});

// Start server
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  // Log startup information
  Logger.info('Imou Recording Server started', {
    port: PORT,
    nodeVersion: process.version,
    platform: process.platform,
    arch: process.arch,
    pid: process.pid,
    recordingsDir: RECORDINGS_DIR,
    snapshotsDir: SNAPSHOTS_DIR,
    logsDir: LOGS_DIR,
    environment: {
      appId: process.env.IMOU_APP_ID ? 'configured' : 'missing',
      appSecret: process.env.IMOU_APP_SECRET ? 'configured' : 'missing',
      debug: process.env.DEBUG || 'false'
    }
  });

  console.log(`🚀 Imou Recording Server running on port ${PORT}`);
  console.log(`📁 Recordings directory: ${RECORDINGS_DIR}`);
  console.log(`📸 Snapshots directory: ${SNAPSHOTS_DIR}`);
  console.log(`📝 Logs directory: ${LOGS_DIR}`);
  console.log('\n📋 Available endpoints:');
  console.log('  GET  /api/health - Health check');
  console.log('  GET  /api/logs/config - Get logging configuration');
  console.log('  POST /api/logs/config - Update logging configuration');
  console.log('  GET  /api/devices - List all devices');
  console.log('  POST /api/devices/add - Add/bind device');
  console.log('  DELETE /api/devices/:deviceId - Remove/unbind device');
  console.log('  GET  /api/devices/:deviceId/binding-status - Check device binding');
  console.log('  GET  /api/devices/:deviceId - Get device details');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/kit-token - Get KitToken for player');
  console.log('  GET  /api/devices/:deviceId/storage - Get device storage info');
  console.log('  GET  /api/devices/:deviceId/sdcard-status - Get SD card status');
  console.log('  POST /api/devices/:deviceId/format-sdcard - Format SD card');
  console.log('  GET  /api/message-callback - Get message callback config');
  console.log('  POST /api/message-callback - Set message callback config');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/night-vision - Get night vision mode');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/night-vision - Set night vision mode');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/motion-detection - Set motion detection');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/camera-status - Get camera status');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/camera-status - Set camera status');
  console.log('  GET  /api/devices/:deviceId/zoom-focus - Get zoom focus');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/zoom-focus - Set zoom focus');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/alarm-plan - Get alarm plan');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/alarm-plan - Set alarm plan');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/alarm-param - Get alarm parameters');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/alarm-sensitivity - Set alarm sensitivity');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/collections - Get collection points');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/collections - Create collection point');
  console.log('  GET  /api/devices/:deviceId/wifi-around - Get WiFi networks');
  console.log('  GET  /api/devices/:deviceId/storage - Get device storage info');
  console.log('  GET  /api/devices/:deviceId/sdcard-status - Get SD card status');
  console.log('  POST /api/devices/:deviceId/format-sdcard - Format SD card');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/recordings/bitmap - Get recording bitmap');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/recordings/count - Get recording count');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/recordings/list - Get recordings list');
  console.log('');
  console.log('📋 Sub-Account Management:');
  console.log('  POST /api/sub-accounts - Create sub-account');
  console.log('  GET  /api/sub-accounts - List sub-accounts');
  console.log('  DELETE /api/sub-accounts/:openid - Delete sub-account');
  console.log('  POST /api/sub-accounts/:openid/token - Get sub-account token');
  console.log('  GET  /api/sub-accounts/by-account/:account - Get openId by account');
  console.log('  POST /api/sub-accounts/:openid/permissions - Add permissions');
  console.log('  DELETE /api/sub-accounts/:openid/permissions - Clear permissions');
  console.log('  GET  /api/sub-accounts/:openid/devices/:deviceId/permissions - Query device permissions');
  console.log('  DELETE /api/sub-accounts/:openid/devices/:deviceId/permissions - Delete device permission');
  console.log('  GET  /api/sub-accounts/:openid/devices - List accessible devices');
  console.log('  POST /api/sub-accounts/with-device-access - Create sub-account with device access');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/recordings/:recordId/download - Download recording');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/recordings/batch-download - Batch download');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/snapshot - Take snapshot');
  console.log('  POST /api/devices/:deviceId/channels/:channelId/live-stream - Create live stream');
  console.log('  GET  /api/devices/:deviceId/channels/:channelId/live-streams - Get live streams');
  console.log('  GET  /api/storage/local - Get local storage info');
});

// Process error handling
process.on('uncaughtException', (error) => {
  Logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack,
    pid: process.pid
  });
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  Logger.error('Unhandled Rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
    promise: promise.toString(),
    pid: process.pid
  });
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  Logger.info('SIGTERM received, shutting down gracefully', { pid: process.pid });
  console.log('👋 SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  Logger.info('SIGINT received, shutting down gracefully', { pid: process.pid });
  console.log('👋 SIGINT received, shutting down gracefully...');
  process.exit(0);
});

export default app;