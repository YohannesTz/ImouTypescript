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
  NightVisionMode,
  DeviceSDCardStatusResponse,
  RecoverSDCardResponse,
  MessageCallbackParams,
  MessageCallbackResponse,
  AlarmStatusParams,
  DeviceCameraStatusResponse,
  DeviceCameraStatusParams,
  DeviceOSDParams,
  DeviceOSDResponse,
  FrameReverseParams,
  FrameReverseResponse,
  FillLightSensitivityParams,
  FillLightSensitivityResponse,
  ZoomFocusResponse,
  ZoomFocusParams,
  AlarmPlanResponse,
  AlarmPlanParams,
  AlarmParamResponse,
  AlarmSensitivityParams,
  AlarmRegionParams,
  CollectionResponse,
  CollectionParams,
  CollectionTurnParams,
  CruiseResponse,
  CruiseParams,
  WiFiAroundResponse,
  WiFiControlParams,
  CurrentWiFiResponse,
  TimeZoneParams,
  TimeZoneResponse,
  LocalRecordPlanResponse,
  LocalRecordPlanParams,
  LocalRecordStreamResponse,
  LocalRecordStreamParams,
  LocalRecordBitmapParams,
  LocalRecordBitmapResponse,
  LocalRecordNumParams,
  LocalRecordNumResponse,
  LocalRecordsParams,
  LocalRecordsResponse
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Device manager for handling device operations
 */
export class ImouDeviceManager {
  constructor(private readonly apiClient: ImouOpenApiClient) { }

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

