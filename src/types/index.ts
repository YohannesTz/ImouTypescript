// Device capability types based on faq_ability.md
export type DeviceCapabilityClass1 = 
  | 'WLAN' | 'DHP2P' | 'MT' | 'NetSDK' | 'HSEncrypt' | 'CloudStorage' | 'DPS' | 'AGW'
  | 'LocalStorage' | 'LocalStorageEnable' | 'PlaybackByFilename' | 'BreathingLight'
  | 'ShineLight' | 'RegCode' | 'RD' | 'RDV2' | 'FaceCapture' | 'CK' | 'NMPv1' | 'NMPRC'
  | 'TextPush' | 'SLAlarm' | 'LocalRecord' | 'SR' | 'QA' | 'AntiAddiction' | 'AntiAddictionSet'
  | 'AntiAddictionForbid' | 'XUpgrade' | 'AGWDisarm' | 'REMINDER' | 'Auth' | 'ModifyPassword'
  | 'TimeSync' | 'BRestartFormat' | 'Siren' | 'LinkageSiren' | 'SirenTime' | 'WhiteLight'
  | 'WLV2' | 'InfraredLight' | 'SearchLight' | 'NonAccessoriesAdd' | 'CallAbility' | 'CAV2'
  | 'NoVA' | 'Dormant' | 'RTSV1' | 'PBSV1' | 'TSV1' | 'RTSV2' | 'PBSV2' | 'TSV2' | 'ESV1'
  | 'CallByRtsp' | 'DaySummerTime' | 'WeekSummerTime' | 'SummerTimeOffset' | 'TAP' | 'SceneMode'
  | 'SMT' | 'TimeFormat' | 'DDT' | 'ACT' | 'SIMCA' | 'OpenDoorByFace' | 'OpenDoorByTouch'
  | 'Ring' | 'CustomRing' | 'CustomReply' | 'LinkDevAlarm' | 'LinkAccDevAlarm' | 'AbAlarmSound'
  | 'PlaySound' | 'PlaySoundModify' | 'DLOCS' | 'CheckAbDecible' | 'Reboot' | 'SCCode'
  | 'RingAlarmSound' | 'RASV1' | 'AccessoryAlarmSound' | 'InstantDisAlarm' | 'IDAP'
  | 'DeviceAlarmSound' | 'AX' | 'TimingGraphics' | 'TalkV2' | 'ErrReport' | 'DevReset'
  | 'TLSEnable' | 'TCM' | 'NEC' | 'ME' | 'EWL' | 'TSVO' | 'TSVS' | 'DLS' | 'DHPenetrate'
  | 'MesTrans' | 'PicTrans' | 'DataTrans' | 'LRRF' | 'LRRB' | 'UPNP' | 'AH' | 'IOTTUNNEL';

export type DeviceCapabilityClass2 = 
  | 'AlarmMD' | 'PTZ' | 'PT' | 'PT1' | 'PT2' | 'AudioEncodeOff' | 'AudioEncodeControl'
  | 'AudioEncodeControlV2' | 'FrameReverse' | 'RemoteControl' | 'Panorama' | 'PanoOrder'
  | 'WideAngle' | 'MDW' | 'MDS' | 'HeaderDetect' | 'FaceDetect' | 'CollectionPoint'
  | 'TimedCruise' | 'SmartLocate' | 'SmartTrack' | 'NumberStat' | 'ManNumDec' | 'AlarmPIR'
  | 'AlarmPIRV2' | 'HUBAlarmPIRV2' | 'AlarmPIRV3' | 'AlarmPIRV4' | 'MobileDetect'
  | 'ZoomFocus' | 'CloseCamera' | 'HoveringAlarm' | 'HAV2' | 'HAV3' | 'HAV4' | 'BeOpenedDoor'
  | 'RtFaceDetect' | 'RtFaceCompa' | 'CloseDormant' | 'ElecReport' | 'WifiReport' | 'HeatMap'
  | 'AiHumanCar' | 'AiHuman' | 'AiCar' | 'WideDynamic' | 'WDRV2' | 'TalkSoundModify'
  | 'VideoMotionSMD' | 'ChnLocalStorage' | 'OSD' | '1080P' | 'MSS' | 'ChnErrReport' | 'CCR'
  | 'CLW' | 'CLDA' | 'NVM' | 'LEDS' | 'ELCM' | 'RL' | 'CCS' | 'CCSS' | 'SDLIFE'
  | 'PostFaceDetect' | 'PostFaceAnalysis' | 'OPLOG' | 'INTERALARM' | 'RUNLOG' | 'LEDSW' | 'DEVSHA';

