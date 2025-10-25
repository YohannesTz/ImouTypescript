import { ImouClient, PTZOperation } from '../src';

async function basicExample() {
  // Initialize client with your credentials
  const client = new ImouClient({
    appId: 'your-app-id',
    appSecret: 'your-app-secret'
  });

  try {
    // Initialize and authenticate
    console.log('Initializing client...');
    await client.initialize();
    console.log('✓ Client initialized successfully');

    // Get all devices
    console.log('Fetching devices...');
    const devices = await client.deviceManager.getDevices();
    console.log(`✓ Found ${devices.length} devices`);

    if (devices.length === 0) {
      console.log('No devices found');
      return;
    }

    // Display device information
    devices.forEach((device, index) => {
      console.log(`\nDevice ${index + 1}:`);
      console.log(`  ID: ${device.deviceId}`);
      console.log(`  Name: ${device.deviceName}`);
      console.log(`  Status: ${device.deviceStatus}`);
      console.log(`  Brand: ${device.brand}`);
      console.log(`  Model: ${device.deviceModel}`);
      console.log(`  Is IPC: ${device.isIpc}`);
      console.log(`  Capabilities: ${device.getCapabilities().join(', ')}`);
      
      if (device.channelList.length > 0) {
        console.log(`  Channels: ${device.channelList.length}`);
        device.channelList.forEach((channel, channelIndex) => {
          console.log(`    Channel ${channelIndex + 1}: ${channel.channelName} (${channel.channelId})`);
        });
      }
    });

    // Work with the first device
    const firstDevice = devices[0];
    const firstChannel = firstDevice.getFirstChannel();

    if (!firstChannel) {
      console.log('No channels found for the first device');
      return;
    }

    console.log(`\nWorking with device: ${firstDevice.deviceName}`);

    // Check device online status
    const onlineStatus = await client.deviceManager.getDeviceOnlineStatus(firstDevice.deviceId);
    console.log(`✓ Device online status: ${onlineStatus.onLine ? 'Online' : 'Offline'}`);

    // Get device storage info (if supported)
    if (firstDevice.hasCapability('LocalStorage')) {
      try {
        const storage = await client.deviceManager.getDeviceStorage(firstDevice.deviceId);
        console.log('✓ Storage info retrieved');
        storage.channels.forEach((channel, index) => {
          const usedGB = (channel.usedBytes / (1024 * 1024 * 1024)).toFixed(2);
          const totalGB = (channel.totalBytes / (1024 * 1024 * 1024)).toFixed(2);
          console.log(`  Channel ${index + 1}: ${usedGB}GB / ${totalGB}GB used`);
        });
      } catch (error) {
        console.log('⚠ Could not retrieve storage info:', error.message);
      }
    }

    // PTZ control (if supported)
    if (firstDevice.hasCapability('PTZ') || firstDevice.hasCapability('PT')) {
      console.log('\n🎮 PTZ Control Demo:');
      
      try {
        console.log('Moving camera up...');
        await client.deviceManager.movePTZUp(firstDevice.deviceId, firstChannel.channelId, 1000);
        console.log('✓ Moved up');

        // Wait a moment
        await new Promise(resolve => setTimeout(resolve, 2000));

        console.log('Moving camera down...');
        await client.deviceManager.movePTZDown(firstDevice.deviceId, firstChannel.channelId, 1000);
        console.log('✓ Moved down');
      } catch (error) {
        console.log('⚠ PTZ control failed:', error.message);
      }
    }

    // Get night vision mode (if supported)
    if (firstDevice.hasCapability('NVM')) {
      try {
        const nightVision = await client.deviceManager.getDeviceNightVisionMode(
          firstDevice.deviceId,
          firstChannel.channelId
        );
        console.log(`✓ Night vision mode: ${nightVision.mode}`);
      } catch (error) {
        console.log('⚠ Could not get night vision mode:', error.message);
      }
    }

    // Get live stream URL
    try {
      console.log('\n📹 Getting live stream...');
      const streamInfo = await client.deviceManager.getStreamUrl(
        firstDevice.deviceId,
        firstChannel.channelId
      );
      
      if (streamInfo.streams && streamInfo.streams.length > 0) {
        console.log('✓ Live stream URL:', streamInfo.streams[0].hls?.url);
      } else {
        console.log('⚠ No stream available');
      }
    } catch (error) {
      console.log('⚠ Could not get stream URL:', error.message);
    }

    // Get device snapshot
    try {
      console.log('\n📸 Taking snapshot...');
      const snapshot = await client.deviceManager.getDeviceSnap(
        firstDevice.deviceId,
        firstChannel.channelId
      );
      console.log('✓ Snapshot URL:', snapshot.url);
    } catch (error) {
      console.log('⚠ Could not take snapshot:', error.message);
    }

    // Motion detection control (if supported)
    if (firstDevice.hasCapability('AlarmMD') || firstDevice.hasCapability('MobileDetect')) {
      try {
        console.log('\n🚨 Motion Detection Control:');
        
        // Get current status
        const motionStatus = await client.deviceManager.getDeviceStatus({
          deviceId: firstDevice.deviceId,
          channelId: firstChannel.channelId,
          enableType: 'motionDetect'
        });
        console.log('✓ Current motion detection status:', motionStatus.status);

        // Toggle motion detection (example)
        const newStatus = motionStatus.status !== 'true';
        await client.deviceManager.setDeviceStatus({
          deviceId: firstDevice.deviceId,
          channelId: firstChannel.channelId,
          enableType: 'motionDetect',
          enable: newStatus
        });
        console.log(`✓ Motion detection ${newStatus ? 'enabled' : 'disabled'}`);
      } catch (error) {
        console.log('⚠ Motion detection control failed:', error.message);
      }
    }

    console.log('\n✅ Demo completed successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

// Run the example
if (require.main === module) {
  basicExample().catch(console.error);
}

export { basicExample };