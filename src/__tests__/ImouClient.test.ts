import { ImouClient, ImouOpenApiClient, ImouDeviceManager } from '../index';

describe('ImouClient', () => {
  const mockConfig = {
    appId: 'test-app-id',
    appSecret: 'test-app-secret'
  };

  test('should create client with correct configuration', () => {
    const client = new ImouClient(mockConfig);
    
    expect(client.apiClient).toBeInstanceOf(ImouOpenApiClient);
    expect(client.deviceManager).toBeInstanceOf(ImouDeviceManager);
  });

  test('should expose access token property', () => {
    const client = new ImouClient(mockConfig);
    
    // Initially should be null
    expect(client.accessToken).toBeNull();
  });

  test('should expose API URL property', () => {
    const client = new ImouClient(mockConfig);
    
    expect(typeof client.apiUrl).toBe('string');
    expect(client.apiUrl).toBeTruthy();
  });
});

describe('ImouOpenApiClient', () => {
  const mockConfig = {
    appId: 'test-app-id',
    appSecret: 'test-app-secret'
  };

  test('should create client with default configuration', () => {
    const client = new ImouOpenApiClient(mockConfig);
    
    expect(client.token).toBeNull();
    expect(client.currentApiUrl).toBeTruthy();
  });

  test('should create client with custom API URL', () => {
    const customConfig = {
      ...mockConfig,
      apiUrl: 'custom-api.example.com'
    };
    
    const client = new ImouOpenApiClient(customConfig);
    expect(client.currentApiUrl).toBe('custom-api.example.com');
  });
});