export type DeviceCapabilityClass3 = 
  | 'AudioTalk' | 'AudioTalkV1' | 'AlarmSound' | 'Electric' | 'WIFI';

export type DeviceCapability = DeviceCapabilityClass1 | DeviceCapabilityClass2 | DeviceCapabilityClass3;

// API Response types
export interface ApiResponse<T = Record<string, unknown>> {
  result: {
    code: string;
    msg: string;
    data?: T;
  };
  id: string;
}

export interface AccessTokenResponse {
  accessToken: string;
  currentDomain?: string;
}

// Device types
export interface ImouChannel {
  channelId: string;
  channelName: string;
  channelStatus: string;
  channelAbility: string;
}

export interface ImouDevice {
  deviceId: string;
  deviceName: string;
  deviceStatus: string;
  deviceAbility: string;
  deviceVersion: string;
  brand: string;
  deviceModel: string;
  channelList?: ImouChannel[];
  productId?: string;
  parentProductId?: string;
  parentDeviceId?: string;
  channelNum?: number;
  multiFlag?: boolean;
}

export interface DeviceListResponse {
  count: number;
  deviceList: ImouDevice[];
}

// PTZ operation types
export enum PTZOperation {
  UP = 0,
  DOWN = 1,
  LEFT = 2,
  RIGHT = 3
}

// Night vision modes
export type NightVisionMode = 'Auto' | 'Color' | 'BlackWhite';

// Device status types
export interface DeviceStatusResponse {
  status: string;
  currentOption?: string;
  modes?: string[];
  options?: string[];
}

export interface DeviceOnlineResponse {
  onLine: boolean;
}

export interface DeviceStorageResponse {
  channels: Array<{
    channelId: string;
    usedBytes: number;
    totalBytes: number;
  }>;
}

export interface LiveStreamResponse {
  streams: Array<{
    streamId: number;
    hls: {
      url: string;
    };
  }>;
}

export interface DeviceSnapResponse {
  url: string;
}

// IoT device types
export interface IoTDevicePropertiesResponse {
  properties: Record<string, unknown>;
}

export interface DevicePowerInfo {
  electric?: number;
  litElec?: number;
  alkElec?: number;
}

// Request parameter types
export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface DeviceParams {
  deviceId: string;
  channelId?: string;
}

export interface PTZControlParams extends DeviceParams {
  operation: PTZOperation;
  duration: number;
}

export interface DeviceStatusParams extends DeviceParams {
  enableType: string;
  enable?: boolean;
}

export interface NightVisionParams extends DeviceParams {
  mode: NightVisionMode;
}

export interface IoTDeviceParams {
  deviceId: string;
  productId: string;
  properties?: string[] | Record<string, unknown>;
}

export interface IoTControlParams extends IoTDeviceParams {
  ref: string;
  content: Record<string, unknown>;
}

// Error types
export interface ImouError extends Error {
  code?: string;
  message: string;
}

// Sub-account types
export interface SubAccount {
  openId: string;
  account: string;
  createTime?: string;
}

export interface SubAccountToken {
  accessToken: string;
  expireTime: number;
}

export interface SubAccountPermission {
  permission: string;
  resource: string;
}

// Sub-account management types
export interface CreateSubAccountParams {
  account: string; // Mobile phone number or email
}

export interface CreateSubAccountResponse {
  openid: string;
}

export interface DeleteSubAccountParams {
  openid: string;
}

export interface ListSubAccountParams {
  pageNo?: number;
  pageSize?: number;
}

export interface ListSubAccountResponse {
  accounts: SubAccount[];
  pageNo: number;
  pageSize: number;
  total: number;
}

export interface SubAccountTokenParams {
  openid: string;
}

export interface SubAccountTokenResponse {
  accessToken: string;
  expireTime: number;
}

export interface GetOpenIdByAccountParams {
  account: string;
}

export interface GetOpenIdByAccountResponse {
  openid: string;
}

export interface PolicyStatement {
  permission: string; // e.g., "Ptz,Talk,Config" or "Real"
  resource: string[]; // e.g., ["dev:469631729", "cam:544229080:1"]
}

export interface SubAccountPolicy {
  statement: PolicyStatement[];
}

export interface AddPolicyParams {
  openid: string;
  policy: SubAccountPolicy;
}

