import { ImouClient } from '../src';

async function iotDeviceExample() {
  const client = new ImouClient({
    appId: 'your-app-id',
    appSecret: 'your-app-secret'
  });

  try {
    await client.initialize();
    console.log('✓ Client initialized');

    // Get devices
    const devices = await client.deviceManager.getDevices();
    console.log(`✓ Found ${devices.length} devices`);

    // Find IoT devices (devices with productId)
    const iotDevices = devices.filter(device => device.productId);
    console.log(`✓ Found ${iotDevices.length} IoT devices`);

    if (iotDevices.length === 0) {
      console.log('No IoT devices found');
      return;
    }

    const iotDevice = iotDevices[0];
    console.log(`\nWorking with IoT device: ${iotDevice.deviceName}`);
    console.log(`Product ID: ${iotDevice.productId}`);

    // Get device power info (for battery devices)
    if (iotDevice.hasCapability('Electric')) {
      try {
        const powerInfo = await client.deviceManager.getDevicePowerInfo(iotDevice.deviceId);
        console.log('✓ Power info:', powerInfo);
        
        if (powerInfo.electric !== undefined) {
          console.log(`  Battery level: ${powerInfo.electric}%`);
        }
      } catch (error) {
        console.log('⚠ Could not get power info:', error.message);
      }
    }

    // Get IoT device properties
    try {
      console.log('\n📊 Getting IoT device properties...');
      const properties = await client.deviceManager.getIoTDeviceProperties({
        deviceId: iotDevice.deviceId,
        productId: iotDevice.productId!,
        properties: ['battery', 'temperature', 'humidity', 'light']
      });
      
      console.log('✓ Device properties:', properties);
      
      // Display specific properties
      if (properties.properties) {
        Object.entries(properties.properties).forEach(([key, value]) => {
          console.log(`  ${key}: ${value}`);
        });
      }
    } catch (error) {
      console.log('⚠ Could not get IoT properties:', error.message);
    }

    // Control IoT device (example: turn on light)
    try {
      console.log('\n💡 Controlling IoT device...');
      
      // Example: Control light (if device supports it)
      await client.deviceManager.setIoTDeviceProperties({
        deviceId: iotDevice.deviceId,
        productId: iotDevice.productId!,
        properties: {
          light: true,
          brightness: 80
        }
      });
      console.log('✓ Light turned on with 80% brightness');

      // Wait a moment
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Turn off light
      await client.deviceManager.setIoTDeviceProperties({
        deviceId: iotDevice.deviceId,
        productId: iotDevice.productId!,
        properties: {
          light: false
        }
      });
      console.log('✓ Light turned off');
    } catch (error) {
      console.log('⚠ Could not control IoT device:', error.message);
    }

    // Device control using service calls
    try {
      console.log('\n🔧 Using IoT device control service...');
      
      // Example: Restart device service
      const controlResult = await client.deviceManager.iotDeviceControl({
        deviceId: iotDevice.deviceId,
        productId: iotDevice.productId!,
        ref: '2300', // Restart service reference
        content: {
          action: 'restart'
        }
      });
      
      console.log('✓ Device control executed:', controlResult);
    } catch (error) {
      console.log('⚠ Device control failed:', error.message);
    }

    // Monitor device properties over time
    console.log('\n📈 Monitoring device properties for 30 seconds...');
    const monitoringInterval = setInterval(async () => {
      try {
        const properties = await client.deviceManager.getIoTDeviceProperties({
          deviceId: iotDevice.deviceId,
          productId: iotDevice.productId!,
          properties: ['battery', 'temperature', 'humidity']
        });
        
        const timestamp = new Date().toLocaleTimeString();
        console.log(`[${timestamp}] Properties:`, properties.properties);
      } catch (error) {
        console.log(`[${new Date().toLocaleTimeString()}] Monitoring error:`, error.message);
      }
    }, 5000);

    // Stop monitoring after 30 seconds
    setTimeout(() => {
      clearInterval(monitoringInterval);
      console.log('✅ Monitoring stopped');
    }, 30000);

  } catch (error) {
    console.error('❌ Error:', error.message);
    if (error.code) {
      console.error('Error code:', error.code);
    }
  }
}

// Run the example
if (require.main === module) {
  iotDeviceExample().catch(console.error);
}

export { iotDeviceExample };