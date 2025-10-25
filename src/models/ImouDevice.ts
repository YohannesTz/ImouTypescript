import { ImouChannel as IImouChannel, ImouDevice as IImouDevice } from '../types';

/**
 * Represents a device channel
 */
export class ImouChannel implements IImouChannel {
  constructor(
    public readonly channelId: string,
    public readonly channelName: string,
    public readonly channelStatus: string,
    public readonly channelAbility: string
  ) {}

  /**
   * Check if channel has specific capability
   */
  hasCapability(capability: string): boolean {
    return this.channelAbility.includes(capability);
  }

  /**
   * Get channel capabilities as array
   */
  getCapabilities(): string[] {
    return this.channelAbility.split(',').map(cap => cap.trim()).filter(Boolean);
  }
}

/**
 * Represents an Imou device
 */
export class ImouDevice implements IImouDevice {
  public deviceAbility: string = 'unknown';
  public deviceVersion: string = 'unknown';
  public channelList: ImouChannel[] = [];
  public productId?: string;
  public parentProductId?: string;
  public parentDeviceId?: string;
  public channelNum?: number;
  public multiFlag?: boolean;
  private _isIpc: boolean = false;

  constructor(
    public readonly deviceId: string,
    public readonly deviceName: string,
    public readonly deviceStatus: string,
    public readonly brand: string,
    public readonly deviceModel: string
  ) {}

  /**
   * Set device capabilities
   */
  setDeviceAbility(deviceAbility: string): void {
    this.deviceAbility = deviceAbility;
  }

  /**
   * Set device version
   */
  setDeviceVersion(deviceVersion: string): void {
    this.deviceVersion = deviceVersion;
  }

  /**
   * Set device channels
   */
  setChannels(channels: ImouChannel[]): void {
    this.channelList = channels;
  }

  /**
   * Set channel number
   */
  setChannelNumber(channelNumber: number): void {
    this.channelNum = channelNumber;
  }

  /**
   * Set product ID
   */
  setProductId(productId: string): void {
    this.productId = productId;
  }

  /**
   * Set parent product ID
   */
  setParentProductId(parentProductId: string): void {
    this.parentProductId = parentProductId;
  }

  /**
   * Set parent device ID
   */
  setParentDeviceId(parentDeviceId: string): void {
    this.parentDeviceId = parentDeviceId;
  }

  /**
   * Set multi-flag
   */
  setIsMulti(isMulti: boolean): void {
    this.multiFlag = isMulti;
  }

  /**
   * Check if device is an IP camera
   */
  get isIpc(): boolean {
    return (this.channelNum !== undefined && this.channelNum === 1) || !!this.multiFlag;
  }

  /**
   * Get device capabilities as array
   */
  getCapabilities(): string[] {
    return this.deviceAbility.split(',').map(cap => cap.trim()).filter(Boolean);
  }

  /**
   * Check if device has specific capability
   */
  hasCapability(capability: string): boolean {
    return this.deviceAbility.includes(capability);
  }

  /**
   * Get first channel (convenience method)
   */
  getFirstChannel(): ImouChannel | undefined {
    return this.channelList[0];
  }

  /**
   * Get channel by ID
   */
  getChannelById(channelId: string): ImouChannel | undefined {
    return this.channelList.find(channel => channel.channelId === channelId);
  }

  /**
   * Check if device is online
   */
  get isOnline(): boolean {
    return this.deviceStatus === 'online' || this.deviceStatus === '1';
  }

  /**
   * Get device info as plain object
   */
  toJSON(): IImouDevice {
    return {
      deviceId: this.deviceId,
      deviceName: this.deviceName,
      deviceStatus: this.deviceStatus,
      deviceAbility: this.deviceAbility,
      deviceVersion: this.deviceVersion,
      brand: this.brand,
      deviceModel: this.deviceModel,
      channelList: this.channelList,
      productId: this.productId,
      parentProductId: this.parentProductId,
      parentDeviceId: this.parentDeviceId,
      channelNum: this.channelNum,
      multiFlag: this.multiFlag
    };
  }
}