export interface ClearPolicyParams {
  openid: string;
}

export interface QueryDevicePermissionParams {
  openid: string;
  deviceId: string;
  channelId?: string;
}

export interface QueryDevicePermissionResponse {
  permissions: string[];
}

export interface DeleteDevicePermissionParams {
  openid: string;
  deviceId: string;
  channelId?: string;
}

export interface ListSubAccountDeviceParams {
  openid: string;
  pageNo?: number;
  pageSize?: number;
}

export interface ListSubAccountDeviceResponse {
  devices: ImouDevice[];
  pageNo: number;
  pageSize: number;
  total: number;
}

// Device binding types
export interface DeviceBindParams {
  deviceId: string;
  code?: string;
  encryptCode?: string;
}

// Live streaming types
export interface LiveStreamParams {
  deviceId: string;
  channelId: string;
  streamId?: number;
  liveMode?: string;
}

export interface LiveStreamInfo {
  token: string;
  url: string;
  status: string;
  expireTime?: number;
}

export interface LivePlan {
  beginTime: string;
  endTime: string;
  enable: boolean;
  weekDay?: string;
}

export interface KitTokenParams {
  deviceId: string;
  channelId: string;
  type?: string; // 0: All permissions; 1: Live View; 2: Video Playback; 6: PTZ movement
}

export interface KitTokenResponse {
  kitToken: string;
  expireTime: number;
}

// Device Storage types
export interface DeviceStorageResponse {
  totalBytes: number;
  usedBytes: number;
}

export interface DeviceSDCardStatusResponse {
  status: 'empty' | 'normal' | 'abnormal' | 'recovering';
}

export interface RecoverSDCardResponse {
  result: 'start-recover' | 'no-sdcard' | 'in-recover' | 'sdcard-error';
}

// Message Push types
export interface MessageCallbackParams {
  status: 'on' | 'off';
  callbackUrl?: string;
  callbackFlag?: string; // alarm,deviceStatus,numberstat,faceAnalysis
  basePush?: string; // "1": push; "2": no push
}

export interface MessageCallbackResponse {
  status: string;
  callbackUrl: string;
  callbackFlag: string;
}

// Recording types
export interface LocalRecord {
  recordId: string;
  fileLength: number;
  channelID: string; // Note: API uses channelID not channelId
  beginTime: string;
  endTime: string;
  type: string;
}

export interface LocalRecordBitmapParams {
  deviceId: string;
  channelId: string;
  year: number;
  month: number;
}

export interface LocalRecordBitmapResponse {
  bitmap: string;
}

export interface LocalRecordNumParams {
  deviceId: string;
  channelId: string;
  beginTime: string;
  endTime: string;
  type?: string;
}

export interface LocalRecordNumResponse {
  recordNum: number;
}

export interface LocalRecordsParams {
  deviceId: string;
  channelId: string;
  beginTime: string;
  endTime: string;
  type?: string;
  queryRange: string; // Format: "1-30"
}

export interface LocalRecordsResponse {
  records: LocalRecord[];
}

export interface CloudRecord {
  recordId: string;
  deviceId: string;
  channelId: string;
  beginTime: string;
  endTime: string;
  size: string;
  thumbUrl?: string;
  encryptMode?: number;
  recordRegionId?: string;
  type?: string;
}

export interface RecordQueryParams {
  deviceId: string;
  channelId: string;
  beginTime: string;
  endTime: string;
  type?: string;
  queryRange?: string;
  count?: number;
}

export interface LocalRecordPlan {
  beginTime: string;
  endTime: string;
  period: string;
}

// Cloud storage types
export interface CloudStorageStrategy {
  deviceCloudId: string;
  recordSaveDays: string;
  strategyId: string;
  useStatus: number;
  cloudStatus: number;
  cloudType: number;
  startTime?: string;
  endTime?: string;
  validDays?: number;
}

export interface CloudStorageParams {
  deviceId: string;
  channelId: string;
  strategyId: string;
  deviceCloudId?: string;
}

// Message callback types
export interface MessageCallback {
  callbackUrl: string;
  callbackFlag: string;
}

// Response types for new endpoints
export interface SubAccountListResponse {
  count: number;
  subAccounts: SubAccount[];
}

export interface LiveStreamListResponse {
  count: number;
  lives: LiveStreamInfo[];
}

export interface LocalRecordsResponse {
  records: LocalRecord[];
}

export interface CloudRecordsResponse {
  records: CloudRecord[];
}