  /**
   * Get device storage capacity information
   */
  async getDeviceStorage(deviceId: string): Promise<DeviceStorageResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<DeviceStorageResponse>(
      API_ENDPOINTS.DEVICE_STORAGE,
      requestParams
    );
  }

  /**
   * Get device SD card status
   */
  async getDeviceSDCardStatus(deviceId: string): Promise<DeviceSDCardStatusResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<DeviceSDCardStatusResponse>(
      API_ENDPOINTS.DEVICE_SDCARD_STATUS,
      requestParams
    );
  }

  /**
   * Format device SD card
   */
  async formatDeviceSDCard(deviceId: string): Promise<RecoverSDCardResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<RecoverSDCardResponse>(
      API_ENDPOINTS.RECOVER_SDCARD,
      requestParams
    );
  }

  /**
   * Set message callback configuration
   */
  async setMessageCallback(params: MessageCallbackParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      status: params.status,
      ...(params.callbackUrl && { callbackUrl: params.callbackUrl }),
      ...(params.callbackFlag && { callbackFlag: params.callbackFlag }),
      ...(params.basePush && { basePush: params.basePush })
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_MESSAGE_CALLBACK,
      requestParams
    );
  }

  /**
   * Get message callback configuration
   */
  async getMessageCallback(): Promise<MessageCallbackResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token
    };

    return this.apiClient.requestApi<MessageCallbackResponse>(
      API_ENDPOINTS.GET_MESSAGE_CALLBACK,
      requestParams
    );
  }

  // === DEVICE CONFIGURATION METHODS ===

  /**
   * Get device OSD configuration
   */
  async getDeviceOSD(deviceId: string, channelId: string): Promise<DeviceOSDResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<DeviceOSDResponse>(
      API_ENDPOINTS.GET_DEVICE_OSD,
      requestParams
    );
  }

  /**
   * Set device OSD configuration
   */
  async setDeviceOSD(params: DeviceOSDParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      osdInfo: params.osdInfo
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_DEVICE_OSD,
      requestParams
    );
  }

  /**
   * Get frame reverse status
   */
  async getFrameReverseStatus(deviceId: string, channelId: string): Promise<FrameReverseResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<FrameReverseResponse>(
      API_ENDPOINTS.GET_FRAME_REVERSE_STATUS,
      requestParams
    );
  }

  /**
   * Set frame reverse status
   */
  async setFrameReverseStatus(params: FrameReverseParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.ENABLE]: params.enable
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_FRAME_REVERSE_STATUS,
      requestParams
    );
  }

  /**
   * Get fill light sensitivity
   */
  async getFillLightSensitivity(deviceId: string, channelId: string): Promise<FillLightSensitivityResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<FillLightSensitivityResponse>(
      API_ENDPOINTS.GET_FILL_LIGHT_SENSITIVITY,
      requestParams
    );
  }

  /**
   * Set fill light sensitivity
   */
  async setFillLightSensitivity(params: FillLightSensitivityParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      sensitivity: params.sensitivity
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_FILL_LIGHT_SENSITIVITY,
      requestParams
    );
  }

  /**
   * Set device alarm status (motion detection) - Enhanced version
   */
  async setAlarmStatus(params: AlarmStatusParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.ENABLE]: params.enable
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.MODIFY_DEVICE_ALARM_STATUS,
      requestParams
    );
  }

  /**
   * Get device camera status - Enhanced version
   */
  async getCameraStatus(deviceId: string, channelId: string): Promise<DeviceCameraStatusResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<DeviceCameraStatusResponse>(
      API_ENDPOINTS.GET_DEVICE_STATUS,
      requestParams
    );
  }

  /**
   * Set device camera status - Enhanced version
   */
  async setCameraStatus(params: DeviceCameraStatusParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.ENABLE]: params.enable
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_DEVICE_STATUS,
      requestParams
    );
  }

  // === ZOOM FOCUS METHODS ===

  /**
   * Get device zoom focus
   */
  async getZoomFocus(deviceId: string): Promise<ZoomFocusResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<ZoomFocusResponse>(
      API_ENDPOINTS.GET_ZOOM_FOCUS,
      requestParams
    );
  }

  /**
   * Set device zoom focus
   */
  async setZoomFocus(params: ZoomFocusParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      zoomFocus: params.zoomFocus
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_ZOOM_FOCUS,
      requestParams
    );
  }

  // === ALARM CONFIGURATION METHODS ===

  /**
   * Get device alarm plan
   */
  async getDeviceAlarmPlan(deviceId: string, channelId: string): Promise<AlarmPlanResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<AlarmPlanResponse>(
      API_ENDPOINTS.GET_DEVICE_ALARM_PLAN,
      requestParams
    );
  }

  /**
   * Set device alarm plan
   */
  async setDeviceAlarmPlan(params: AlarmPlanParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      rules: params.rules
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_DEVICE_ALARM_PLAN,
      requestParams
    );
  }

  /**
   * Get device alarm parameters
   */
  async getDeviceAlarmParam(deviceId: string, channelId: string): Promise<AlarmParamResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<AlarmParamResponse>(
      API_ENDPOINTS.GET_DEVICE_ALARM_PARAM,
      requestParams
    );
  }

  /**
   * Set device alarm sensitivity
   */
  async setDeviceAlarmSensitivity(params: AlarmSensitivityParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      sensitive: params.sensitive
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_DEVICE_ALARM_SENSITIVITY,
      requestParams
    );
  }

  /**
   * Set device alarm region
   */
  async setDeviceAlarmRegion(params: AlarmRegionParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      region: params.region
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_DEVICE_ALARM_REGION,
      requestParams
    );
  }

  // === COLLECTION POINT METHODS ===

  /**
   * Get collection points
   */
  async getCollection(deviceId: string, channelId: string): Promise<CollectionResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<CollectionResponse>(
      API_ENDPOINTS.GET_COLLECTION,
      requestParams
    );
  }

  /**
   * Set collection point
   */
  async setCollection(params: CollectionParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      name: params.name
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_COLLECTION,
      requestParams
    );
  }

  /**
   * Delete collection point
   */
  async deleteCollection(params: CollectionParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      name: params.name
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.DELETE_COLLECTION,
      requestParams
    );
  }

  /**
   * Modify collection point
   */
  async modifyCollection(params: CollectionParams & { newName: string }): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      name: params.name,
      newName: params.newName
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.MODIFY_COLLECTION,
      requestParams
    );
  }

  /**
   * Turn to collection point
   */
  async turnCollection(params: CollectionTurnParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      name: params.name
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.TURN_COLLECTION,
      requestParams
    );
  }

  // === CRUISE CONFIGURATION METHODS ===

  /**
   * Get time cruise plan
   */
  async getTimeCruisePlan(deviceId: string, channelId: string): Promise<CruiseResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<CruiseResponse>(
      API_ENDPOINTS.GET_TIME_CRUISE_PLAN,
      requestParams
    );
  }

  /**
   * Set time cruise plan
   */
  async setTimeCruisePlan(params: CruiseParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      plans: params.plans
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_TIME_CRUISE_PLAN,
      requestParams
    );
  }

  // === WIFI CONFIGURATION METHODS ===

  /**
   * Get WiFi networks around device
   */
  async getWiFiAround(deviceId: string): Promise<WiFiAroundResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<WiFiAroundResponse>(
      API_ENDPOINTS.WIFI_AROUND,
      requestParams
    );
  }

  /**
   * Control device WiFi connection
   */
  async controlDeviceWiFi(params: WiFiControlParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      ssid: params.ssid,
      ...(params.password && { password: params.password })
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.CONTROL_DEVICE_WIFI,
      requestParams
    );
  }

  /**
   * Get current device WiFi
   */
  async getCurrentDeviceWiFi(deviceId: string): Promise<CurrentWiFiResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<CurrentWiFiResponse>(
      API_ENDPOINTS.CURRENT_DEVICE_WIFI,
      requestParams
    );
  }

  // === TIMEZONE CONFIGURATION METHODS ===

  /**
   * Set device timezone by day
   */
  async setTimeZoneByDay(params: TimeZoneParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      areaIndex: params.areaIndex,
      timeZone: params.timeZone,
      ...(params.beginSunTime && { beginSunTime: params.beginSunTime }),
      ...(params.endSunTime && { endSunTime: params.endSunTime })
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.TIME_ZONE_CONFIG_BY_DAY,
      requestParams
    );
  }

  /**
   * Set device timezone by week
   */
  async setTimeZoneByWeek(params: TimeZoneParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      areaIndex: params.areaIndex,
      timeZone: params.timeZone,
      ...(params.beginSunTime && { beginSunTime: params.beginSunTime }),
      ...(params.endSunTime && { endSunTime: params.endSunTime })
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.TIME_ZONE_CONFIG_BY_WEEK,
      requestParams
    );
  }

  /**
   * Get device timezone by day
   */
  async getTimeZoneByDay(deviceId: string): Promise<TimeZoneResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<TimeZoneResponse>(
      API_ENDPOINTS.TIME_ZONE_QUERY_BY_DAY,
      requestParams
    );
  }

  /**
   * Get device timezone by week
   */
  async getTimeZoneByWeek(deviceId: string): Promise<TimeZoneResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<TimeZoneResponse>(
      API_ENDPOINTS.TIME_ZONE_QUERY_BY_WEEK,
      requestParams
    );
  }

  // === LOCAL RECORDING CONFIGURATION METHODS ===

  /**
   * Set local record plan rules
   */
  async setLocalRecordPlanRules(params: LocalRecordPlanParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      rules: params.rules
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_LOCAL_RECORD_PLAN_RULES,
      requestParams
    );
  }

  /**
   * Query local record plan
   */
  async queryLocalRecordPlan(deviceId: string, channelId: string): Promise<LocalRecordPlanResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<LocalRecordPlanResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_PLAN,
      requestParams
    );
  }

  /**
   * Set local record stream
   */
  async setLocalRecordStream(params: LocalRecordStreamParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      streamType: params.streamType
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.SET_LOCAL_RECORD_STREAM,
      requestParams
    );
  }

  /**
   * Query local record stream
   */
  async queryLocalRecordStream(deviceId: string, channelId: string): Promise<LocalRecordStreamResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<LocalRecordStreamResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_STREAM,
      requestParams
    );
  }

  // === LOCAL RECORDING QUERY METHODS ===

  /**
   * Query local record bitmap for a specific month
   */
  async queryLocalRecordBitmap(params: LocalRecordBitmapParams): Promise<LocalRecordBitmapResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      year: params.year,
      month: params.month
    };

    return this.apiClient.requestApi<LocalRecordBitmapResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_BITMAP,
      requestParams
    );
  }

  /**
   * Query local record count
   */
  async queryLocalRecordNum(params: LocalRecordNumParams): Promise<LocalRecordNumResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      ...(params.type && { type: params.type })
    };

    return this.apiClient.requestApi<LocalRecordNumResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_NUM,
      requestParams
    );
  }

  /**
   * Query local records with pagination
   */
  async queryLocalRecords(params: LocalRecordsParams): Promise<LocalRecordsResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      queryRange: params.queryRange,
      ...(params.type && { type: params.type })
    };

    return this.apiClient.requestApi<LocalRecordsResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORDS,
      requestParams
    );
  }
}