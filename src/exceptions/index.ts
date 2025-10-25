/**
 * Base exception class for Imou API errors
 */
export class ImouException extends Error {
  public readonly code?: string;
  
  constructor(message: string, code?: string) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    
    // Maintains proper stack trace for where our error was thrown (only available on V8)
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  toString(): string {
    return `${this.name}: ${this.message}${this.code ? ` (Code: ${this.code})` : ''}`;
  }

  getTitle(): string {
    return 'generic_error';
  }
}

/**
 * Exception thrown when connection to the API fails
 */
export class ConnectFailedException extends ImouException {
  constructor(message: string) {
    super(message);
  }

  getTitle(): string {
    return 'connect_failed';
  }
}

/**
 * Exception thrown when API request fails
 */
export class RequestFailedException extends ImouException {
  constructor(message: string, code?: string) {
    super(message, code);
  }

  getTitle(): string {
    return 'request_failed';
  }
}

/**
 * Exception thrown when app ID or secret is invalid
 */
export class InvalidAppIdOrSecretException extends ImouException {
  constructor(message: string) {
    super(message);
  }

  getTitle(): string {
    return 'appIdOrSecret_invalid';
  }
}

/**
 * Exception thrown when access token is expired or invalid
 */
export class TokenExpiredException extends ImouException {
  constructor(message: string) {
    super(message);
  }

  getTitle(): string {
    return 'token_expired';
  }
}

/**
 * Exception thrown when device is offline
 */
export class DeviceOfflineException extends ImouException {
  constructor(message: string) {
    super(message);
  }

  getTitle(): string {
    return 'device_offline';
  }
}