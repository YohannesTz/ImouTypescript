import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import {
  CreateSubAccountParams,
  CreateSubAccountResponse,
  DeleteSubAccountParams,
  ListSubAccountParams,
  ListSubAccountResponse,
  SubAccountTokenParams,
  SubAccountTokenResponse,
  GetOpenIdByAccountParams,
  GetOpenIdByAccountResponse,
  AddPolicyParams,
  ClearPolicyParams,
  QueryDevicePermissionParams,
  QueryDevicePermissionResponse,
  DeleteDevicePermissionParams,
  ListSubAccountDeviceParams,
  ListSubAccountDeviceResponse,
  SubAccountPolicy,
  PolicyStatement
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Sub-account manager for handling sub-account operations
 * Provides secure authorization management without exposing main AccessToken
 */
export class ImouSubAccountManager {
  constructor(private readonly apiClient: ImouOpenApiClient) { }

  /**
   * Create a sub-account using mobile phone number or email
   */
  async createSubAccount(params: CreateSubAccountParams): Promise<CreateSubAccountResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      account: params.account
    };

    return this.apiClient.requestApi<CreateSubAccountResponse>(
      API_ENDPOINTS.CREATE_SUB_ACCOUNT,
      requestParams
    );
  }

  /**
   * Delete a sub-account
   */
  async deleteSubAccount(params: DeleteSubAccountParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.DELETE_SUB_ACCOUNT,
      requestParams
    );
  }

  /**
   * Get list of sub-accounts with pagination
   */
  async listSubAccounts(params: ListSubAccountParams = {}): Promise<ListSubAccountResponse> {
    const { pageNo = 1, pageSize = 10 } = params;

    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      pageNo,
      pageSize
    };

    return this.apiClient.requestApi<ListSubAccountResponse>(
      API_ENDPOINTS.LIST_SUB_ACCOUNT,
      requestParams
    );
  }

  /**
   * Get sub-account token for API access
   */
  async getSubAccountToken(params: SubAccountTokenParams): Promise<SubAccountTokenResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid
    };

    return this.apiClient.requestApi<SubAccountTokenResponse>(
      API_ENDPOINTS.SUB_ACCOUNT_TOKEN,
      requestParams
    );
  }

  /**
   * Get openId by sub-account (mobile/email)
   */
  async getOpenIdByAccount(params: GetOpenIdByAccountParams): Promise<GetOpenIdByAccountResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      account: params.account
    };

    return this.apiClient.requestApi<GetOpenIdByAccountResponse>(
      API_ENDPOINTS.GET_OPEN_ID_BY_ACCOUNT,
      requestParams
    );
  }

  /**
   * Add permissions to sub-account
   * Maximum 10 devices or channels can be authorized per request
   */
  async addPolicy(params: AddPolicyParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid,
      policy: params.policy
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.ADD_POLICY,
      requestParams
    );
  }

  /**
   * Clear all authorization policies of sub-account
   * Does not delete the sub-account itself
   */
  async clearPolicy(params: ClearPolicyParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.CLEAR_POLICY,
      requestParams
    );
  }

  /**
   * Query device permissions of sub-account
   */
  async queryDevicePermission(params: QueryDevicePermissionParams): Promise<QueryDevicePermissionResponse> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      ...(params.channelId && { [PARAM_KEYS.CHANNEL_ID]: params.channelId })
    };

    return this.apiClient.requestApi<QueryDevicePermissionResponse>(
      API_ENDPOINTS.QUERY_DEVICE_PERMISSION,
      requestParams
    );
  }

  /**
   * Delete device permission of sub-account
   */
  async deleteDevicePermission(params: DeleteDevicePermissionParams): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid,
      [PARAM_KEYS.DEVICE_ID]: params.deviceId,
      ...(params.channelId && { [PARAM_KEYS.CHANNEL_ID]: params.channelId })
    };

    await this.apiClient.requestApi(
      API_ENDPOINTS.DELETE_DEVICE_PERMISSION,
      requestParams
    );
  }

  /**
   * List devices with permissions for sub-account
   */
  async listSubAccountDevices(params: ListSubAccountDeviceParams): Promise<ListSubAccountDeviceResponse> {
    const { pageNo = 1, pageSize = 10 } = params;

    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: params.openid,
      pageNo,
      pageSize
    };

    return this.apiClient.requestApi<ListSubAccountDeviceResponse>(
      API_ENDPOINTS.LIST_SUB_ACCOUNT_DEVICE,
      requestParams
    );
  }

  // === CONVENIENCE METHODS ===

  /**
   * Create sub-account with device permissions
   */
  async createSubAccountWithDeviceAccess(
    account: string,
    deviceId: string,
    permissions: string[] = ['Real'], // Default: Live view only
    channelId?: string
  ): Promise<{ openid: string; accessToken: string }> {
    // Create sub-account
    const createResult = await this.createSubAccount({ account });
    
    try {
      // Add device permissions
      const resource = channelId ? `cam:${deviceId}:${channelId}` : `dev:${deviceId}`;
      await this.addPolicy({
        openid: createResult.openid,
        policy: {
          statement: [{
            permission: permissions.join(','),
            resource: [resource]
          }]
        }
      });

      // Get access token
      const tokenResult = await this.getSubAccountToken({ openid: createResult.openid });

      return {
        openid: createResult.openid,
        accessToken: tokenResult.accessToken
      };
    } catch (error) {
      // Cleanup: delete sub-account if permission assignment fails
      await this.deleteSubAccount({ openid: createResult.openid });
      throw error;
    }
  }

  /**
   * Grant multiple device access to existing sub-account
   */
  async grantMultipleDeviceAccess(
    openid: string,
    devices: Array<{ deviceId: string; channelId?: string; permissions: string[] }>
  ): Promise<void> {
    // Split into batches of 10 (API limit)
    const batches = [];
    for (let i = 0; i < devices.length; i += 10) {
      batches.push(devices.slice(i, i + 10));
    }

    for (const batch of batches) {
      const statements: PolicyStatement[] = batch.map(device => ({
        permission: device.permissions.join(','),
        resource: [device.channelId ? `cam:${device.deviceId}:${device.channelId}` : `dev:${device.deviceId}`]
      }));

      await this.addPolicy({
        openid,
        policy: { statement: statements }
      });
    }
  }

  /**
   * Create policy for common permission scenarios
   */
  static createPolicy(scenario: 'live-only' | 'full-control' | 'ptz-control' | 'playback-only', resources: string[]): SubAccountPolicy {
    const permissionMap = {
      'live-only': 'Real',
      'full-control': 'Real,Ptz,Talk,Config,RecordReplay',
      'ptz-control': 'Real,Ptz',
      'playback-only': 'RecordReplay'
    };

    return {
      statement: [{
        permission: permissionMap[scenario],
        resource: resources
      }]
    };
  }

  /**
   * Validate sub-account permissions for device
   */
  async validateSubAccountAccess(openid: string, deviceId: string, requiredPermissions: string[]): Promise<boolean> {
    try {
      const result = await this.queryDevicePermission({ openid, deviceId });
      return requiredPermissions.every(permission => 
        result.permissions.some(p => p.includes(permission))
      );
    } catch (error) {
      return false;
    }
  }
}