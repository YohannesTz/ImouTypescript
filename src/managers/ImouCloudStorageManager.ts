import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import {
  CloudStorageStrategy,
  CloudStorageParams,
  CloudStorageListResponse
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Cloud storage manager for handling cloud storage operations
 */
export class ImouCloudStorageManager {
  constructor(private readonly apiClient: ImouOpenApiClient) {}

  /**
   * Enable cloud storage for device
   */
  async enableCloudStorage(params: CloudStorageParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      strategyId: params.strategyId,
      ...(params.deviceCloudId && { deviceCloudId: params.deviceCloudId })
    };

    await this.apiClient.requestApi(API_ENDPOINTS.OPEN_CLOUD_RECORD, requestParams);
  }

  /**
   * Get current device cloud storage info
   */
  async getDeviceCloudStorage(deviceId: string): Promise<CloudStorageStrategy> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    return this.apiClient.requestApi<CloudStorageStrategy>(
      API_ENDPOINTS.GET_DEVICE_CLOUD,
      requestParams
    );
  }

  /**
   * Get all cloud storage services under device channel
   */
  async getDeviceCloudStorageList(deviceId: string): Promise<CloudStorageStrategy[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId
    };

    const response = await this.apiClient.requestApi<CloudStorageListResponse>(
      API_ENDPOINTS.DEVICE_CLOUD_LIST,
      requestParams
    );

    return response.strategies || [];
  }

  /**
   * Unbind device cloud storage
   */
  async unbindDeviceCloudStorage(deviceCloudId: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      deviceCloudId: deviceCloudId
    };

    await this.apiClient.requestApi(API_ENDPOINTS.UNBIND_DEVICE_CLOUD, requestParams);
  }

  /**
   * Get list of unused cloud storage services
   */
  async getUnusedCloudStorageList(): Promise<CloudStorageStrategy[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token
    };

    const response = await this.apiClient.requestApi<CloudStorageListResponse>(
      API_ENDPOINTS.UNUSED_CLOUD_LIST,
      requestParams
    );

    return response.strategies || [];
  }

  /**
   * Query remaining cloud storage activation calls
   */
  async queryCloudRecordCallNum(strategyId: string): Promise<{ remainingCalls: number }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      strategyId: strategyId
    };

    return this.apiClient.requestApi<{ remainingCalls: number }>(
      API_ENDPOINTS.QUERY_CLOUD_RECORD_CALL_NUM,
      requestParams
    );
  }

  /**
   * Set cloud storage service switch for device
   */
  async setStorageStrategy(
    deviceId: string,
    channelId: string,
    enable: boolean
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      [PARAM_KEYS.ENABLE]: enable
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_STORAGE_STRATEGY, requestParams);
  }

  /**
   * Set all cloud storage service switches for device
   */
  async setAllStorageStrategy(deviceId: string, enable: boolean): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.ENABLE]: enable
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_ALL_STORAGE_STRATEGY, requestParams);
  }

  /**
   * Enable cloud storage for device channel
   */
  async enableDeviceCloudStorage(
    deviceId: string,
    channelId: string,
    strategyId: string = '3'
  ): Promise<void> {
    await this.enableCloudStorage({
      deviceId,
      channelId,
      strategyId
    });
  }

  /**
   * Disable cloud storage for device channel
   */
  async disableDeviceCloudStorage(deviceId: string, channelId: string): Promise<void> {
    await this.setStorageStrategy(deviceId, channelId, false);
  }

  /**
   * Get cloud storage status for device
   */
  async getCloudStorageStatus(deviceId: string): Promise<{
    isEnabled: boolean;
    strategies: CloudStorageStrategy[];
    activeStrategy?: CloudStorageStrategy;
  }> {
    const strategies = await this.getDeviceCloudStorageList(deviceId);
    const activeStrategy = strategies.find(s => s.useStatus === 1);
    
    return {
      isEnabled: !!activeStrategy,
      strategies,
      activeStrategy
    };
  }

  /**
   * Setup cloud storage with automatic strategy selection
   */
  async setupCloudStorage(
    deviceId: string,
    channelId: string,
    preferredDays: number = 3
  ): Promise<CloudStorageStrategy> {
    // Get unused cloud storage options
    const unusedStorage = await this.getUnusedCloudStorageList();
    
    // Find a suitable strategy based on preferred days
    let selectedStrategy = unusedStorage.find(s => 
      parseInt(s.recordSaveDays) === preferredDays
    );
    
    // If no exact match, find the closest one
    if (!selectedStrategy && unusedStorage.length > 0) {
      selectedStrategy = unusedStorage.reduce((prev, current) => {
        const prevDiff = Math.abs(parseInt(prev.recordSaveDays) - preferredDays);
        const currentDiff = Math.abs(parseInt(current.recordSaveDays) - preferredDays);
        return currentDiff < prevDiff ? current : prev;
      });
    }

    if (!selectedStrategy) {
      throw new Error('No available cloud storage strategies found');
    }

    // Enable cloud storage with selected strategy
    await this.enableCloudStorage({
      deviceId,
      channelId,
      strategyId: selectedStrategy.strategyId,
      deviceCloudId: selectedStrategy.deviceCloudId
    });

    return selectedStrategy;
  }

  /**
   * Get cloud storage usage statistics
   */
  async getCloudStorageStats(): Promise<{
    totalStrategies: number;
    usedStrategies: number;
    availableStrategies: number;
    strategiesByType: Record<string, number>;
  }> {
    const unusedStorage = await this.getUnusedCloudStorageList();
    
    const strategiesByType = unusedStorage.reduce((acc, strategy) => {
      const type = strategy.cloudType.toString();
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalStrategies: unusedStorage.length,
      usedStrategies: 0, // Would need additional API call to get this
      availableStrategies: unusedStorage.length,
      strategiesByType
    };
  }

  /**
   * Migrate cloud storage from one device to another
   */
  async migrateCloudStorage(
    fromDeviceId: string,
    toDeviceId: string,
    channelId: string
  ): Promise<void> {
    // Get current cloud storage info
    const currentStorage = await this.getDeviceCloudStorage(fromDeviceId);
    
    // Disable on source device
    await this.disableDeviceCloudStorage(fromDeviceId, channelId);
    
    // Enable on target device with same strategy
    await this.enableCloudStorage({
      deviceId: toDeviceId,
      channelId,
      strategyId: currentStorage.strategyId,
      deviceCloudId: currentStorage.deviceCloudId
    });
  }
}