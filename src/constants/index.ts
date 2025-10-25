// API Endpoints
export const API_ENDPOINTS = {
  // Authentication
  ACCESS_TOKEN: '/openapi/accessToken',
  
  // Device Management
  LIST_DEVICE_DETAILS: '/openapi/listDeviceDetailsByPage',
  BIND_DEVICE: '/openapi/bindDevice',
  UNBIND_DEVICE: '/openapi/unBindDevice',
  GET_DEVICE_ONLINE: '/openapi/deviceOnline',
  RESTART_DEVICE: '/openapi/restartDevice',
  GET_DEVICE_POWER_INFO: '/openapi/getDevicePowerInfo',
  
  // Device Control
  CONTROL_DEVICE_PTZ: '/openapi/controlMovePTZ',
  SET_DEVICE_SNAP: '/openapi/setDeviceSnapEnhanced',
  
  // Device Configuration
  MODIFY_DEVICE_ALARM_STATUS: '/openapi/modifyDeviceAlarmStatus',
  GET_DEVICE_ALARM_PARAM: '/openapi/getDeviceAlarmParam',
  GET_DEVICE_STATUS: '/openapi/getDeviceCameraStatus',
  SET_DEVICE_STATUS: '/openapi/setDeviceCameraStatus',
  GET_DEVICE_NIGHT_VISION_MODE: '/openapi/getNightVisionMode',
  SET_DEVICE_NIGHT_VISION_MODE: '/openapi/setNightVisionMode',
  GET_DEVICE_OSD: '/openapi/queryDeviceOsd',
  SET_DEVICE_OSD: '/openapi/setDeviceOsd',
  GET_FRAME_REVERSE_STATUS: '/openapi/frameReverseStatus',
  SET_FRAME_REVERSE_STATUS: '/openapi/modifyFrameReverseStatus',
  GET_FILL_LIGHT_SENSITIVITY: '/openapi/getFillLightSensitivity',
  SET_FILL_LIGHT_SENSITIVITY: '/openapi/setFillLightSensitivity',
  GET_ZOOM_FOCUS: '/openapi/getZoomFocus',
  SET_ZOOM_FOCUS: '/openapi/setZoomFocus',

  // Alarm Configuration
  GET_DEVICE_ALARM_PLAN: '/openapi/deviceAlarmPlan',
  SET_DEVICE_ALARM_PLAN: '/openapi/modifyDeviceAlarmPlan',
  SET_DEVICE_ALARM_SENSITIVITY: '/openapi/setDeviceAlarmSensitivity',
  SET_DEVICE_ALARM_REGION: '/openapi/setDeviceAlarmRegion',

  // Collection Points
  GET_COLLECTION: '/openapi/getCollection',
  SET_COLLECTION: '/openapi/setCollection',
  DELETE_COLLECTION: '/openapi/deleteCollection',
  MODIFY_COLLECTION: '/openapi/modifyCollection',
  TURN_COLLECTION: '/openapi/turnCollection',

  // Cruise Configuration
  GET_TIME_CRUISE_PLAN: '/openapi/getTimeCruisePlan',
  SET_TIME_CRUISE_PLAN: '/openapi/setTimeCruisePlan',

  // WiFi Configuration
  WIFI_AROUND: '/openapi/wifiAround',
  CONTROL_DEVICE_WIFI: '/openapi/controlDeviceWifi',
  CURRENT_DEVICE_WIFI: '/openapi/currentDeviceWifi',

  // Timezone Configuration
  TIME_ZONE_CONFIG_BY_DAY: '/openapi/timeZoneConfigByDay',
  TIME_ZONE_CONFIG_BY_WEEK: '/openapi/timeZoneConfigByWeek',
  TIME_ZONE_QUERY_BY_DAY: '/openapi/timeZoneQueryByDay',
  TIME_ZONE_QUERY_BY_WEEK: '/openapi/timeZoneQueryByWeek',
  
  // Live Streaming
  BIND_DEVICE_LIVE: '/openapi/bindDeviceLive',
  UNBIND_LIVE: '/openapi/unbindLive',
  GET_DEVICE_LIVE_INFO: '/openapi/getLiveStreamInfo',
  LIVE_LIST: '/openapi/liveList',
  QUERY_LIVE_STATUS: '/openapi/queryLiveStatus',
  MODIFY_LIVE_PLAN_STATUS: '/openapi/modifyLivePlanStatus',
  MODIFY_LIVE_PLAN: '/openapi/modifyLivePlan',
  GET_KIT_TOKEN: '/openapi/getKitToken',
  
  // Device Storage
  DEVICE_STORAGE: '/openapi/deviceStorage',
  DEVICE_SDCARD_STATUS: '/openapi/deviceSdcardStatus',
  RECOVER_SDCARD: '/openapi/recoverSDCard',
  
  // Message Push
  SET_MESSAGE_CALLBACK: '/openapi/setMessageCallback',
  GET_MESSAGE_CALLBACK: '/openapi/getMessageCallback',
  
  // Local Recording
  QUERY_LOCAL_RECORDS: '/openapi/queryLocalRecords',
  QUERY_LOCAL_RECORD_NUM: '/openapi/queryLocalRecordNum',
  QUERY_LOCAL_RECORD_BITMAP: '/openapi/queryLocalRecordBitmap',
  SET_LOCAL_RECORD_PLAN_RULES: '/openapi/setLocalRecordPlanRules',
  QUERY_LOCAL_RECORD_PLAN: '/openapi/queryLocalRecordPlan',
  SET_LOCAL_RECORD_STREAM: '/openapi/setLocalRecordStream',
  QUERY_LOCAL_RECORD_STREAM: '/openapi/queryLocalRecordStream',
  
  // Cloud Recording
  GET_CLOUD_RECORDS: '/openapi/getCloudRecords',
  QUERY_CLOUD_RECORDS: '/openapi/queryCloudRecords',
  QUERY_CLOUD_RECORD_NUM: '/openapi/queryCloudRecordNum',
  QUERY_CLOUD_RECORD_BITMAP: '/openapi/queryCloudRecordBitmap',
  DELETE_CLOUD_RECORDS: '/openapi/deleteCloudRecords',
  
  // Cloud Storage
  OPEN_CLOUD_RECORD: '/openapi/openCloudRecord',
  GET_DEVICE_CLOUD: '/openapi/getDeviceCloud',
  DEVICE_CLOUD_LIST: '/openapi/deviceCloudList',
  UNBIND_DEVICE_CLOUD: '/openapi/unBindDeviceCloud',
  UNUSED_CLOUD_LIST: '/openapi/unUsedCloudList',
  QUERY_CLOUD_RECORD_CALL_NUM: '/openapi/queryCloudRecordCallNum',
  SET_STORAGE_STRATEGY: '/openapi/setStorageStrategy',
  SET_ALL_STORAGE_STRATEGY: '/openapi/setAllStorageStrategy',
  
  // Sub-accounts
  CREATE_SUB_ACCOUNT: '/openapi/createSubAccount',
  DELETE_SUB_ACCOUNT: '/openapi/deleteSubAccount',
  LIST_SUB_ACCOUNT: '/openapi/listSubAccount',
  SUB_ACCOUNT_TOKEN: '/openapi/subAccountToken',
  ADD_POLICY: '/openapi/addPolicy',
  CLEAR_POLICY: '/openapi/clearPolicy',
  QUERY_DEVICE_PERMISSION: '/openapi/queryDevicePermission',
  DELETE_DEVICE_PERMISSION: '/openapi/deleteDevicePermission',
  LIST_SUB_ACCOUNT_DEVICE: '/openapi/listSubAccountDevice',
  GET_OPEN_ID_BY_ACCOUNT: '/openapi/getOpenIdByAccount',
  
  // IoT Devices
  GET_IOT_DEVICE_PROPERTIES: '/openapi/getIotDeviceProperties',
  SET_IOT_DEVICE_PROPERTIES: '/openapi/setIotDeviceProperties',
  IOT_DEVICE_CONTROL: '/openapi/iotDeviceControl',
} as const;

