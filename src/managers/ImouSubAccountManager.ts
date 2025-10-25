import { ImouOpenApiClient } from '../client/ImouOpenApiClient';
import {
  SubAccount,
  SubAccountToken,
  SubAccountPermission,
  SubAccountListResponse,
  PaginationParams
} from '../types';
import {
  API_ENDPOINTS,
  PARAM_KEYS
} from '../constants';

/**
 * Sub-account manager for handling sub-account operations
 */
export class ImouSubAccountManager {
  constructor(private readonly apiClient: ImouOpenApiClient) {}

  /**
   * Create a sub-account
   */
  async createSubAccount(account: string): Promise<{ openId: string }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      account: account
    };

    return this.apiClient.requestApi<{ openId: string }>(
      API_ENDPOINTS.CREATE_SUB_ACCOUNT,
      requestParams
    );
  }

  /**
   * Delete a sub-account
   */
  async deleteSubAccount(openId: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId
    };

    await this.apiClient.requestApi(API_ENDPOINTS.DELETE_SUB_ACCOUNT, requestParams);
  }

  /**
   * Get list of sub-accounts with pagination
   */
  async listSubAccounts(params: PaginationParams = {}): Promise<SubAccount[]> {
    const { page = 1, pageSize = 10 } = params;
    
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      [PARAM_KEYS.PAGE]: page,
      [PARAM_KEYS.PAGE_SIZE]: pageSize
    };

    const data = await this.apiClient.requestApi<SubAccountListResponse>(
      API_ENDPOINTS.LIST_SUB_ACCOUNT,
      requestParams
    );

    if (data.count === 0) {
      return [];
    }

    // If we got the full page size, there might be more sub-accounts
    if (data.count === pageSize) {
      const nextPageSubAccounts = await this.listSubAccounts({ page: page + 1, pageSize });
      data.subAccounts.push(...nextPageSubAccounts);
    }

    return data.subAccounts;
  }

  /**
   * Get sub-account token
   */
  async getSubAccountToken(openId: string): Promise<SubAccountToken> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId
    };

    return this.apiClient.requestApi<SubAccountToken>(
      API_ENDPOINTS.SUB_ACCOUNT_TOKEN,
      requestParams
    );
  }

  /**
   * Add permissions to sub-account
   */
  async addPolicy(openId: string, permissions: SubAccountPermission[]): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId,
      policy: permissions
    };

    await this.apiClient.requestApi(API_ENDPOINTS.ADD_POLICY, requestParams);
  }

  /**
   * Clear sub-account authorization policy
   */
  async clearPolicy(openId: string): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId
    };

    await this.apiClient.requestApi(API_ENDPOINTS.CLEAR_POLICY, requestParams);
  }

  /**
   * Query device permissions of sub-account
   */
  async queryDevicePermission(
    openId: string,
    deviceId: string,
    channelId?: string
  ): Promise<SubAccountPermission[]> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      ...(channelId && { [PARAM_KEYS.CHANNEL_ID]: channelId })
    };

    const response = await this.apiClient.requestApi<{ permissions: SubAccountPermission[] }>(
      API_ENDPOINTS.QUERY_DEVICE_PERMISSION,
      requestParams
    );

    return response.permissions || [];
  }

  /**
   * Delete sub-account device permission
   */
  async deleteDevicePermission(
    openId: string,
    deviceId: string,
    channelId?: string
  ): Promise<void> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId,
      [PARAM_KEYS.DEVICE_ID]: deviceId,
      ...(channelId && { [PARAM_KEYS.CHANNEL_ID]: channelId })
    };

    await this.apiClient.requestApi(API_ENDPOINTS.DELETE_DEVICE_PERMISSION, requestParams);
  }

  /**
   * List devices with permissions for sub-account
   */
  async listSubAccountDevices(
    openId: string,
    params: PaginationParams = {}
  ): Promise<string[]> {
    const { page = 1, pageSize = 10 } = params;
    
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      openid: openId,
      [PARAM_KEYS.PAGE]: page,
      [PARAM_KEYS.PAGE_SIZE]: pageSize
    };

    const response = await this.apiClient.requestApi<{ deviceIds: string[] }>(
      API_ENDPOINTS.LIST_SUB_ACCOUNT_DEVICE,
      requestParams
    );

    return response.deviceIds || [];
  }

  /**
   * Get openId by sub-account
   */
  async getOpenIdByAccount(account: string): Promise<{ openId: string }> {
    const requestParams = {
      [PARAM_KEYS.TOKEN]: this.apiClient.token,
      account: account
    };

    return this.apiClient.requestApi<{ openId: string }>(
      API_ENDPOINTS.GET_OPEN_ID_BY_ACCOUNT,
      requestParams
    );
  }

  /**
   * Convenience method to create sub-account with permissions
   */
  async createSubAccountWithPermissions(
    account: string,
    permissions: SubAccountPermission[]
  ): Promise<{ openId: string; accessToken: string }> {
    // Create sub-account
    const { openId } = await this.createSubAccount(account);
    
    // Add permissions
    await this.addPolicy(openId, permissions);
    
    // Get token
    const tokenInfo = await this.getSubAccountToken(openId);
    
    return {
      openId,
      accessToken: tokenInfo.accessToken
    };
  }

  /**
   * Convenience method to grant device access to sub-account
   */
  async grantDeviceAccess(
    openId: string,
    deviceId: string,
    channelId: string,
    permissions: ('Live' | 'RecordReplay' | 'Config' | 'Control')[] = ['Live']
  ): Promise<void> {
    const devicePermissions: SubAccountPermission[] = permissions.map(permission => ({
      permission,
      resource: `cam:${deviceId}:${channelId}`
    }));

    await this.addPolicy(openId, devicePermissions);
  }
}