import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import {
  LocalRecord,
  CloudRecord,
  RecordQueryParams,
  LocalRecordPlan,
  LocalRecordsResponse,
  CloudRecordsResponse
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';
import * as fs from 'fs';
import * as path from 'path';
import axios from 'axios';

/**
 * Recording manager for handling local and cloud recording operations
 */
export class ImouRecordingManager {
  constructor(private readonly apiClient: ImouOpenApiClient) {}

  /**
   * Query local records
   */
  async queryLocalRecords(params: RecordQueryParams): Promise<LocalRecord[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      ...(params.type && { type: params.type }),
      ...(params.queryRange && { queryRange: params.queryRange })
    };

    const response = await this.apiClient.requestApi<LocalRecordsResponse>(
      API_ENDPOINTS.QUERY_LOCAL_RECORDS,
      requestParams
    );

    return response.records || [];
  }

  /**
   * Query local record count
   */
  async queryLocalRecordNum(params: RecordQueryParams): Promise<{ count: number }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      ...(params.type && { type: params.type })
    };

    return this.apiClient.requestApi<{ count: number }>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_NUM,
      requestParams
    );
  }

  /**
   * Query local record bitmap (monthly view)
   */
  async queryLocalRecordBitmap(
    deviceId: string,
    channelId: string,
    year: number,
    month: number
  ): Promise<{ bitmap: string }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      year: year.toString(),
      month: month.toString().padStart(2, '0')
    };

    return this.apiClient.requestApi<{ bitmap: string }>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_BITMAP,
      requestParams
    );
  }

  /**
   * Set local recording plan
   */
  async setLocalRecordPlan(
    deviceId: string,
    channelId: string,
    rules: LocalRecordPlan[]
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      rules: rules
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_LOCAL_RECORD_PLAN_RULES, requestParams);
  }

  /**
   * Query local recording plan
   */
  async queryLocalRecordPlan(
    deviceId: string,
    channelId: string
  ): Promise<{ rules: LocalRecordPlan[] }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<{ rules: LocalRecordPlan[] }>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_PLAN,
      requestParams
    );
  }

  /**
   * Set local recording stream type
   */
  async setLocalRecordStream(
    deviceId: string,
    channelId: string,
    streamType: 'main' | 'extra1'
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId,
      streamType: streamType
    };

    await this.apiClient.requestApi(API_ENDPOINTS.SET_LOCAL_RECORD_STREAM, requestParams);
  }

  /**
   * Query local recording stream type
   */
  async queryLocalRecordStream(
    deviceId: string,
    channelId: string
  ): Promise<{ streamType: string }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      [PARAM_KEYS.CHANNEL_ID]: channelId
    };

    return this.apiClient.requestApi<{ streamType: string }>(
      API_ENDPOINTS.QUERY_LOCAL_RECORD_STREAM,
      requestParams
    );
  }

  /**
   * Query cloud records (reverse order)
   */
  async getCloudRecords(params: RecordQueryParams): Promise<CloudRecord[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      ...(params.count && { count: params.count })
    };

    const response = await this.apiClient.requestApi<CloudRecordsResponse>(
      API_ENDPOINTS.GET_CLOUD_RECORDS,
      requestParams
    );

    return response.records || [];
  }

  /**
   * Query cloud records (forward order)
   */
  async queryCloudRecords(params: RecordQueryParams): Promise<CloudRecord[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime,
      ...(params.queryRange && { queryRange: params.queryRange })
    };

    const response = await this.apiClient.requestApi<CloudRecordsResponse>(
      API_ENDPOINTS.QUERY_CLOUD_RECORDS,
      requestParams
    );

    return response.records || [];
  }

  /**
   * Query cloud record count
   */
  async queryCloudRecordNum(params: RecordQueryParams): Promise<{ count: number }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      [PARAM_KEYS.CHANNEL_ID]: params.channelId,
      beginTime: params.beginTime,
      endTime: params.endTime
    };

    return this.apiClient.requestApi<{ count: number }>(
      API_ENDPOINTS.QUERY_CLOUD_RECORD_NUM,
      requestParams
    );
  }

  /**
   * Delete cloud records
   */
  async deleteCloudRecords(recordIds: string[]): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      recordIds: recordIds
    };

    await this.apiClient.requestApi(API_ENDPOINTS.DELETE_CLOUD_RECORDS, requestParams);
  }

  /**
   * Download and save local recording to file system
   * This method assumes you have access to the recording URL or can construct it
   */
  async downloadLocalRecording(
    record: LocalRecord,
    savePath: string,
    deviceId: string,
    channelId: string
  ): Promise<string> {
    try {
      // In a real implementation, you would need to get the actual download URL
      // This is a placeholder implementation
      const downloadUrl = await this.getRecordingDownloadUrl(deviceId, channelId, record.recordId);
      
      const response = await axios({
        method: 'GET',
        url: downloadUrl,
        responseType: 'stream',
        headers: {
          'Authorization': `Bearer ${this.apiClient.token}`
        }
      });

      // Ensure directory exists
      const dir = path.dirname(savePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Create write stream
      const writer = fs.createWriteStream(savePath);
      
      // Pipe the response to file
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on('finish', () => resolve(savePath));
        writer.on('error', reject);
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to download recording: ${errorMessage}`);
    }
  }

  /**
   * Download and save cloud recording to file system
   */
  async downloadCloudRecording(
    record: CloudRecord,
    savePath: string
  ): Promise<string> {
    try {
      // In a real implementation, you would need to get the actual download URL
      const downloadUrl = await this.getCloudRecordingDownloadUrl(record.recordId);
      
      const response = await axios({
        method: 'GET',
        url: downloadUrl,
        responseType: 'stream',
        headers: {
          'Authorization': `Bearer ${this.apiClient.token}`
        }
      });

      // Ensure directory exists
      const dir = path.dirname(savePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Create write stream
      const writer = fs.createWriteStream(savePath);
      
      // Pipe the response to file
      response.data.pipe(writer);

      return new Promise((resolve, reject) => {
        writer.on('finish', () => resolve(savePath));
        writer.on('error', reject);
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      throw new Error(`Failed to download cloud recording: ${errorMessage}`);
    }
  }

  /**
   * Batch download recordings to a directory
   */
  async batchDownloadRecordings(
    records: (LocalRecord | CloudRecord)[],
    baseDirectory: string,
    deviceId?: string,
    channelId?: string
  ): Promise<string[]> {
    const downloadPromises = records.map(async (record, index) => {
      const fileName = `recording_${index + 1}_${record.recordId.replace(/[^a-zA-Z0-9]/g, '_')}.mp4`;
      const filePath = path.join(baseDirectory, fileName);
      
      if ('fileLength' in record) {
        // Local record
        return this.downloadLocalRecording(record as LocalRecord, filePath, deviceId!, channelId!);
      } else {
        // Cloud record
        return this.downloadCloudRecording(record as CloudRecord, filePath);
      }
    });

    return Promise.all(downloadPromises);
  }

  /**
   * Set up continuous recording schedule
   */
  async setupContinuousRecording(
    deviceId: string,
    channelId: string,
    streamType: 'main' | 'extra1' = 'main'
  ): Promise<void> {
    // Set stream type
    await this.setLocalRecordStream(deviceId, channelId, streamType);

    // Set 24/7 recording plan
    const continuousRules: LocalRecordPlan[] = [{
      beginTime: '00:00:00',
      endTime: '23:59:59',
      period: 'Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday'
    }];

    await this.setLocalRecordPlan(deviceId, channelId, continuousRules);
  }

  /**
   * Set up motion-triggered recording schedule
   */
  async setupMotionRecording(
    deviceId: string,
    channelId: string,
    timeRanges: Array<{ beginTime: string; endTime: string; weekDays: string[] }>
  ): Promise<void> {
    const rules: LocalRecordPlan[] = timeRanges.map(range => ({
      beginTime: range.beginTime,
      endTime: range.endTime,
      period: range.weekDays.join(',')
    }));

    await this.setLocalRecordPlan(deviceId, channelId, rules);
  }

  /**
   * Private method to get recording download URL (placeholder)
   */
  private async getRecordingDownloadUrl(
    _deviceId: string,
    _channelId: string,
    _recordId: string
  ): Promise<string> {
    // This would need to be implemented based on the actual Imou API
    // for getting download URLs for local recordings
    throw new Error('Recording download URL retrieval not implemented');
  }

  /**
   * Private method to get cloud recording download URL (placeholder)
   */
  private async getCloudRecordingDownloadUrl(_recordId: string): Promise<string> {
    // This would need to be implemented based on the actual Imou API
    // for getting download URLs for cloud recordings
    throw new Error('Cloud recording download URL retrieval not implemented');
  }
}