// Error codes
export const ERROR_CODES = {
  SUCCESS: '0',
  TOKEN_OVERDUE: 'TK1002',
  INVALID_SIGN: 'SN1001',
  INVALID_APP: 'SN1004',
  DEVICE_OFFLINE: 'DV1007',
  NO_STORAGE_MEDIUM: 'DV1049',
  LIVE_NOT_EXIST: 'LV1002',
  LIVE_ALREADY_EXIST: 'LV1001'
} as const;

// Parameter keys
export const PARAM_KEYS = {
  APP_ID: 'appId',
  APP_SECRET: 'appSecret',
  SYSTEM: 'system',
  ACCESS_TOKEN: 'accessToken',
  CURRENT_DOMAIN: 'currentDomain',
  DEVICE_ID: 'deviceId',
  CHANNEL_ID: 'channelId',
  VER: 'ver',
  SIGN: 'sign',
  TIME: 'time',
  NONCE: 'nonce',
  PARAMS: 'params',
  ID: 'id',
  RESULT: 'result',
  CODE: 'code',
  MSG: 'msg',
  DATA: 'data',
  PAGE: 'page',
  PAGE_SIZE: 'pageSize',
  TOKEN: 'token',
  PRODUCT_ID: 'productId',
  PARENT_PRODUCT_ID: 'parentProductId',
  PARENT_DEVICE_ID: 'parentDeviceId',
  CHANNEL_NUM: 'channelNum',
  MODE: 'mode',
  ENABLE_TYPE: 'enableType',
  ENABLE: 'enable',
  COUNT: 'count',
  DEVICE_LIST: 'deviceList',
  DEVICE_NAME: 'deviceName',
  DEVICE_STATUS: 'deviceStatus',
  DEVICE_ABILITY: 'deviceAbility',
  DEVICE_VERSION: 'deviceVersion',
  BRAND: 'brand',
  DEVICE_MODEL: 'deviceModel',
  CHANNEL_LIST: 'channelList',
  CHANNEL_NAME: 'channelName',
  CHANNEL_STATUS: 'channelStatus',
  CHANNEL_ABILITY: 'channelAbility',
  STREAM_ID: 'streamId',
  OPERATION: 'operation',
  DURATION: 'duration',
  PROPERTIES: 'properties',
  STATUS: 'status',
  CURRENT_OPTION: 'current_option',
  MODES: 'modes',
  OPTIONS: 'options',
  CHANNELS: 'channels',
  USED_BYTES: 'usedBytes',
  TOTAL_BYTES: 'totalBytes',
  STREAMS: 'streams',
  HLS: 'hls',
  URL: 'url',
  REF: 'ref',
  CONTENT: 'content',
  ON_LINE: 'onLine',
  MULTI_FLAG: 'multiFlag'
} as const;

