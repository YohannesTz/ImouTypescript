# Sub-Account Management Implementation

## Overview

This implementation provides comprehensive sub-account management functionality for the Imou TypeScript SDK, enabling secure authorization management without exposing the main administrator AccessToken.

## Key Features

### 🔐 Security Benefits
- **Token Isolation**: Sub-accounts have their own access tokens, preventing exposure of the main admin token
- **Permission Control**: Granular permissions can be assigned to each sub-account
- **Resource Limitation**: Sub-accounts can only access specifically authorized devices/channels

### 👥 Account Management
- Create sub-accounts using email or mobile number
- List all sub-accounts with pagination
- Delete sub-accounts when no longer needed
- Get sub-account tokens for API access

### 🛡️ Permission Management
- Add specific permissions to sub-accounts
- Clear all permissions from sub-accounts
- Query current permissions for devices
- Delete specific device permissions

## API Implementation

### TypeScript SDK (src/managers/ImouSubAccountManager.ts)

```typescript
// Create sub-account
const result = await imouClient.subAccountManager.createSubAccount({
  account: "user@example.com"
});

// Create sub-account with device access (convenience method)
const result = await imouClient.subAccountManager.createSubAccountWithDeviceAccess(
  "user@example.com",
  "DEVICE123",
  ["Real", "Ptz"], // Live view + PTZ control
  "0" // Channel ID (optional)
);

// List sub-accounts
const accounts = await imouClient.subAccountManager.listSubAccounts({
  pageNo: 1,
  pageSize: 10
});

// Get sub-account token
const token = await imouClient.subAccountManager.getSubAccountToken({
  openid: "sub-account-openid"
});

// Add permissions
await imouClient.subAccountManager.addPolicy({
  openid: "sub-account-openid",
  policy: {
    statement: [{
      permission: "Real,Ptz",
      resource: ["dev:DEVICE123", "cam:DEVICE123:0"]
    }]
  }
});
```

### Server API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/sub-accounts` | Create sub-account |
| GET | `/api/sub-accounts` | List sub-accounts |
| DELETE | `/api/sub-accounts/:openid` | Delete sub-account |
| POST | `/api/sub-accounts/:openid/token` | Get sub-account token |
| GET | `/api/sub-accounts/by-account/:account` | Get openId by account |
| POST | `/api/sub-accounts/:openid/permissions` | Add permissions |
| DELETE | `/api/sub-accounts/:openid/permissions` | Clear permissions |
| GET | `/api/sub-accounts/:openid/devices/:deviceId/permissions` | Query device permissions |
| DELETE | `/api/sub-accounts/:openid/devices/:deviceId/permissions` | Delete device permission |
| GET | `/api/sub-accounts/:openid/devices` | List accessible devices |
| POST | `/api/sub-accounts/with-device-access` | Create sub-account with device access |

## Permission Types

### Standard Permissions
- **Real**: Live view access
- **Ptz**: PTZ control (pan, tilt, zoom)
- **Talk**: Two-way audio communication
- **Config**: Device configuration access
- **RecordReplay**: Video playback access

### Permission Scenarios
The SDK provides convenience methods for common scenarios:

```typescript
// Live view only
const policy = ImouSubAccountManager.createPolicy('live-only', ['dev:DEVICE123']);

// Full control
const policy = ImouSubAccountManager.createPolicy('full-control', ['dev:DEVICE123']);

// PTZ control
const policy = ImouSubAccountManager.createPolicy('ptz-control', ['cam:DEVICE123:0']);

// Playback only
const policy = ImouSubAccountManager.createPolicy('playback-only', ['dev:DEVICE123']);
```

## Web Interface Features

### Sub-Account Creation
- Simple form to create sub-accounts with email/mobile
- Permission type selector with predefined scenarios
- One-click creation with device access

### Account Management Table
- Paginated list of all sub-accounts
- Account details (email, OpenID, creation date)
- Action buttons for token generation, permission management, and deletion

### Permission Management
- Query current permissions for selected device
- Clear all permissions with confirmation
- Visual feedback for all operations

## Usage Examples

