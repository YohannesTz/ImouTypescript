import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import { ImouDevice, ImouChannel } from '../models/ImouDevice';
import {
  DeviceListResponse,
  PaginationParams,
  PTZControlParams,

  DeviceStatusParams,
  DeviceStatusResponse,
  DeviceOnlineResponse,
  DeviceStorageResponse,
  LiveStreamResponse,
  DeviceSnapResponse,
  NightVisionParams,
  IoTDeviceParams,
  IoTDevicePropertiesResponse,
  IoTControlParams,
  DevicePowerInfo,
  PTZOperation,
  NightVisionMode
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Device manager for handling device operations
 */
export class ImouDeviceManager {
  constructor(private readonly apiClient: ImouOpenApiClient) {}

  /**
   * Get list of devices with pagination
   */
  async getDevices(params: PaginationParams = {}): Promise<ImouDevice[]> {
    const { page = 1, pageSize = 10 } = params;
    
    const requestParams = {
      [PARAM_KEYS.PAGE]: page,
      [PARAM_KEYS.PAGE_SIZE]: pageSize
    };

    const data = await this.apiClient.requestApi<DeviceListResponse>(
      API_ENDPOINTS.LIST_DEVICE_DETAILS,
      requestParams
    );

    if (data.count === 0) {
      return [];
    }

    const devices = data.deviceList.map(deviceData => {
      const device = new ImouDevice(
        deviceData.deviceId,
        deviceData.deviceName,
        deviceData.deviceStatus,
        deviceData.brand,
        deviceData.deviceModel || 'unknown'
      );

      // Set optional properties
      if (deviceData.deviceAbility) {
        device.setDeviceAbility(deviceData.deviceAbility);
      }
      if (deviceData.deviceVersion) {
        device.setDeviceVersion(deviceData.deviceVersion);
      }
      if (deviceData.productId) {
        device.setProductId(deviceData.productId);
      }
      if (deviceData.parentProductId) {
        device.setParentProductId(deviceData.parentProductId);
      }
      if (deviceData.parentDeviceId) {
        device.setParentDeviceId(deviceData.parentDeviceId);
      }
      if (deviceData.channelNum !== undefined) {
        device.setChannelNumber(deviceData.channelNum);
      }
      if (deviceData.multiFlag !== undefined) {
        device.setIsMulti(deviceData.multiFlag);
      }

      // Set channels
      if (deviceData.channelList) {
        const channels = deviceData.channelList.map(channelData => 
          new ImouChannel(
            String(channelData.channelId),
            channelData.channelName,
            channelData.channelStatus,
            channelData.channelAbility || device.deviceAbility
          )
        );
        device.setChannels(channels);
      }

      return device;
    });

    // If we got the full page size, there might be more devices
    if (data.count === pageSize) {
      const nextPageDevices = await this.getDevices({ page: page + 1, pageSize });
      devices.push(...nextPageDevices);
    }

    return devices;
  }

  /**
   * Control device PTZ (Pan-Tilt-Zoom)
   */
  async controlDevicePTZ(params: PTZControlParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.OPERATION]: params.operation,
      [PARAM_KEYS.DURATION]: params.duration
    };

    await this.apiClient.requestApi(API_ENDPOINTS.CONTROL_DEVICE_PTZ, requestParams);
  }

  /**
   * Modify device alarm status
   */
  async modifyDeviceAlarmStatus(
    deviceId: string,
    channelId: string,
    enabled: boolean
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      [PARAM_KEYS.ENABLE]: enabled
    };

    await this.apiClient.requestApi(API_ENDPOINTS.MODIFY_DEVICE_ALARM_STATUS, requestParams);
  }

  /**
   * Get device status
   */
  async getDeviceStatus(params: DeviceStatusParams): Promise<DeviceStatusResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.ENABLE_TYPE]: params.enableType
    };

    return this.apiClient.requestApi<DeviceStatusResponse>(
      API_ENDPOINTS.GET_DEVICE_STATUS,
      requestParams
    );
  }

  /**
   * Set device status
   */
  async setDeviceStatus(params: DeviceStatusParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.ENABLE_TYPE]: params.enableType,
      [PARAM_KEYS.ENABLE]: params.enable
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_DEVICE_STATUS, requestParams);
  }

  /**
   * Get device online status
   */
  async getDeviceOnlineStatus(deviceId: string): Promise<DeviceOnlineResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<DeviceOnlineResponse>(
      API_ENDPOINTS.GET_DEVICE_ONLINE,
      requestParams
    );
  }

  /**
   * Get device night vision mode
   */
  async getDeviceNightVisionMode(
    deviceId: string,
    channelId: string
  ): Promise<{ mode: NightVisionMode }> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<{ mode: NightVisionMode }>(
      API_ENDPOINTS.GET_DEVICE_NIGHT_VISION_MODE,
      requestParams
    );
  }

  /**
   * Set device night vision mode
   */
  async setDeviceNightVisionMode(params: NightVisionParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.MODE]: params.mode
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_DEVICE_NIGHT_VISION_MODE, requestParams);
  }

  /**
   * Get device storage information
   */
  async getDeviceStorage(deviceId: string): Promise<DeviceStorageResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<DeviceStorageResponse>(
      API_ENDPOINTS.DEVICE_STORAGE,
      requestParams
    );
  }

  /**
   * Restart device
   */
  async restartDevice(deviceId: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    await this.apiClient.requestApi(API_ENDPOINTS.RESTART_DEVICE, requestParams);
  }

  /**
   * Get live stream URL
   */
  async getStreamUrl(
    deviceId: string,
    channelId: string
  ): Promise<LiveStreamResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<LiveStreamResponse>(
      API_ENDPOINTS.GET_DEVICE_LIVE_INFO,
      requestParams
    );
  }

  /**
   * Create live stream URL
   */
  async createStreamUrl(
    deviceId: string,
    channelId: string,
    streamId: number = 0
  ): Promise<LiveStreamResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      [PARAM_KEYS.STREAM_ID]: streamId
    };

    return this.apiClient.requestApi<LiveStreamResponse>(
      API_ENDPOINTS.BIND_DEVICE_LIVE,
      requestParams
    );
  }

  /**
   * Get device snapshot
   */
  async getDeviceSnap(deviceId: string, channelId: string): Promise<DeviceSnapResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<DeviceSnapResponse>(
      API_ENDPOINTS.SET_DEVICE_SNAP,
      requestParams
    );
  }

  /**
   * Get IoT device properties
   */
  async getIoTDeviceProperties(params: IoTDeviceParams): Promise<IoTDevicePropertiesResponse> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.PRODUCT_ID]: params.productId,
      [PARAM_KEYS.PROPERTIES]: params.properties
    };

    return this.apiClient.requestApi<IoTDevicePropertiesResponse>(
      API_ENDPOINTS.GET_IOT_DEVICE_PROPERTIES,
      requestParams
    );
  }

  /**
   * Set IoT device properties
   */
  async setIoTDeviceProperties(params: IoTDeviceParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.PRODUCT_ID]: params.productId,
      [PARAM_KEYS.PROPERTIES]: params.properties
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_IOT_DEVICE_PROPERTIES, requestParams);
  }

  /**
   * Get device SD card status
   */
  async getDeviceSDCardStatus(deviceId: string): Promise<Record<string, unknown>> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi(API_ENDPOINTS.DEVICE_SD_CARD_STATUS, requestParams);
  }

  /**
   * Control IoT device
   */
  async iotDeviceControl(params: IoTControlParams): Promise<Record<string, unknown>> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.PRODUCT_ID]: params.productId,
      [PARAM_KEYS.REF]: params.ref,
      [PARAM_KEYS.CONTENT]: params.content
    };

    return this.apiClient.requestApi(API_ENDPOINTS.IOT_DEVICE_CONTROL, requestParams);
  }

  /**
   * Get device power information
   */
  async getDevicePowerInfo(deviceId: string): Promise<DevicePowerInfo> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<DevicePowerInfo>(
      API_ENDPOINTS.GET_DEVICE_POWER_INFO,
      requestParams
    );
  }

  /**
   * Convenience method to move PTZ up
   */
  async movePTZUp(deviceId: string, channelId: string, duration: number = 1000): Promise<void> {
    return this.controlDevicePTZ({
      deviceId,
      channelId,
      operation: PTZOperation.UP,
      duration
    });
  }

  /**
   * Convenience method to move PTZ down
   */
  async movePTZDown(deviceId: string, channelId: string, duration: number = 1000): Promise<void> {
    return this.controlDevicePTZ({
      deviceId,
      channelId,
      operation: PTZOperation.DOWN,
      duration
    });
  }

  /**
   * Convenience method to move PTZ left
   */
  async movePTZLeft(deviceId: string, channelId: string, duration: number = 1000): Promise<void> {
    return this.controlDevicePTZ({
      deviceId,
      channelId,
      operation: PTZOperation.LEFT,
      duration
    });
  }

  /**
   * Convenience method to move PTZ right
   */
  async movePTZRight(deviceId: string, channelId: string, duration: number = 1000): Promise<void> {
    return this.controlDevicePTZ({
      deviceId,
      channelId,
      operation: PTZOperation.RIGHT,
      duration
    });
  }

  /**
   * Bind device to account
   */
  async bindDevice(
    deviceId: string,
    code?: string,
    encryptCode?: string
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      ...(code && { code }),
      ...(encryptCode && { encryptCode })
    };

    await this.apiClient.requestApi(API_ENDPOINTS.BIND_DEVICE, requestParams);
  }

  /**
   * Unbind device from account
   */
  async unbindDevice(deviceId: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    await this.apiClient.requestApi(API_ENDPOINTS.UNBIND_DEVICE, requestParams);
  }

  /**
   * Check if device is bound
   */
  async checkDeviceBinding(deviceId: string): Promise<{ isBound: boolean }> {
    try {
      const devices = await this.getDevices();
      const device = devices.find(d => d.deviceId === deviceId);
      return { isBound: !!device };
    } catch (error) {
      return { isBound: false };
    }
  }

  /**
   * Convenience method to bind device with password
   */
  async bindDeviceWithPassword(deviceId: string, password: string): Promise<void> {
    await this.bindDevice(deviceId, password);
  }

  /**
   * Convenience method to bind device with security code
   */
  async bindDeviceWithSecurityCode(deviceId: string, securityCode: string): Promise<void> {
    await this.bindDevice(deviceId, securityCode);
  }
}