// Switch type abilities mapping
export const SWITCH_TYPE_ABILITY = {
  motion_detect: ['MobileDetect', 'MotionDetect', 'AlarmMD'],
  close_camera: ['CloseCamera'],
  white_light: ['WhiteLight', 'ChnWhiteLight'],
  ab_alarm_sound: ['AbAlarmSound'],
  audio_encode_control: ['AudioEncodeControl', 'AudioEncodeControlV2'],
  header_detect: ['HeaderDetect', 'AiHuman', 'SMDH']
} as const;

// Button type abilities mapping
export const BUTTON_TYPE_ABILITY = {
  restart_device: ['Reboot'],
  ptz_up: ['PT', 'PTZ'],
  ptz_down: ['PT', 'PTZ'],
  ptz_left: ['PT', 'PTZ'],
  ptz_right: ['PT', 'PTZ']
} as const;

// Select type abilities mapping
export const SELECT_TYPE_ABILITY = {
  night_vision_mode: ['NVM']
} as const;

// Sensor type abilities mapping
export const SENSOR_TYPE_ABILITY = {
  storage_used: ['LocalStorage', 'LocalStorageEnable'],
  battery: ['Electric']
} as const;

// Ability levels
export const ABILITY_LEVEL_TYPE = {
  MobileDetect: 2,
  MotionDetect: 2,
  PT: 2,
  PTZ: 2,
  CloseCamera: 2,
  WhiteLight: 1,
  ChnWhiteLight: 2,
  AbAlarmSound: 1,
  AudioEncodeControl: 2,
  AudioEncodeControlV2: 2,
  NVM: 2,
  LocalStorage: 1,
  LocalStorageEnable: 1,
  Reboot: 1,
  Electric: 3,
  HeaderDetect: 2,
  AlarmMD: 2,
  HumanDetect: 2,
  AiHuman: 2,
  SMDH: 2
} as const;

// Switch type enable parameters
export const SWITCH_TYPE_ENABLE = {
  motion_detect: ['motionDetect', 'mobileDetect'],
  close_camera: ['closeCamera'],
  white_light: ['whiteLight'],
  audio_encode_control: ['audioEncodeControl'],
  ab_alarm_sound: ['abAlarmSound'],
  header_detect: ['headerDetect', 'aiHuman', 'smdHuman']
} as const;

// PTZ button parameter values
export const BUTTON_TYPE_PARAM_VALUE = {
  ptz_up: 0,
  ptz_down: 1,
  ptz_left: 2,
  ptz_right: 3
} as const;

// Default configuration
export const DEFAULT_CONFIG = {
  API_URL: 'openapi.easy4ip.com:443',
  TIMEOUT: 30000,
  VERSION: '1.0'
} as const;