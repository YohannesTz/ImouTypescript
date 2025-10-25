# Imou TypeScript Client Architecture

This document describes the architecture and design decisions of the Imou TypeScript client library.

## Project Structure

```
ImouTypescript/
├── src/
│   ├── client/
│   │   └── ImouOpenApiClient.ts     # Core API client with authentication
│   ├── managers/
│   │   └── ImouDeviceManager.ts     # Device management operations
│   ├── models/
│   │   └── ImouDevice.ts            # Device and channel models
│   ├── types/
│   │   └── index.ts                 # TypeScript type definitions
│   ├── constants/
│   │   └── index.ts                 # API endpoints and constants
│   ├── exceptions/
│   │   └── index.ts                 # Custom exception classes
│   ├── __tests__/
│   │   └── ImouClient.test.ts       # Unit tests
│   └── index.ts                     # Main entry point
├── examples/
│   ├── basic-usage.ts               # Basic usage examples
│   └── iot-device-control.ts        # IoT device control examples
├── dist/                            # Compiled JavaScript output
├── package.json                     # NPM package configuration
├── tsconfig.json                    # TypeScript configuration
├── jest.config.js                   # Jest test configuration
├── .eslintrc.js                     # ESLint configuration
├── .prettierrc                      # Prettier configuration
└── README.md                        # Main documentation
```

## Core Components

### 1. ImouOpenApiClient

The core API client responsible for:
- Authentication and token management
- HTTP request/response handling
- Error handling and retry logic
- Signature generation for API security

**Key Features:**
- Automatic token refresh on expiration
- MD5 signature generation for request authentication
- Comprehensive error handling with specific exception types
- Configurable timeout and API URL

### 2. ImouDeviceManager

High-level device management interface providing:
- Device discovery and listing
- PTZ (Pan-Tilt-Zoom) control
- Live streaming URL generation
- Device configuration management
- IoT device property control

**Key Features:**
- Pagination support for device listing
- Convenience methods for common operations
- Type-safe parameter validation
- Capability-based feature detection

### 3. Device Models

Object-oriented representation of Imou devices:
- `ImouDevice`: Represents a physical device with capabilities
- `ImouChannel`: Represents device channels (for multi-channel devices)

**Key Features:**
- Capability checking methods
- Type-safe property access
- Convenience methods for common operations
- JSON serialization support

### 4. Type System

Comprehensive TypeScript definitions covering:
- All API request/response types
- Device capability enumerations
- Configuration interfaces
- Error types

**Key Features:**
- Based on official Imou documentation
- Strict typing for better development experience
- Extensible for future API additions

## Design Patterns

### 1. Builder Pattern
The main `ImouClient` class acts as a facade, combining all functionality:

```typescript
const client = new ImouClient(config);
await client.initialize();
const devices = await client.deviceManager.getDevices();
```

### 2. Manager Pattern
Functionality is organized into managers (e.g., `ImouDeviceManager`) for better separation of concerns.

### 3. Model Pattern
Domain objects (`ImouDevice`, `ImouChannel`) encapsulate data and behavior.

### 4. Exception Hierarchy
Custom exception classes provide specific error handling:
- `ImouException` (base)
- `ConnectFailedException`
- `RequestFailedException`
- `InvalidAppIdOrSecretException`
- `TokenExpiredException`

## Authentication Flow

1. Client initialization with app credentials
2. Automatic token request on first API call
3. Token included in subsequent requests
4. Automatic token refresh on expiration
5. Signature generation for each request using MD5 hash

## Error Handling Strategy

1. **Network Errors**: Wrapped in `ConnectFailedException`
2. **Authentication Errors**: Specific exceptions for invalid credentials
3. **API Errors**: Mapped to appropriate exception types based on error codes
4. **Automatic Retry**: Token refresh and retry for expired tokens

## Capability System

Devices expose capabilities that determine available features:

```typescript
if (device.hasCapability('PTZ')) {
  await deviceManager.movePTZUp(deviceId, channelId);
}
```

**Capability Classes:**
- **Class I**: Device-level capabilities
- **Class II**: Channel-level capabilities  
- **Class III**: Device or channel capabilities

## Configuration

The library supports flexible configuration:

```typescript
const client = new ImouClient({
  appId: 'your-app-id',
  appSecret: 'your-app-secret',
  apiUrl: 'custom-api-url.com:443',  // optional
  timeout: 60000                      // optional
});
```

## Testing Strategy

- Unit tests for core functionality
- Mock-based testing for API interactions
- Type checking via TypeScript compiler
- Code coverage reporting via Jest

## Future Extensibility

The architecture supports easy extension:

1. **New Managers**: Add new manager classes for additional functionality
2. **New Models**: Create new model classes for different device types
3. **New Capabilities**: Extend capability definitions in constants
4. **New APIs**: Add new endpoints and types as the API evolves

## Performance Considerations

1. **Connection Pooling**: Uses axios for efficient HTTP connections
2. **Token Caching**: Avoids unnecessary authentication requests
3. **Lazy Loading**: Devices and properties loaded on demand
4. **Pagination**: Efficient handling of large device lists

## Security Features

1. **Signature Verification**: All requests signed with MD5 hash
2. **Token Management**: Secure token storage and refresh
3. **Input Validation**: Type-safe parameter validation
4. **Error Sanitization**: Sensitive information not exposed in errors