### 1. Create Sub-Account for Customer
```typescript
// Create a sub-account for a customer with live view access only
const customer = await imouClient.subAccountManager.createSubAccountWithDeviceAccess(
  "customer@example.com",
  "CAMERA001",
  ["Real"] // Live view only
);

console.log(`Customer token: ${customer.accessToken}`);
```

### 2. Grant Technician Full Access
```typescript
// Create sub-account for technician
const techAccount = await imouClient.subAccountManager.createSubAccount({
  account: "tech@company.com"
});

// Grant full control to multiple devices
await imouClient.subAccountManager.grantMultipleDeviceAccess(
  techAccount.openid,
  [
    { deviceId: "CAM001", permissions: ["Real", "Ptz", "Config"] },
    { deviceId: "CAM002", permissions: ["Real", "Ptz", "Config"] },
    { deviceId: "CAM003", permissions: ["Real", "Ptz", "Config"] }
  ]
);
```

### 3. Temporary Access for Security Guard
```typescript
// Create temporary access
const guard = await imouClient.subAccountManager.createSubAccountWithDeviceAccess(
  "guard@security.com",
  "ENTRANCE_CAM",
  ["Real", "Ptz"] // Live view + PTZ control
);

// Later, revoke access
await imouClient.subAccountManager.clearPolicy({ openid: guard.openid });
```

## Error Handling

The implementation includes comprehensive error handling for common scenarios:

### Error Codes from Documentation
- **SUB1006**: No authorization relationship between sub-account and device
- **SUB1007**: Failed to create sub-account  
- **SUB1008**: No binding relationship between sub-account and current application

### Client-Side Error Handling
```typescript
try {
  const result = await imouClient.subAccountManager.createSubAccount({
    account: "user@example.com"
  });
} catch (error) {
  if (error.message.includes('SUB1007')) {
    console.error('Failed to create sub-account - account may already exist');
  }
}
```

## Security Best Practices

### 1. Token Management
- Sub-account tokens expire in 2 hours (7200 seconds)
- Cache tokens for 1 hour to avoid frequent API calls
- Implement token refresh logic in production applications

### 2. Permission Principle of Least Privilege
- Grant only the minimum permissions required
- Use specific channel access instead of device-level when possible
- Regularly audit and clean up unused sub-accounts

### 3. Resource Limits
- Maximum 10 devices/channels per permission request
- Use batch operations for multiple device access
- Implement pagination for large sub-account lists

## Testing

### Manual Testing via Web Interface
1. Start the server: `npm run dev`
2. Open http://localhost:3000
3. Navigate to the Sub-Account Management section
4. Test creating, listing, and managing sub-accounts

### API Testing Examples
```bash
# Create sub-account
curl -X POST http://localhost:3000/api/sub-accounts \
  -H "Content-Type: application/json" \
  -d '{"account": "test@example.com"}'

# List sub-accounts
curl http://localhost:3000/api/sub-accounts

# Get sub-account token
curl -X POST http://localhost:3000/api/sub-accounts/{openid}/token
```

## Integration with Existing Features

The sub-account system integrates seamlessly with existing device management:

- **Device Selection**: Sub-account permissions are checked against selected device
- **Live Streaming**: Sub-account tokens can be used for KitToken generation
- **Recording Access**: Playback permissions control access to recordings
- **PTZ Control**: PTZ permissions enable camera movement controls

## Production Considerations

### 1. Database Storage
Consider storing sub-account information in a database for production use:
- Account metadata and creation timestamps
- Permission history and audit logs
- Token usage statistics

### 2. Webhook Integration
Implement webhooks for sub-account events:
- Account creation/deletion notifications
- Permission changes
- Token usage monitoring

### 3. Rate Limiting
Implement rate limiting for sub-account operations:
- Limit account creation per IP/user
- Throttle token generation requests
- Monitor API usage patterns

## Conclusion

This sub-account implementation provides a complete solution for secure, granular access control in Imou camera systems. It follows the official API documentation and includes both programmatic and web-based management interfaces.

The system enables safe delegation of camera access without compromising the main administrator credentials, making it ideal for multi-user scenarios, customer access, and third-party integrations.