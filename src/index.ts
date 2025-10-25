// Import classes for the main client
import { ImouOpenApiClient } from './client/ImouOpenApiClient';
import { ImouDeviceManager } from './managers/ImouDeviceManager';
import { ImouSubAccountManager } from './managers/ImouSubAccountManager';
import { ImouLiveStreamManager } from './managers/ImouLiveStreamManager';
import { ImouRecordingManager } from './managers/ImouRecordingManager';
import { ImouCloudStorageManager } from './managers/ImouCloudStorageManager';
import { ImouClientConfig } from './types';

// Main client class that combines all functionality
export class ImouClient {
    public readonly apiClient: ImouOpenApiClient;
    public readonly deviceManager: ImouDeviceManager;
    public readonly subAccountManager: ImouSubAccountManager;
    public readonly liveStreamManager: ImouLiveStreamManager;
    public readonly recordingManager: ImouRecordingManager;
    public readonly cloudStorageManager: ImouCloudStorageManager;

    constructor(config: ImouClientConfig) {
        this.apiClient = new ImouOpenApiClient(config);
        this.deviceManager = new ImouDeviceManager(this.apiClient);
        this.subAccountManager = new ImouSubAccountManager(this.apiClient);
        this.liveStreamManager = new ImouLiveStreamManager(this.apiClient);
        this.recordingManager = new ImouRecordingManager(this.apiClient);
        this.cloudStorageManager = new ImouCloudStorageManager(this.apiClient);
    }

    /**
     * Initialize the client by getting access token
     */
    async initialize(): Promise<void> {
        await this.apiClient.getToken();
    }

    /**
     * Get current access token
     */
    get accessToken(): string | null {
        return this.apiClient.token;
    }

    /**
     * Get current API URL
     */
    get apiUrl(): string {
        return this.apiClient.currentApiUrl;
    }
}

// Main exports
export { ImouOpenApiClient } from './client/ImouOpenApiClient';
export { ImouDeviceManager } from './managers/ImouDeviceManager';
export { ImouSubAccountManager } from './managers/ImouSubAccountManager';
export { ImouLiveStreamManager } from './managers/ImouLiveStreamManager';
export { ImouRecordingManager } from './managers/ImouRecordingManager';
export { ImouCloudStorageManager } from './managers/ImouCloudStorageManager';
export { ImouDevice, ImouChannel } from './models/ImouDevice';

// Type exports
export * from './types';

// Exception exports
export * from './exceptions';

// Constants exports
export * from './constants';