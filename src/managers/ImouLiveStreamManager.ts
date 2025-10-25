import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import {
  LiveStreamParams,
  LiveStreamInfo,
  LivePlan,
  LiveStreamListResponse,
  PaginationParams,
  KitTokenParams,
  KitTokenResponse
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Live stream manager for handling live streaming operations
 */
export class ImouLiveStreamManager {
  constructor(private readonly apiClient: ImouOpenApiClient) {}

  /**
   * Create device live stream
   */
  async createLiveStream(params: LiveStreamParams): Promise<LiveStreamInfo> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      [PARAM_KEYS.STREAM_ID]: params.streamId || 0,
      ...(params.liveMode && { liveMode: params.liveMode })
    };

    return this.apiClient.requestApi<LiveStreamInfo>(
      API_ENDPOINTS.BIND_DEVICE_LIVE,
      requestParams
    );
  }

  /**
   * Delete live stream
   */
  async deleteLiveStream(liveToken: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      liveToken: liveToken
    };

    await this.apiClient.requestApi(API_ENDPOINTS.UNBIND_LIVE, requestParams);
  }

  /**
   * Get live stream list with pagination
   */
  async getLiveStreamList(params: PaginationParams = {}): Promise<LiveStreamInfo[]> {
    const { page = 1, pageSize = 10 } = params;
    
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.PAGE]: page,
      [PARAM_KEYS.PAGE_SIZE]: pageSize
    };

    const data = await this.apiClient.requestApi<LiveStreamListResponse>(
      API_ENDPOINTS.LIVE_LIST,
      requestParams
    );

    if (data.count === 0) {
      return [];
    }

    // If we got the full page size, there might be more streams
    if (data.count === pageSize) {
      const nextPageStreams = await this.getLiveStreamList({ page: page + 1, pageSize });
      data.lives.push(...nextPageStreams);
    }

    return data.lives;
  }

  /**
   * Query live stream status
   */
  async queryLiveStatus(liveToken: string): Promise<{ status: string }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      liveToken: liveToken
    };

    return this.apiClient.requestApi<{ status: string }>(
      API_ENDPOINTS.QUERY_LIVE_STATUS,
      requestParams
    );
  }

  /**
   * Get live stream info by device
   */
  async getLiveStreamInfo(deviceId: string, channelId: string): Promise<LiveStreamInfo[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    const response = await this.apiClient.requestApi<{ streams: LiveStreamInfo[] }>(
      API_ENDPOINTS.GET_DEVICE_LIVE_INFO,
      requestParams
    );

    return response.streams || [];
  }

  /**
   * Modify live plan status (enable/disable)
   */
  async modifyLivePlanStatus(liveToken: string, enable: boolean): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      liveToken: liveToken,
      [PARAM_KEYS.ENABLE]: enable
    };

    await this.apiClient.requestApi(API_ENDPOINTS.MODIFY_LIVE_PLAN_STATUS, requestParams);
  }

  /**
   * Modify live plan schedule
   */
  async modifyLivePlan(liveToken: string, plan: LivePlan): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      liveToken: liveToken,
      beginTime: plan.beginTime,
      endTime: plan.endTime,
      [PARAM_KEYS.ENABLE]: plan.enable,
      ...(plan.weekDay && { weekDay: plan.weekDay })
    };

    await this.apiClient.requestApi(API_ENDPOINTS.MODIFY_LIVE_PLAN, requestParams);
  }

  /**
   * Enable live stream
   */
  async enableLiveStream(token: string): Promise<void> {
    await this.modifyLivePlanStatus(token, true);
  }

  /**
   * Disable live stream
   */
  async disableLiveStream(token: string): Promise<void> {
    await this.modifyLivePlanStatus(token, false);
  }

  /**
   * Set live stream schedule
   */
  async setLiveSchedule(
    token: string,
    beginTime: string,
    endTime: string,
    weekDay?: string
  ): Promise<void> {
    const plan: LivePlan = {
      beginTime,
      endTime,
      enable: true,
      ...(weekDay && { weekDay })
    };

    await this.modifyLivePlan(token, plan);
  }

  /**
   * Convenience method to create and configure live stream
   */
  async createConfiguredLiveStream(
    deviceId: string,
    channelId: string,
    streamId: number = 0,
    schedule?: {
      beginTime: string;
      endTime: string;
      weekDay?: string;
    }
  ): Promise<LiveStreamInfo> {
    // Create live stream
    const liveStream = await this.createLiveStream({
      deviceId,
      channelId,
      streamId
    });

    // Set schedule if provided
    if (schedule) {
      await this.setLiveSchedule(
        liveStream.token,
        schedule.beginTime,
        schedule.endTime,
        schedule.weekDay
      );
    }

    // Enable the stream
    await this.enableLiveStream(liveStream.token);

    return liveStream;
  }

  /**
   * Get all live streams for a device
   */
  async getDeviceLiveStreams(deviceId: string, channelId: string): Promise<LiveStreamInfo[]> {
    return this.getLiveStreamInfo(deviceId, channelId);
  }

  /**
   * Check if live stream is active
   */
  async isLiveStreamActive(token: string): Promise<boolean> {
    try {
      const status = await this.queryLiveStatus(token);
      return status.status === 'online' || status.status === 'active';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get KitToken for light application player
   */
  async getKitToken(params: KitTokenParams): Promise<KitTokenResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      type: params.type || '0' // Default to all permissions
    };

    return this.apiClient.requestApi<KitTokenResponse>(
      API_ENDPOINTS.GET_KIT_TOKEN,
      requestParams
    );
  }
}