export interface CloudStorageListResponse {
  strategies: CloudStorageStrategy[];
}

// Device Configuration types
export interface NightVisionModeResponse {
  mode: string;
  modes: string[];
}

export interface NightVisionModeParams {
  deviceId: string;
  channelId: string;
  mode: string;
}

export interface AlarmStatusParams {
  deviceId: string;
  channelId: string;
  enable: boolean;
}

export interface DeviceCameraStatusResponse {
  enable: boolean;
}

export interface DeviceCameraStatusParams {
  deviceId: string;
  channelId: string;
  enable: boolean;
}

export interface DeviceOSDParams {
  deviceId: string;
  channelId: string;
  osdInfo: {
    enable: boolean;
    text?: string;
    position?: string;
  };
}

export interface DeviceOSDResponse {
  enable: boolean;
  text: string;
  position: string;
}

export interface FrameReverseParams {
  deviceId: string;
  channelId: string;
  enable: boolean;
}

export interface FrameReverseResponse {
  enable: boolean;
}

export interface FillLightSensitivityParams {
  deviceId: string;
  channelId: string;
  sensitivity: number;
}

export interface FillLightSensitivityResponse {
  sensitivity: number;
}

// Alarm Configuration types
export interface AlarmPlanRule {
  period: string;
  enable: boolean;
  beginTime: string;
  endTime: string;
}

export interface AlarmPlanResponse {
  channelId: string;
  rules: AlarmPlanRule[];
}

export interface AlarmPlanParams {
  deviceId: string;
  channelId: string;
  rules: AlarmPlanRule[];
}

export interface AlarmParamResponse {
  row: number;
  column: number;
  sensitive: number;
  threshold: number;
  region: string;
}

export interface AlarmSensitivityParams {
  deviceId: string;
  channelId: string;
  sensitive: number;
}

export interface AlarmRegionParams {
  deviceId: string;
  channelId: string;
  region: string;
}

// Collection Point types
export interface CollectionPoint {
  name: string;
}

export interface CollectionResponse {
  collections: CollectionPoint[];
}

export interface CollectionParams {
  deviceId: string;
  channelId: string;
  name: string;
}

export interface CollectionTurnParams {
  deviceId: string;
  channelId: string;
  name: string;
}

// Cruise Configuration types
export interface CruisePlan {
  enable: boolean;
  beginTime: string;
  endTime: string;
  period: string;
}

export interface CruiseResponse {
  plans: CruisePlan[];
}

export interface CruiseParams {
  deviceId: string;
  channelId: string;
  plans: CruisePlan[];
}

// Zoom Focus types
export interface ZoomFocusChannel {
  channelId: string;
  zoomFocus: string;
}

export interface ZoomFocusResponse {
  channels: ZoomFocusChannel[];
}

export interface ZoomFocusParams {
  deviceId: string;
  channelId: string;
  zoomFocus: string;
}

// WiFi Configuration types
export interface WiFiNetwork {
  ssid: string;
  bssid: string;
  linkStatus: number;
  auth: string;
  intensity: number;
}

export interface WiFiAroundResponse {
  enable: boolean;
  wLan: WiFiNetwork[];
}

export interface WiFiControlParams {
  deviceId: string;
  ssid: string;
  password?: string;
}

export interface CurrentWiFiResponse {
  ssid: string;
  bssid: string;
  linkStatus: number;
  auth: string;
  intensity: number;
}

// Timezone Configuration types
export interface TimeZoneParams {
  deviceId: string;
  areaIndex: string;
  timeZone: string;
  beginSunTime?: string;
  endSunTime?: string;
}

export interface TimeZoneResponse {
  areaIndex: string;
  timeZone: string;
  beginSunTime?: string;
  endSunTime?: string;
}

// Local Recording types
export interface LocalRecordPlanRule {
  beginTime: string;
  endTime: string;
  period: string;
}

export interface LocalRecordPlanResponse {
  rules: LocalRecordPlanRule[];
}

export interface LocalRecordPlanParams {
  deviceId: string;
  channelId: string;
  rules: LocalRecordPlanRule[];
}

export interface LocalRecordStreamResponse {
  streamType: string;
}

export interface LocalRecordStreamParams {
  deviceId: string;
  channelId: string;
  streamType: string;
}

// Configuration types
export interface ImouClientConfig {
  appId: string;
  appSecret: string;
  apiUrl?: string;
  timeout?: number;
}