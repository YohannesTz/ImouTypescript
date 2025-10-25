# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2024-10-25

### Added
- Initial release of Imou OpenAPI TypeScript client
- Complete TypeScript port of Python pyimouapi library
- Full type definitions for all API endpoints and responses
- Device capability system based on official Imou documentation
- Comprehensive device management functionality:
  - Device discovery and listing with pagination
  - PTZ (Pan-Tilt-Zoom) control for cameras
  - Live streaming URL generation
  - Device configuration management
  - Night vision mode control
  - Motion detection settings
  - Device restart and status monitoring
- IoT device support:
  - Property reading and writing
  - Device control via service calls
  - Battery and sensor monitoring
- Authentication and security:
  - Automatic token management with refresh
  - MD5 signature generation for API security
  - Configurable API endpoints and timeouts
- Error handling:
  - Custom exception hierarchy
  - Specific error types for different failure scenarios
  - Automatic retry logic for token expiration
- Developer experience:
  - Complete TypeScript definitions
  - Comprehensive documentation and examples
  - Unit tests with Jest
  - ESLint and Prettier configuration
  - Build system with TypeScript compiler

### Features
- **ImouClient**: Main client class combining all functionality
- **ImouOpenApiClient**: Core API client with authentication
- **ImouDeviceManager**: High-level device management interface
- **ImouDevice/ImouChannel**: Object-oriented device models
- **Capability System**: Type-safe capability checking
- **Exception Handling**: Comprehensive error management
- **Examples**: Basic usage and IoT device control examples

### Supported API Endpoints
- `/openapi/accessToken` - Authentication
- `/openapi/listDeviceDetailsByPage` - Device listing
- `/openapi/controlMovePTZ` - PTZ control
- `/openapi/modifyDeviceAlarmStatus` - Alarm configuration
- `/openapi/getDeviceCameraStatus` - Device status
- `/openapi/setDeviceCameraStatus` - Device configuration
- `/openapi/getNightVisionMode` - Night vision settings
- `/openapi/setNightVisionMode` - Night vision control
- `/openapi/deviceStorage` - Storage information
- `/openapi/restartDevice` - Device restart
- `/openapi/bindDeviceLive` - Live streaming
- `/openapi/deviceOnline` - Online status
- `/openapi/getLiveStreamInfo` - Stream URLs
- `/openapi/setDeviceSnapEnhanced` - Device snapshots
- `/openapi/getIotDeviceProperties` - IoT properties
- `/openapi/setIotDeviceProperties` - IoT control
- `/openapi/deviceSdcardStatus` - SD card status
- `/openapi/iotDeviceControl` - IoT device services
- `/openapi/getDevicePowerInfo` - Power/battery info

### Device Capabilities Supported
- **Class I Capabilities**: 70+ device-level capabilities
- **Class II Capabilities**: 50+ channel-level capabilities
- **Class III Capabilities**: 5+ device/channel capabilities

### Documentation
- Comprehensive README with examples
- Architecture documentation
- TypeScript type definitions
- Inline code documentation
- Usage examples for common scenarios