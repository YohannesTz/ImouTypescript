import { ImouClient } from '../src';
import * as path from 'path';

async function comprehensiveExample() {
  // Initialize client with your credentials
  const client = new ImouClient({
    appId: 'your-app-id',
    appSecret: 'your-app-secret'
  });

  try {
    // Initialize and authenticate
    console.log('🔐 Initializing client...');
    await client.initialize();
    console.log('✅ Client initialized successfully');

    // === DEVICE MANAGEMENT ===
    console.log('\n📱 === DEVICE MANAGEMENT ===');
    
    // Get all devices
    const devices = await client.deviceManager.getDevices();
    console.log(`✅ Found ${devices.length} devices`);

    if (devices.length === 0) {
      console.log('⚠️  No devices found. Demonstrating device binding...');
      
      // Example: Bind a new device
      try {
        await client.deviceManager.bindDevice('DEVICE_SERIAL_HERE', 'device_password');
        console.log('✅ Device bound successfully');
      } catch (error) {
        console.log('⚠️  Device binding failed (expected without real device):', error.message);
      }
    }

    const firstDevice = devices[0];
    if (!firstDevice) {
      console.log('⚠️  No device available for further operations');
      return;
    }

    const firstChannel = firstDevice.getFirstChannel();
    if (!firstChannel) {
      console.log('⚠️  No channel available for device operations');
      return;
    }

    console.log(`🎯 Working with device: ${firstDevice.deviceName} (${firstDevice.deviceId})`);

    // === SUB-ACCOUNT MANAGEMENT ===
    console.log('\n👥 === SUB-ACCOUNT MANAGEMENT ===');
    
    try {
      // Create a sub-account
      const subAccount = await client.subAccountManager.createSubAccount('test@example.com');
      console.log(`✅ Created sub-account with openId: ${subAccount.openId}`);

      // Grant device access to sub-account
      await client.subAccountManager.grantDeviceAccess(
        subAccount.openId,
        firstDevice.deviceId,
        firstChannel.channelId,
        ['Live', 'RecordReplay']
      );
      console.log('✅ Granted device access to sub-account');

      // Get sub-account token
      const subAccountToken = await client.subAccountManager.getSubAccountToken(subAccount.openId);
      console.log(`✅ Sub-account token expires in: ${subAccountToken.expireTime} seconds`);

      // List all sub-accounts
      const subAccounts = await client.subAccountManager.listSubAccounts();
      console.log(`✅ Total sub-accounts: ${subAccounts.length}`);

      // Clean up - delete the test sub-account
      await client.subAccountManager.deleteSubAccount(subAccount.openId);
      console.log('✅ Cleaned up test sub-account');
    } catch (error) {
      console.log('⚠️  Sub-account operations failed:', error.message);
    }

    // === LIVE STREAMING ===
    console.log('\n📺 === LIVE STREAMING ===');
    
    try {
      // Create live stream
      const liveStream = await client.liveStreamManager.createLiveStream({
        deviceId: firstDevice.deviceId,
        channelId: firstChannel.channelId,
        streamId: 0
      });
      console.log(`✅ Created live stream with token: ${liveStream.token}`);

      // Set live stream schedule (9 AM to 6 PM on weekdays)
      await client.liveStreamManager.setLiveSchedule(
        liveStream.token,
        '09:00:00',
        '18:00:00',
        'Monday,Tuesday,Wednesday,Thursday,Friday'
      );
      console.log('✅ Set live stream schedule');

      // Enable live stream
      await client.liveStreamManager.enableLiveStream(liveStream.token);
      console.log('✅ Enabled live stream');

      // Check live stream status
      const isActive = await client.liveStreamManager.isLiveStreamActive(liveStream.token);
      console.log(`✅ Live stream active: ${isActive}`);

      // Get all live streams for device
      const deviceStreams = await client.liveStreamManager.getDeviceLiveStreams(
        firstDevice.deviceId,
        firstChannel.channelId
      );
      console.log(`✅ Device has ${deviceStreams.length} live streams`);

      // Clean up - delete live stream
      await client.liveStreamManager.deleteLiveStream(liveStream.token);
      console.log('✅ Cleaned up live stream');
    } catch (error) {
      console.log('⚠️  Live streaming operations failed:', error.message);
    }

    // === CLOUD STORAGE ===
    console.log('\n☁️  === CLOUD STORAGE ===');
    
    try {
      // Get cloud storage status
      const cloudStatus = await client.cloudStorageManager.getCloudStorageStatus(firstDevice.deviceId);
      console.log(`✅ Cloud storage enabled: ${cloudStatus.isEnabled}`);
      console.log(`✅ Available strategies: ${cloudStatus.strategies.length}`);

      // Get unused cloud storage options
      const unusedStorage = await client.cloudStorageManager.getUnusedCloudStorageList();
      console.log(`✅ Unused cloud storage options: ${unusedStorage.length}`);

      // Get cloud storage statistics
      const stats = await client.cloudStorageManager.getCloudStorageStats();
      console.log(`✅ Cloud storage stats:`, stats);

      if (unusedStorage.length > 0) {
        // Setup cloud storage with 3-day retention
        try {
          const strategy = await client.cloudStorageManager.setupCloudStorage(
            firstDevice.deviceId,
            firstChannel.channelId,
            3
          );
          console.log(`✅ Set up cloud storage with ${strategy.recordSaveDays} days retention`);

          // Disable cloud storage
          await client.cloudStorageManager.disableDeviceCloudStorage(
            firstDevice.deviceId,
            firstChannel.channelId
          );
          console.log('✅ Disabled cloud storage');
        } catch (error) {
          console.log('⚠️  Cloud storage setup failed:', error.message);
        }
      }
    } catch (error) {
      console.log('⚠️  Cloud storage operations failed:', error.message);
    }

    // === RECORDING MANAGEMENT ===
    console.log('\n🎬 === RECORDING MANAGEMENT ===');
    
    try {
      const now = new Date();
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      
      const beginTime = yesterday.toISOString().slice(0, 19).replace('T', ' ');
      const endTime = now.toISOString().slice(0, 19).replace('T', ' ');

      // Query local recordings
      const localRecords = await client.recordingManager.queryLocalRecords({
        deviceId: firstDevice.deviceId,
        channelId: firstChannel.channelId,
        beginTime,
        endTime,
        queryRange: '1-10'
      });
      console.log(`✅ Found ${localRecords.length} local recordings`);

      // Query cloud recordings
      const cloudRecords = await client.recordingManager.queryCloudRecords({
        deviceId: firstDevice.deviceId,
        channelId: firstChannel.channelId,
        beginTime,
        endTime,
        queryRange: '1-10'
      });
      console.log(`✅ Found ${cloudRecords.length} cloud recordings`);

      // Get recording counts
      const localCount = await client.recordingManager.queryLocalRecordNum({
        deviceId: firstDevice.deviceId,
        channelId: firstChannel.channelId,
        beginTime,
        endTime
      });
      console.log(`✅ Total local recordings: ${localCount.count}`);

      // Setup continuous recording
      if (firstDevice.hasCapability('LocalRecord')) {
        await client.recordingManager.setupContinuousRecording(
          firstDevice.deviceId,
          firstChannel.channelId,
          'main'
        );
        console.log('✅ Set up continuous recording');

        // Query recording plan
        const plan = await client.recordingManager.queryLocalRecordPlan(
          firstDevice.deviceId,
          firstChannel.channelId
        );
        console.log(`✅ Recording plan has ${plan.rules.length} rules`);
      }

      // Download recordings (if any exist)
      if (localRecords.length > 0) {
        console.log('\n💾 Downloading recordings...');
        const downloadDir = path.join(__dirname, '../downloads');
        
        try {
          const downloadedFiles = await client.recordingManager.batchDownloadRecordings(
            localRecords.slice(0, 2), // Download first 2 recordings
            downloadDir,
            firstDevice.deviceId,
            firstChannel.channelId
          );
          console.log(`✅ Downloaded ${downloadedFiles.length} recordings to ${downloadDir}`);
        } catch (error) {
          console.log('⚠️  Recording download failed (expected - download URLs not implemented):', error.message);
        }
      }
    } catch (error) {
      console.log('⚠️  Recording operations failed:', error.message);
    }

    // === DEVICE CONTROL ===
    console.log('\n🎮 === DEVICE CONTROL ===');
    
    // PTZ control (if supported)
    if (firstDevice.hasCapability('PTZ') || firstDevice.hasCapability('PT')) {
      try {
        console.log('Moving camera up...');
        await client.deviceManager.movePTZUp(firstDevice.deviceId, firstChannel.channelId, 1000);
        console.log('✅ Moved camera up');

        await new Promise(resolve => setTimeout(resolve, 2000));

        console.log('Moving camera down...');
        await client.deviceManager.movePTZDown(firstDevice.deviceId, firstChannel.channelId, 1000);
        console.log('✅ Moved camera down');
      } catch (error) {
        console.log('⚠️  PTZ control failed:', error.message);
      }
    }

    // Take snapshot
    try {
      const snapshot = await client.deviceManager.getDeviceSnap(
        firstDevice.deviceId,
        firstChannel.channelId
      );
      console.log('✅ Snapshot URL:', snapshot.url);
    } catch (error) {
      console.log('⚠️  Snapshot failed:', error.message);
    }

    // === DEVICE CONFIGURATION ===
    console.log('\n⚙️  === DEVICE CONFIGURATION ===');
    
    // Night vision mode
    if (firstDevice.hasCapability('NVM')) {
      try {
        const nightVision = await client.deviceManager.getDeviceNightVisionMode(
          firstDevice.deviceId,
          firstChannel.channelId
        );
        console.log(`✅ Night vision mode: ${nightVision.mode}`);
      } catch (error) {
        console.log('⚠️  Night vision query failed:', error.message);
      }
    }

    // Motion detection
    if (firstDevice.hasCapability('AlarmMD') || firstDevice.hasCapability('MobileDetect')) {
      try {
        const motionStatus = await client.deviceManager.getDeviceStatus({
          deviceId: firstDevice.deviceId,
          channelId: firstChannel.channelId,
          enableType: 'motionDetect'
        });
        console.log(`✅ Motion detection status: ${motionStatus.status}`);
      } catch (error) {
        console.log('⚠️  Motion detection query failed:', error.message);
      }
    }

    console.log('\n🎉 === COMPREHENSIVE DEMO COMPLETED ===');
    console.log('All major functionality has been demonstrated!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

// Run the example
if (require.main === module) {
  comprehensiveExample().catch(console.error);
}

export { comprehensiveExample };