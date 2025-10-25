import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { createHash, randomBytes } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

import {
  ApiResponse,
  AccessTokenResponse,
  ImouClientConfig
} from '../types';
import {
  API_ENDPOINTS,
  ERROR_CODES,
  PARAM_KEYS,
  DEFAULT_CONFIG
} from '../constants';
import {
  ConnectFailedException,
  RequestFailedException,
  InvalidAppIdOrSecretException
} from '../exceptions';

/**
 * Imou Open API Client
 * Handles authentication and API communication with Imou platform
 */
export class ImouOpenApiClient {
  private readonly appId: string;
  private readonly appSecret: string;
  private apiUrl: string;
  private accessToken: string | null = null;
  private readonly httpClient: AxiosInstance;

  constructor(config: ImouClientConfig) {
    this.appId = config.appId;
    this.appSecret = config.appSecret;
    this.apiUrl = config.apiUrl || DEFAULT_CONFIG.API_URL;

    this.httpClient = axios.create({
      timeout: config.timeout || DEFAULT_CONFIG.TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'Client-Type': 'TypeScript'
      }
    });
  }

  /**
   * Get access token for API authentication
   */
  async getToken(): Promise<void> {
    const response = await this.requestApi<AccessTokenResponse>(
      API_ENDPOINTS.ACCESS_TOKEN,
      {}
    );
    
    this.accessToken = response.accessToken;
    
    if (response.currentDomain) {
      this.apiUrl = response.currentDomain.split('://')[1];
    }
  }

  /**
   * Make authenticated API request
   */
  async requestApi<T = Record<string, unknown>>(
    endpoint: string,
    params: Record<string, unknown> = {}
  ): Promise<T> {
    // Get access token if not available and not requesting token
    if (!this.accessToken && endpoint !== API_ENDPOINTS.ACCESS_TOKEN) {
      await this.getToken();
    }

    // Add token to params if not requesting token
    if (endpoint !== API_ENDPOINTS.ACCESS_TOKEN && this.accessToken) {
      params[PARAM_KEYS.TOKEN] = this.accessToken;
    }

    const timestamp = Math.round(Date.now() / 1000);
    const nonce = randomBytes(16).toString('base64url');
    const sign = this.generateSignature(timestamp, nonce);
    const requestId = uuidv4();

    const requestBody = {
      [PARAM_KEYS.SYSTEM]: {
        [PARAM_KEYS.VER]: DEFAULT_CONFIG.VERSION,
        [PARAM_KEYS.SIGN]: sign,
        [PARAM_KEYS.APP_ID]: this.appId,
        [PARAM_KEYS.TIME]: timestamp,
        [PARAM_KEYS.NONCE]: nonce
      },
      [PARAM_KEYS.PARAMS]: params,
      [PARAM_KEYS.ID]: requestId
    };

    const url = `https://${this.apiUrl}${endpoint}`;

    try {
      const response: AxiosResponse<ApiResponse<T>> = await this.httpClient.post(
        url,
        requestBody
      );

      return this.handleResponse(response.data, endpoint, params);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new ConnectFailedException(
          `Connection failed: ${error.message}`
        );
      }
      throw new ConnectFailedException(`Unexpected error: ${error}`);
    }
  }

  /**
   * Handle API response and errors
   */
  private async handleResponse<T>(
    responseBody: ApiResponse<T>,
    endpoint: string,
    params: Record<string, unknown>
  ): Promise<T> {
    const resultCode = responseBody.result.code;
    const resultMessage = responseBody.result.msg;

    if (resultCode !== ERROR_CODES.SUCCESS) {
      const errorMessage = `${resultCode}: ${resultMessage}`;

      // Handle specific error codes
      switch (resultCode) {
        case ERROR_CODES.INVALID_SIGN:
        case ERROR_CODES.INVALID_APP:
          throw new InvalidAppIdOrSecretException(errorMessage);
        
        case ERROR_CODES.TOKEN_OVERDUE:
          // Retry with new token
          await this.getToken();
          return this.requestApi<T>(endpoint, params);
        
        default:
          throw new RequestFailedException(errorMessage, resultCode);
      }
    }

    return responseBody.result.data || ({} as T);
  }

  /**
   * Generate signature for API authentication
   */
  private generateSignature(timestamp: number, nonce: string): string {
    const signString = `time:${timestamp},nonce:${nonce},appSecret:${this.appSecret}`;
    return createHash('md5').update(signString, 'utf8').digest('hex');
  }

  /**
   * Get current access token
   */
  get token(): string | null {
    return this.accessToken;
  }

  /**
   * Get current API URL
   */
  get currentApiUrl(): string {
    return this.apiUrl;
  }
}