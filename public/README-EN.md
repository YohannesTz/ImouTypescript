### Experience Product

**Online experience of product features, after which secondary development can be based on the light application Demo. Experience address: [Click to experience light application](https://open.imoulife.com/imou-player/indexEn.html)**

### 1. Basic Usage

#### 1.1 HTML Introduction

```html
// CSS style file needs to be synchronized
<link href="./imou-player.css" rel="stylesheet" />
<script src="./imou-player.js"></script>
```

```html
Example：
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, intial-scale=1, maxium-scale=1, user-scalable=no" />
    <title>imouPlayer</title>
    <link href="./imou-player.css" rel="stylesheet" />
    <script src="./imou-player.js"></script>
  </head>
  <body>
    <!-- Provide an empty div tag -->
    <div id="root"></div>
  </body>
</html>
```

#### 1.2 Import the necessary dependency libraries. [Multi-thread Mode Settings](#section1)

**Integrate WasmLib into the public directory of your project.**

#### 1.3 javascript

```javascript
// Add DOM Container
const player = new imouPlayer({
  id: "root",
  domain: "",
  width: 800,
  height: 400,
  // Device SN
  deviceId: "7H0B18XXXXXXXX",
  channelId: 0,
  token: "Kt_hz00e4c3XXXXXXXXXXX",
  // 1-Live; 2-Playback
  type: 1,
  // Live 0-HD; 1-SD. Default
  streamId: 0,
  // Playback, cloud-Cloud Video; localRecord-Local Video. Default Cloud Video
  recordType: "cloud",
  // If the device has set a custom audio and video encryption key, enter this key;
  // If the device has only set the device password, enter the device password; in other cases, use the default device SN.
  code: "xxxxxx",
});
```

#### 1.4 imouPlayer Initialization Parameter Description

| Parameter Name | Type    | Default Value | Required | Description                                                                                                                                                                                                                                                                                                            |
| -------------- | ------- | ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| id             | String  | /             | Yes      | Container Mounting Dom's Id                                                                                                                                                                                                                                                                                            |
| domain         | String  | /             | Yes      | Request service address                                                                                                                                                                                                                                                                                                |
| width          | Number  | /             | Yes      | Container Width                                                                                                                                                                                                                                                                                                        |
| height         | Number  | /             | Yes      | Container Height                                                                                                                                                                                                                                                                                                       |
| deviceId       | String  | /             | Yes      | Device SN                                                                                                                                                                                                                                                                                                              |
| channelId      | String  | /             | Yes      | Device Channel Number                                                                                                                                                                                                                                                                                                  |
| token          | String  | /             | Yes      | KitToken for light applications                                                                                                                                                                                                                                                                                        |
| type           | String  | /             | Yes      | Play Mode: 1 Live (Live View); 2 Video Playback;                                                                                                                                                                                                                                                                       |
| recordType     | String  | /             | No       | Default Cloud Video Playback when type=2; if recordType=localRecord then Local Video Playback                                                                                                                                                                                                                          |
| beginTime      | String  | /             | No       | Playback Start Time YYYY-MM-DD HH:mm:ss                                                                                                                                                                                                                                                                                |
| endTime        | String  | /             | No       | Playback End Time YYYY-MM-DD HH:mm:ss                                                                                                                                                                                                                                                                                  |
| streamId       | String  | 0             | No       | Definition: 0 HD; 1 SD;                                                                                                                                                                                                                                                                                                |
| controls       | Boolean | true          | No       | Player Control Bar Display/Hidden                                                                                                                                                                                                                                                                                      |
| muted          | Boolean | false         | No       | Mute                                                                                                                                                                                                                                                                                                                   |
| code           | String  | /             | No       | Device Video Decryption Key,If the device has video encryption enabled, it is required. If the device has set a custom audio and video encryption key, please enter this key; if the device has only set a device password, please enter the device password; in other cases, the default is the device serial number. |

| handleError | Function | / | No | Playback error callback |

##### 1.4.1 handleError Playback error callback

| errCode | errMsg                                     |
| ------- | ------------------------------------------ |
| 1001    | Decryption failed, please re-enter the key |

#### 1.5 getKitToken Interface Protocol Description

##### Detailed Description

Obtain the light application playback token;

> Note:
>
> 1. For the domain address and signature calculation description of the protocol for developers calling the Lechange Open Platform interface in the private cloud, please refer to: [Development Specifications](https://open.imoulife.com/book/http/develop.html)
>
> 2. The validity period of kitToken is 2 hours. It is recommended that developers cache the kitToken for one hour in their own services instead of obtaining it from the open platform interface every time.

##### Request Address

https://openapi-[DataCenter].easy4ip.com/openapi/getKitToken

##### Input Parameter Description

| Parameter List | Description               | Parameter Type | Required | Default Value | Legal Value                                                                                                                |
| -------------- | ------------------------- | -------------- | -------- | ------------- | -------------------------------------------------------------------------------------------------------------------------- | --- |
| token          | Administrator accessToken | String         | Yes      |               | For accessToken acquisition protocol, please refer to: [accessToken](https://open.imoulife.com/book/http/accessToken.html) |
| deviceId       | Device SN                 | String         | Yes      |               |                                                                                                                            |
| channelId      | Device Channel Number     | String         | Yes      |               |                                                                                                                            |
| type           | Default is 0              | String         | Yes      |               | 0: All permissions; 1: Live View; 2: Video Playback (Cloud Video + Local Video); 6: PTZ movement                           |     |

#### Sample Input

```json
{
  "system": {
    "ver": "1.0",
    "appId": "lcxxxxxxxxxxxxxx",
    "sign": "812e419af25bf773d8959d7dd82dc259",
    "time": 1626313677,
    "nonce": "1686f6f4-dec7-486e-93e3-6b2740577259"
  },
  "id": "0f935cb0-5ddc-44d4-9058-6b5fc928839e",
  "params": {
    "token": "At_0000xxxxxxxxxxxxxxxxxxxxxxx",
    "deviceId": "7H0B18XXXXXXXX",
    "channelId": "0",
    "type": "0"
  }
}
```

#### Sample output

```json
{
  "result": {
    "msg": "Operation is successful.",
    "code": "0",
    "data": {
      "expireTime": 7199, // KitToken remaining validity period, in seconds
      "kitToken": "Kt_xxxxxxxxxxxxxxxxxxxx" // KitToken value
    }
  },
  "id": "0f935cb0-5ddc-44d4-9058-6b5fc928839e"
}
```

### 2. imouPlayer Method Collection

| Method Name    | Function Description                                              | Usage Example                                                             |
| -------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| play           | Start playing                                                     | player.play()                                                             |
| pause          | Pause playing                                                     | player.pause()                                                            |
| start          | Start playing after pause                                         | player.start()                                                            |
| destory        | End playing and destroy DOM                                       | player.destory()                                                          |
| capture        | Take Screenshot                                                   | player.capture()                                                          |
| startTalk      | Start Voice Talk                                                  | player.startTalk()                                                        |
| stopTalk       | End Voice Talk                                                    | player.stopTalk()                                                         |
| volume         | Set volume (0/1)                                                  | player.volume(0) // Shut Down volume <br> player.volume(1) // Open volume |
| fullScreen     | Full Screen                                                       | player.fullScreen()                                                       |
| exitFullScreen | Exit Full Screen                                                  | player.exitFullScreen()                                                   |
| startRecord    | Start screen recording                                            | player.startRecord()                                                      |
| stopRecord     | End screen recording                                              | player.stopRecord()                                                       |
| setSpeed       | Speed (0.5/1/2/4/8/16/32), Local Video does not support 32x speed | player.setSpeed(2)                                                        |

#### 2.1 Related Example Code

```Js
const text = e.Target.InnerText;
switch (text) {
  case "play":
    player.Play();
    break;
  case "pause":
    player.Pause();
    break;
  case "pause back start play":
    player.Start();
    break;
  case "take screenshot":
    player.Capture();
    break;
  case "full screen":
    player.FullScreen();
    break;
  case "exit full screen":
    player.ExitFullScreen();
    break;
  case "sound-open":
    player.Volume(1);
    break;
  case "sound-close":
    player.Volume(0);
    break;
  case "voice talk-start talk":
    player.StartTalk();
    break;
  case "voice talk-end talk":
    player.StopTalk();
    break;
  case "2 times speed":
    player.SetSpeed(2);
    break;
  default:
    break;
}
```

<h3 id="section1"></h3>

### 3. Multi-thread Mode Settings

#### The imouPlayer JSSDK supports web-based plug-in free playback of live/recorded streams encoded in H264/H265. It defaults to using multi-thread decoding (for google chrome >= version 91; firefox >= version 97; edge >= version 91); if not met, it will use single thread.

**The multi-thread mode has better performance in the same environment, but requires cross-origin embed policy configuration for the service.**

- **Import WasmLib into the public directory of your project (important and necessary).**

- Configure the front-end service to add Cross-Origin-Opener-Policy and Cross-Origin-Embedder-Policy in the response headers:

  - node service

  ```javascript
  response.SetHeader("Cross-Origin-Opener-Policy", "same-origin");
  response.SetHeader("Cross-Origin-Embedder-Policy", "require-corp");
  ```

  - nginx service

  ```javascript
  add_header Cross-Origin-Opener-Policy "same-origin";
  add_header Cross-Origin-Embedder-Policy "require-corp";
  ```

### Frequently Asked Questions

1. When establishing a websocket connection for live/recorded playback, talkback, etc., The returned information is 404? <br/>
   A 404 response may indicate that the stream source has timed out and is invalid. For real-time recording, talkback, live streaming, and video download, avoid making requests in advance. Trigger the interface to obtain the stream address only when needed to prevent stream source timeout and invalidity, and to avoid confusion caused by simultaneous requests to different stream sources.

2. Initiating talkback, no sound on the device side? <br/>
   It is possible that the channel audio format is ACC, but the RTSP signaling returns L16. Currently, talkback through NVR and channel IPC does not support L16.

3. Multiple player pages on the page, causing lag issues <br/>
   Due to the need to decrypt the stream and the rendering layer using canvas, the performance requirements are higher than pure video. However, when multiple players exist simultaneously, if the computer performance is poor or the browser version is too low, the multi-screen player may experience lag issues.
