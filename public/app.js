class ImouControlPanel {
    constructor() {
        this.apiBase = '/api';
        this.selectedDevice = null;
        this.selectedChannel = null;
        this.isRecording = false;
        this.recordingStartTime = null;
        this.recordingTimer = null;
        this.currentStream = null;
        this.currentPlayer = null;
        this.playbackPlayer = null;

        this.init();
    }

    async init() {
        this.bindEvents();
        await this.checkConnection();
        await this.loadDevices();
        
        // Initialize sub-account management (independent of device selection)
        this.initializeSubAccountManagement();
    }

    bindEvents() {
        // Device controls
        document.getElementById('refresh-devices').addEventListener('click', () => this.loadDevices());
        document.getElementById('device-select').addEventListener('change', (e) => this.selectDevice(e.target.value));
        document.getElementById('add-device-btn').addEventListener('click', () => this.showAddDeviceModal());

        // Preview controls
        document.getElementById('start-preview').addEventListener('click', () => this.startPreview());
        document.getElementById('stop-preview').addEventListener('click', () => this.stopPreview());
        document.getElementById('take-snapshot').addEventListener('click', () => this.takeSnapshot());

        // PTZ controls
        document.getElementById('ptz-up').addEventListener('click', () => this.movePTZ('up'));
        document.getElementById('ptz-down').addEventListener('click', () => this.movePTZ('down'));
        document.getElementById('ptz-left').addEventListener('click', () => this.movePTZ('left'));
        document.getElementById('ptz-right').addEventListener('click', () => this.movePTZ('right'));
        document.getElementById('ptz-home').addEventListener('click', () => this.movePTZHome());

        // PTZ duration slider
        const durationSlider = document.getElementById('ptz-duration');
        const durationValue = document.getElementById('duration-value');
        durationSlider.addEventListener('input', (e) => {
            durationValue.textContent = e.target.value + 'ms';
        });

        // Recording controls
        document.getElementById('start-recording').addEventListener('click', () => this.startRecording());
        document.getElementById('stop-recording').addEventListener('click', () => this.stopRecording());
        document.getElementById('refresh-recordings').addEventListener('click', () => this.loadRecordings());
        document.getElementById('load-recordings').addEventListener('click', () => this.loadRecordings());
        
        // Sub-account controls
        document.getElementById('create-subaccount').addEventListener('click', () => {
            console.log('Create sub-account button clicked');
            this.createSubAccount();
        });
        document.getElementById('create-with-device-access').addEventListener('click', () => {
            console.log('Create with device access button clicked');
            this.createSubAccountWithDeviceAccess();
        });
        document.getElementById('test-connection').addEventListener('click', () => {
            console.log('Test connection button clicked');
            this.testSubAccountConnection();
        });
        document.getElementById('prev-page').addEventListener('click', () => this.previousPage());
        document.getElementById('next-page').addEventListener('click', () => this.nextPage());

        // Playback controls
        document.getElementById('start-playback').addEventListener('click', () => this.startPlayback());
        document.getElementById('stop-playback').addEventListener('click', () => this.stopPlayback());

        // Settings
        document.getElementById('night-vision').addEventListener('change', (e) => this.setNightVision(e.target.value));
        document.getElementById('motion-detection').addEventListener('change', (e) => this.setMotionDetection(e.target.checked));
        document.getElementById('camera-enabled').addEventListener('change', (e) => this.setCameraStatus(e.target.checked));

        // Advanced configuration
        document.getElementById('zoom-focus').addEventListener('input', (e) => this.updateZoomValue(e.target.value));
        document.getElementById('zoom-focus').addEventListener('change', (e) => this.setZoomFocus(e.target.value));
        document.getElementById('alarm-sensitivity').addEventListener('input', (e) => this.updateSensitivityValue(e.target.value));
        document.getElementById('alarm-sensitivity').addEventListener('change', (e) => this.setAlarmSensitivity(e.target.value));
        document.getElementById('add-collection').addEventListener('click', () => this.addCollectionPoint());
        document.getElementById('scan-wifi').addEventListener('click', () => this.scanWiFiNetworks());

        // Add device modal events
        document.getElementById('close-modal').addEventListener('click', () => this.hideAddDeviceModal());
        document.getElementById('cancel-add').addEventListener('click', () => this.hideAddDeviceModal());
        document.getElementById('add-device-form').addEventListener('submit', (e) => this.handleAddDevice(e));

        // Auth method tabs
        document.getElementById('auth-password-tab').addEventListener('click', () => this.switchAuthMethod('password'));
        document.getElementById('auth-security-tab').addEventListener('click', () => this.switchAuthMethod('security'));
        document.getElementById('auth-none-tab').addEventListener('click', () => this.switchAuthMethod('none'));

        // Close modal when clicking outside
        document.getElementById('add-device-modal').addEventListener('click', (e) => {
            if (e.target.id === 'add-device-modal') {
                this.hideAddDeviceModal();
            }
        });
    }

    async checkConnection() {
        try {
            const response = await fetch(`${this.apiBase}/health`);
            const data = await response.json();

            if (data.success) {
                this.updateConnectionStatus(true);
            } else {
                this.updateConnectionStatus(false);
            }
        } catch (error) {
            console.error('Connection check failed:', error);
            this.updateConnectionStatus(false);
        }
    }

    updateConnectionStatus(connected) {
        const statusElement = document.getElementById('connection-status');
        if (connected) {
            statusElement.textContent = 'Connected';
            statusElement.className = 'status online';
        } else {
            statusElement.textContent = 'Disconnected';
            statusElement.className = 'status offline';
        }
    }
    async loadDevices() {
        try {
            const response = await fetch(`${this.apiBase}/devices`);
            const data = await response.json();

            if (data.success) {
                this.populateDeviceSelect(data.devices);
                document.getElementById('device-count').textContent = `${data.count} devices`;
            } else {
                console.error('Failed to load devices:', data.error);
                this.showError('Failed to load devices');
            }
        } catch (error) {
            console.error('Error loading devices:', error);
            this.showError('Error loading devices');
        }
    }

    populateDeviceSelect(devices) {
        const select = document.getElementById('device-select');
        select.innerHTML = '<option value="">Select a device...</option>';

        devices.forEach(device => {
            const option = document.createElement('option');
            option.value = device.deviceId;
            option.textContent = `${device.deviceName} (${device.deviceId})`;
            option.dataset.device = JSON.stringify(device);
            select.appendChild(option);
        });

        select.disabled = devices.length === 0;
    }

    async selectDevice(deviceId) {
        if (!deviceId) {
            this.selectedDevice = null;
            this.selectedChannel = null;
            this.updateDeviceInfo(null);
            this.disableControls();
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/devices/${deviceId}`);
            const data = await response.json();

            if (data.success) {
                this.selectedDevice = data.device;
                this.selectedChannel = data.device.channelList[0]; // Use first channel
                this.updateDeviceInfo(data.device);
                this.enableControls();
                await this.loadDeviceSettings();
            } else {
                console.error('Failed to get device details:', data.error);
                this.showError('Failed to get device details');
            }
        } catch (error) {
            console.error('Error selecting device:', error);
            this.showError('Error selecting device');
        }
    }

    updateDeviceInfo(device) {
        const infoElement = document.getElementById('device-info');

        if (!device) {
            infoElement.classList.add('hidden');
            return;
        }

        infoElement.innerHTML = `
            <h3>Device Information</h3>
            <p><strong>Name:</strong> ${device.deviceName}</p>
            <p><strong>Status:</strong> ${device.deviceStatus}</p>
            <p><strong>Brand:</strong> ${device.brand}</p>
            <p><strong>Model:</strong> ${device.deviceModel}</p>
            <p><strong>Online:</strong> ${device.onlineStatus ? 'Yes' : 'No'}</p>
            <p><strong>Capabilities:</strong> ${device.capabilities.join(', ')}</p>
            <div class="device-actions">
                <button class="btn btn-danger btn-sm" onclick="controlPanel.removeDevice('${device.deviceId}')">
                    🗑️ Remove Device
                </button>
            </div>
        `;
        infoElement.classList.remove('hidden');
    }

    enableControls() {
        // Enable preview controls
        document.getElementById('start-preview').disabled = false;
        document.getElementById('take-snapshot').disabled = false;

        // Enable PTZ controls if device supports it
        const hasPTZ = this.selectedDevice.capabilities.includes('PTZ') ||
            this.selectedDevice.capabilities.includes('PT');

        document.querySelectorAll('.ptz-btn').forEach(btn => {
            btn.disabled = !hasPTZ;
        });

        // Enable recording controls
        document.getElementById('start-recording').disabled = false;

        // Enable playback controls
        document.getElementById('start-playback').disabled = false;

        // Set default date to today
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('playback-date').value = today;

        // Enable settings
        document.getElementById('night-vision').disabled = false;
        document.getElementById('motion-detection').disabled = false;
        document.getElementById('camera-enabled').disabled = false;

        // Enable advanced configuration
        document.getElementById('zoom-focus').disabled = false;
        document.getElementById('alarm-sensitivity').disabled = false;
        document.getElementById('new-collection-name').disabled = false;
        document.getElementById('add-collection').disabled = false;
        document.getElementById('scan-wifi').disabled = false;
        
        // Sub-account management doesn't require device selection
    }

    disableControls() {
        // Disable all controls
        document.querySelectorAll('button, select, input').forEach(element => {
            if (!element.id.includes('refresh') && !element.id.includes('device-select')) {
                element.disabled = true;
            }
        });
    }

    async startPreview() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            // Get KitToken for the player
            const tokenResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/kit-token?type=1`);
            const tokenData = await tokenResponse.json();

            if (!tokenData.success) {
                this.showError('Failed to get player token');
                return;
            }

            // Initialize imouPlayer
            const container = document.getElementById('imou-player-container');
            const placeholder = document.getElementById('video-placeholder');

            // Clear any existing player
            container.innerHTML = '';

            // Create player container div
            const playerDiv = document.createElement('div');
            playerDiv.id = 'imou-player';
            playerDiv.style.width = '100%';
            playerDiv.style.height = '400px';
            container.appendChild(playerDiv);

            // Determine domain based on environment or use default
            const domain = window.location.hostname === 'localhost'
                ? 'https://openapi-sg.easy4ip.com'  // Default for development
                : `${window.location.protocol}//${window.location.hostname}`;

            this.currentPlayer = new imouPlayer({
                id: 'imou-player',
                domain: domain,
                width: 800,
                height: 400,
                deviceId: this.selectedDevice.deviceId,
                channelId: this.selectedChannel.channelId,
                token: tokenData.kitToken,
                type: 1, // Live view
                streamId: 0, // HD
                controls: true,
                muted: false,
                handleError: (errCode, errMsg) => {
                    console.error('Player error:', errCode, errMsg);
                    this.showError(`Player error: ${errMsg}`);
                }
            });

            container.classList.remove('hidden');
            placeholder.classList.add('hidden');

            document.getElementById('start-preview').classList.add('hidden');
            document.getElementById('stop-preview').classList.remove('hidden');

            this.showSuccess('Live preview started');

        } catch (error) {
            console.error('Error starting preview:', error);
            this.showError('Error starting preview');
        }
    }

    async stopPreview() {
        const container = document.getElementById('imou-player-container');
        const placeholder = document.getElementById('video-placeholder');

        // Destroy the player if it exists
        if (this.currentPlayer) {
            try {
                this.currentPlayer.destroy();
            } catch (error) {
                console.error('Error destroying player:', error);
            }
            this.currentPlayer = null;
        }

        // Clear container and show placeholder
        container.innerHTML = '';
        container.classList.add('hidden');
        placeholder.classList.remove('hidden');

        document.getElementById('start-preview').classList.remove('hidden');
        document.getElementById('stop-preview').classList.add('hidden');
    }

    async takeSnapshot() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/snapshot`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess(`Snapshot saved: ${data.filename}`);

                // Optionally show the snapshot
                const img = new Image();
                img.src = `/snapshots/${data.filename}`;
                img.style.maxWidth = '200px';
                img.style.maxHeight = '150px';
                img.style.border = '2px solid #3498db';
                img.style.borderRadius = '5px';
                img.style.margin = '10px';

                // You could add this to a snapshots section if desired
            } else {
                console.error('Failed to take snapshot:', data.error);
                this.showError('Failed to take snapshot');
            }
        } catch (error) {
            console.error('Error taking snapshot:', error);
            this.showError('Error taking snapshot');
        }
    }

    async movePTZ(direction) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        const duration = parseInt(document.getElementById('ptz-duration').value);

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/ptz`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ direction, duration })
            });

            const data = await response.json();

            if (!data.success) {
                console.error('PTZ movement failed:', data.error);
                this.showError('PTZ movement failed');
            }
        } catch (error) {
            console.error('Error moving PTZ:', error);
            this.showError('Error moving PTZ');
        }
    }

    async movePTZHome() {
        // This would need to be implemented based on your PTZ home position logic
        this.showInfo('PTZ Home position not implemented yet');
    }
    async startRecording() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        // Check if player is available
        if (!this.currentPlayer) {
            this.showError('Please start live preview first to enable recording');
            return;
        }

        try {
            // Start browser-based recording using imouPlayer
            this.currentPlayer.startRecord();

            // Update server state
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/recording/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();

            if (data.success) {
                this.isRecording = true;
                this.recordingStartTime = Date.now();
                this.startRecordingTimer();

                document.getElementById('start-recording').classList.add('hidden');
                document.getElementById('stop-recording').classList.remove('hidden');
                document.getElementById('recording-time').classList.remove('hidden');

                this.showSuccess('Screen recording started');
            } else {
                console.error('Failed to start recording:', data.error);
                this.showError('Failed to start recording');
                // Stop player recording if server failed
                this.currentPlayer.stopRecord();
            }
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showError('Error starting recording');
        }
    }

    async stopRecording() {
        if (!this.isRecording) return;

        try {
            // Stop browser-based recording
            if (this.currentPlayer) {
                this.currentPlayer.stopRecord();
            }

            // Update server state
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/recording/stop`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();

            if (data.success) {
                this.isRecording = false;
                this.stopRecordingTimer();

                document.getElementById('start-recording').classList.remove('hidden');
                document.getElementById('stop-recording').classList.add('hidden');
                document.getElementById('recording-time').classList.add('hidden');

                this.showSuccess(`Screen recording stopped (${data.duration})`);
                await this.loadRecordings();
            } else {
                console.error('Failed to stop recording:', data.error);
                this.showError('Failed to stop recording');
            }
        } catch (error) {
            console.error('Error stopping recording:', error);
            this.showError('Error stopping recording');
        }
    }

    startRecordingTimer() {
        this.recordingTimer = setInterval(() => {
            if (this.recordingStartTime) {
                const elapsed = Date.now() - this.recordingStartTime;
                const minutes = Math.floor(elapsed / 60000);
                const seconds = Math.floor((elapsed % 60000) / 1000);

                document.getElementById('recording-time').textContent =
                    `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
            }
        }, 1000);
    }

    stopRecordingTimer() {
        if (this.recordingTimer) {
            clearInterval(this.recordingTimer);
            this.recordingTimer = null;
        }
        this.recordingStartTime = null;
    }

    async loadRecordings() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        
        if (!startDate || !endDate) {
            this.showError('Please select both start and end dates');
            return;
        }

        try {
            // Convert dates to the required format (YYYY-MM-DD HH:mm:ss)
            const beginTime = `${startDate} 00:00:00`;
            const endTime = `${endDate} 23:59:59`;
            
            // First get the count
            const countResponse = await fetch(
                `${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/recordings/count?` +
                `beginTime=${encodeURIComponent(beginTime)}&endTime=${encodeURIComponent(endTime)}`
            );
            const countData = await countResponse.json();
            
            if (countData.success) {
                document.getElementById('recording-count').textContent = countData.count.recordNum || 0;
            }
            
            // Then get the recordings list
            const listResponse = await fetch(
                `${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/recordings/list?` +
                `beginTime=${encodeURIComponent(beginTime)}&endTime=${encodeURIComponent(endTime)}&queryRange=1-50`
            );
            const listData = await listResponse.json();
            
            if (listData.success) {
                this.displayRecordings(listData.recordings.records || []);
            } else {
                this.showError(`Failed to load recordings: ${listData.error}`);
            }
        } catch (error) {
            console.error('Error loading recordings:', error);
            this.showError('Error loading recordings');
        }
    }

    displayRecordings(recordings) {
        const container = document.getElementById('recordings-list');
        container.innerHTML = '';

        if (!recordings || recordings.length === 0) {
            container.innerHTML = '<p class="no-recordings">No recordings found for the selected date range</p>';
            return;
        }

        recordings.forEach(recording => {
            const item = document.createElement('div');
            item.className = 'recording-item';
            
            const startTime = new Date(recording.beginTime).toLocaleString();
            const endTime = new Date(recording.endTime).toLocaleString();
            const duration = this.formatDuration(recording.fileLength);
            const size = this.formatFileSize(recording.fileLength);
            
            item.innerHTML = `
                <div class="recording-info">
                    <div class="recording-time">
                        <strong>${startTime}</strong> - ${endTime}
                    </div>
                    <div class="recording-details">
                        <span class="duration">Duration: ${duration}</span>
                        <span class="size">Size: ${size}</span>
                        <span class="type">Type: ${recording.type || 'Unknown'}</span>
                    </div>
                </div>
                <div class="recording-actions">
                    <button onclick="app.downloadRecording('${recording.recordId}')" class="btn-download">Download</button>
                </div>
            `;
            container.appendChild(item);
        });
    }

    async downloadRecording(recordId) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(
                `${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/recordings/${recordId}/download`,
                { method: 'POST' }
            );

            const data = await response.json();
            
            if (data.success && data.downloadUrl) {
                // Open download URL in new tab
                window.open(data.downloadUrl, '_blank');
                this.showSuccess('Download started');
            } else {
                this.showError(`Failed to start download: ${data.error}`);
            }
        } catch (error) {
            console.error('Error downloading recording:', error);
            this.showError('Error downloading recording');
        }
    }

    async loadDeviceSettings() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        // Load night vision mode
        try {
            const nvResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/night-vision`);
            const nvData = await nvResponse.json();

            if (nvData.success) {
                document.getElementById('night-vision').value = nvData.mode;
            }
        } catch (error) {
            console.error('Error loading night vision setting:', error);
        }

        // Load motion detection status
        try {
            const mdResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/motion-detection`);
            const mdData = await mdResponse.json();

            if (mdData.success) {
                document.getElementById('motion-detection').checked = mdData.enabled;
            }
        } catch (error) {
            console.error('Error loading motion detection setting:', error);
        }
    }

    async setNightVision(mode) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/night-vision`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mode })
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess('Night vision mode updated');
            } else {
                console.error('Failed to set night vision:', data.error);
                this.showError('Failed to set night vision');
            }
        } catch (error) {
            console.error('Error setting night vision:', error);
            this.showError('Error setting night vision');
        }
    }

    async setMotionDetection(enabled) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/motion-detection`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enable: enabled })
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess('Motion detection updated');
            } else {
                console.error('Failed to set motion detection:', data.error);
                this.showError('Failed to set motion detection');
            }
        } catch (error) {
            console.error('Error setting motion detection:', error);
            this.showError('Error setting motion detection');
        }
    }

    async setCameraStatus(enabled) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/camera-status`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ enable: enabled })
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess(`Camera ${enabled ? 'enabled' : 'disabled'}`);
            } else {
                console.error('Failed to set camera status:', data.error);
                this.showError('Failed to set camera status');
            }
        } catch (error) {
            console.error('Error setting camera status:', error);
            this.showError('Error setting camera status');
        }
    }

    async loadDeviceSettings() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            // Load night vision mode
            const nightVisionResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/night-vision`);
            const nightVisionData = await nightVisionResponse.json();
            
            if (nightVisionData.success) {
                document.getElementById('night-vision').value = nightVisionData.mode || 'Auto';
            }

            // Load camera status
            const cameraResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/camera-status`);
            const cameraData = await cameraResponse.json();
            
            if (cameraData.success) {
                document.getElementById('camera-enabled').checked = cameraData.status.enable || false;
            }

            // Load zoom focus
            this.loadZoomFocus();

            // Load alarm parameters
            this.loadAlarmParameters();

            // Load collection points
            this.loadCollectionPoints();

        } catch (error) {
            console.error('Error loading device settings:', error);
        }
    }

    // === ZOOM FOCUS METHODS ===

    async loadZoomFocus() {
        if (!this.selectedDevice) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/zoom-focus`);
            const data = await response.json();
            
            if (data.success && data.zoomFocus.channels.length > 0) {
                const zoomValue = parseFloat(data.zoomFocus.channels[0].zoomFocus);
                document.getElementById('zoom-focus').value = zoomValue;
                document.getElementById('zoom-value').textContent = zoomValue.toFixed(1);
            }
        } catch (error) {
            console.error('Error loading zoom focus:', error);
        }
    }

    updateZoomValue(value) {
        document.getElementById('zoom-value').textContent = parseFloat(value).toFixed(1);
    }

    async setZoomFocus(value) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/zoom-focus`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ zoomFocus: value })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Zoom focus updated');
            } else {
                this.showError(`Failed to update zoom focus: ${data.error}`);
            }
        } catch (error) {
            console.error('Error setting zoom focus:', error);
            this.showError('Error setting zoom focus');
        }
    }

    // === ALARM CONFIGURATION METHODS ===

    async loadAlarmParameters() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/alarm-param`);
            const data = await response.json();
            
            if (data.success) {
                document.getElementById('alarm-sensitivity').value = data.alarmParam.sensitive;
                document.getElementById('sensitivity-value').textContent = data.alarmParam.sensitive;
            }
        } catch (error) {
            console.error('Error loading alarm parameters:', error);
        }
    }

    updateSensitivityValue(value) {
        document.getElementById('sensitivity-value').textContent = value;
    }

    async setAlarmSensitivity(value) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/alarm-sensitivity`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sensitive: parseInt(value) })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Alarm sensitivity updated');
            } else {
                this.showError(`Failed to update alarm sensitivity: ${data.error}`);
            }
        } catch (error) {
            console.error('Error setting alarm sensitivity:', error);
            this.showError('Error setting alarm sensitivity');
        }
    }

    // === COLLECTION POINT METHODS ===

    async loadCollectionPoints() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/collections`);
            const data = await response.json();
            
            if (data.success) {
                this.displayCollectionPoints(data.collections.collections || []);
            }
        } catch (error) {
            console.error('Error loading collection points:', error);
        }
    }

    displayCollectionPoints(collections) {
        const container = document.getElementById('collection-list');
        container.innerHTML = '';

        if (collections.length === 0) {
            container.innerHTML = '<p class="no-collections">No collection points configured</p>';
            return;
        }

        collections.forEach(collection => {
            const item = document.createElement('div');
            item.className = 'collection-item';
            item.innerHTML = `
                <span class="collection-name">${collection.name}</span>
                <div class="collection-actions">
                    <button onclick="app.turnToCollection('${collection.name}')" class="btn-turn">Turn To</button>
                    <button onclick="app.deleteCollectionPoint('${collection.name}')" class="btn-delete">Delete</button>
                </div>
            `;
            container.appendChild(item);
        });
    }

    async addCollectionPoint() {
        const nameInput = document.getElementById('new-collection-name');
        const name = nameInput.value.trim();
        
        if (!name) {
            this.showError('Please enter a collection point name');
            return;
        }

        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/collections`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Collection point created');
                nameInput.value = '';
                this.loadCollectionPoints();
            } else {
                this.showError(`Failed to create collection point: ${data.error}`);
            }
        } catch (error) {
            console.error('Error creating collection point:', error);
            this.showError('Error creating collection point');
        }
    }

    async turnToCollection(name) {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/collections/${encodeURIComponent(name)}/turn`, {
                method: 'POST'
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess(`Turned to collection point: ${name}`);
            } else {
                this.showError(`Failed to turn to collection point: ${data.error}`);
            }
        } catch (error) {
            console.error('Error turning to collection point:', error);
            this.showError('Error turning to collection point');
        }
    }

    async deleteCollectionPoint(name) {
        if (!confirm(`Are you sure you want to delete collection point "${name}"?`)) {
            return;
        }

        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/collections/${encodeURIComponent(name)}`, {
                method: 'DELETE'
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Collection point deleted');
                this.loadCollectionPoints();
            } else {
                this.showError(`Failed to delete collection point: ${data.error}`);
            }
        } catch (error) {
            console.error('Error deleting collection point:', error);
            this.showError('Error deleting collection point');
        }
    }

    // === WIFI CONFIGURATION METHODS ===

    async scanWiFiNetworks() {
        if (!this.selectedDevice) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/wifi-around`);
            const data = await response.json();
            
            if (data.success) {
                this.displayWiFiNetworks(data.wifiNetworks.wLan || []);
            } else {
                this.showError(`Failed to scan WiFi networks: ${data.error}`);
            }
        } catch (error) {
            console.error('Error scanning WiFi networks:', error);
            this.showError('Error scanning WiFi networks');
        }
    }

    displayWiFiNetworks(networks) {
        const container = document.getElementById('wifi-list');
        container.innerHTML = '';

        if (networks.length === 0) {
            container.innerHTML = '<p class="no-wifi">No WiFi networks found</p>';
            return;
        }

        networks.forEach(network => {
            const item = document.createElement('div');
            item.className = `wifi-item ${network.linkStatus === 2 ? 'connected' : ''}`;
            
            const strengthBars = '●'.repeat(network.intensity) + '○'.repeat(5 - network.intensity);
            const statusText = network.linkStatus === 2 ? 'Connected' : 
                              network.linkStatus === 1 ? 'Connecting' : 'Available';
            
            item.innerHTML = `
                <div class="wifi-info">
                    <div class="wifi-ssid">${network.ssid}</div>
                    <div class="wifi-details">
                        <span class="wifi-auth">${network.auth}</span>
                        <span class="wifi-strength">${strengthBars}</span>
                        <span class="wifi-status">${statusText}</span>
                    </div>
                </div>
                ${network.linkStatus !== 2 ? `<button onclick="app.connectToWiFi('${network.ssid}')" class="btn-connect">Connect</button>` : ''}
            `;
            container.appendChild(item);
        });
    }

    async connectToWiFi(ssid) {
        const password = prompt(`Enter password for "${ssid}":`);
        if (password === null) return;

        if (!this.selectedDevice) return;

        try {
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/wifi-control`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ssid, password })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess(`Connecting to ${ssid}...`);
                // Refresh the list after a delay
                setTimeout(() => this.scanWiFiNetworks(), 3000);
            } else {
                this.showError(`Failed to connect to WiFi: ${data.error}`);
            }
        } catch (error) {
            console.error('Error connecting to WiFi:', error);
            this.showError('Error connecting to WiFi');
        }
    }

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    formatDuration(seconds) {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;
        
        if (hours > 0) {
            return `${hours}h ${minutes}m ${secs}s`;
        } else if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        } else {
            return `${secs}s`;
        }
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    showSuccess(message) {
        this.showNotification(message, 'success');
    }

    showError(message) {
        this.showNotification(message, 'error');
    }

    showInfo(message) {
        this.showNotification(message, 'info');
    }

    showNotification(message, type) {
        // Simple notification system
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 5px;
            color: white;
            font-weight: bold;
            z-index: 1000;
            max-width: 300px;
            word-wrap: break-word;
        `;

        switch (type) {
            case 'success':
                notification.style.backgroundColor = '#2ecc71';
                break;
            case 'error':
                notification.style.backgroundColor = '#e74c3c';
                break;
            case 'info':
                notification.style.backgroundColor = '#3498db';
                break;
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.remove();
        }, 5000);
    }

    // === DEVICE ADDITION METHODS ===

    showAddDeviceModal() {
        const modal = document.getElementById('add-device-modal');
        modal.classList.remove('hidden');

        // Reset form
        document.getElementById('add-device-form').reset();
        this.switchAuthMethod('password');
        this.clearFormErrors();

        // Focus on device ID input
        setTimeout(() => {
            document.getElementById('device-id-input').focus();
        }, 100);
    }

    hideAddDeviceModal() {
        const modal = document.getElementById('add-device-modal');
        modal.classList.add('hidden');
        this.clearFormErrors();
    }

    switchAuthMethod(method) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`auth-${method}-tab`).classList.add('active');

        // Show/hide auth sections
        document.querySelectorAll('.auth-section').forEach(section => section.classList.add('hidden'));
        document.getElementById(`${method === 'none' ? 'no' : method}-auth`).classList.remove('hidden');

        this.currentAuthMethod = method;
    }

    async handleAddDevice(e) {
        e.preventDefault();

        const deviceId = document.getElementById('device-id-input').value.trim();
        const password = document.getElementById('device-password').value.trim();
        const securityCode = document.getElementById('security-code').value.trim();

        // Validation
        if (!deviceId) {
            this.showFormError('device-id-input', 'Device ID is required');
            return;
        }

        if (this.currentAuthMethod === 'password' && !password) {
            this.showFormError('device-password', 'Password is required for this authentication method');
            return;
        }

        if (this.currentAuthMethod === 'security' && !securityCode) {
            this.showFormError('security-code', 'Security code is required for this authentication method');
            return;
        }

        // Show loading state
        const submitBtn = document.getElementById('submit-add');
        const originalText = submitBtn.textContent;
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;

        try {
            // Prepare request body
            const requestBody = { deviceId };

            if (this.currentAuthMethod === 'password' && password) {
                requestBody.password = password;
            } else if (this.currentAuthMethod === 'security' && securityCode) {
                requestBody.securityCode = securityCode;
            }

            const response = await fetch(`${this.apiBase}/devices/add`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess(`Device added successfully: ${data.device ? data.device.deviceName : deviceId}`);
                this.hideAddDeviceModal();

                // Refresh device list
                await this.loadDevices();

                // Auto-select the new device if available
                if (data.device) {
                    document.getElementById('device-select').value = data.device.deviceId;
                    await this.selectDevice(data.device.deviceId);
                }
            } else {
                this.showError(`Failed to add device: ${data.error}`);

                // Show specific field errors if available
                if (data.error.includes('password') || data.error.includes('authentication')) {
                    if (this.currentAuthMethod === 'password') {
                        this.showFormError('device-password', 'Invalid password');
                    } else if (this.currentAuthMethod === 'security') {
                        this.showFormError('security-code', 'Invalid security code');
                    }
                } else if (data.error.includes('device') || data.error.includes('ID')) {
                    this.showFormError('device-id-input', 'Invalid device ID or device not found');
                }
            }
        } catch (error) {
            console.error('Error adding device:', error);
            this.showError('Network error occurred while adding device');
        } finally {
            // Reset loading state
            submitBtn.classList.remove('loading');
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
    }

    showFormError(inputId, message) {
        const input = document.getElementById(inputId);
        const formGroup = input.closest('.form-group');

        // Remove existing error states
        formGroup.classList.remove('success', 'error');
        const existingError = formGroup.querySelector('.error-message');
        if (existingError) {
            existingError.remove();
        }

        // Add error state
        formGroup.classList.add('error');
        const errorElement = document.createElement('div');
        errorElement.className = 'error-message';
        errorElement.textContent = message;
        input.parentNode.appendChild(errorElement);

        // Focus the input
        input.focus();
    }

    showFormSuccess(inputId, message) {
        const input = document.getElementById(inputId);
        const formGroup = input.closest('.form-group');

        // Remove existing states
        formGroup.classList.remove('error', 'success');
        const existingMessages = formGroup.querySelectorAll('.error-message, .success-message');
        existingMessages.forEach(msg => msg.remove());

        // Add success state
        formGroup.classList.add('success');
        const successElement = document.createElement('div');
        successElement.className = 'success-message';
        successElement.textContent = message;
        input.parentNode.appendChild(successElement);
    }

    clearFormErrors() {
        document.querySelectorAll('.form-group').forEach(group => {
            group.classList.remove('error', 'success');
        });
        document.querySelectorAll('.error-message, .success-message').forEach(msg => {
            msg.remove();
        });
    }

    // === PLAYBACK METHODS ===

    async startPlayback() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            const playbackType = document.getElementById('playback-type').value;
            const playbackDate = document.getElementById('playback-date').value;
            const startTime = document.getElementById('playback-start-time').value;
            const endTime = document.getElementById('playback-end-time').value;

            if (!playbackDate) {
                this.showError('Please select a date for playback');
                return;
            }

            // Format times for API
            const beginTime = `${playbackDate} ${startTime}:00`;
            const endTimeFormatted = `${playbackDate} ${endTime}:59`;

            // Get KitToken for playback
            const tokenResponse = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/kit-token?type=2`);
            const tokenData = await tokenResponse.json();

            if (!tokenData.success) {
                this.showError('Failed to get playback token');
                return;
            }

            // Initialize playback player
            const container = document.getElementById('playback-player-container');
            const placeholder = document.getElementById('playback-placeholder');

            // Clear any existing player
            container.innerHTML = '';

            // Create player container div
            const playerDiv = document.createElement('div');
            playerDiv.id = 'playback-player';
            playerDiv.style.width = '100%';
            playerDiv.style.height = '400px';
            container.appendChild(playerDiv);

            // Determine domain
            const domain = window.location.hostname === 'localhost'
                ? 'https://openapi-sg.easy4ip.com'
                : `${window.location.protocol}//${window.location.hostname}`;

            this.playbackPlayer = new imouPlayer({
                id: 'playback-player',
                domain: domain,
                width: 800,
                height: 400,
                deviceId: this.selectedDevice.deviceId,
                channelId: this.selectedChannel.channelId,
                token: tokenData.kitToken,
                type: 2, // Playback
                recordType: playbackType,
                beginTime: beginTime,
                endTime: endTimeFormatted,
                controls: true,
                muted: false,
                handleError: (errCode, errMsg) => {
                    console.error('Playback error:', errCode, errMsg);
                    this.showError(`Playback error: ${errMsg}`);
                }
            });

            container.classList.remove('hidden');
            placeholder.classList.add('hidden');

            document.getElementById('start-playback').classList.add('hidden');
            document.getElementById('stop-playback').classList.remove('hidden');

            this.showSuccess('Playback started');

        } catch (error) {
            console.error('Error starting playback:', error);
            this.showError('Error starting playback');
        }
    }

    async stopPlayback() {
        const container = document.getElementById('playback-player-container');
        const placeholder = document.getElementById('playback-placeholder');

        // Destroy the playback player if it exists
        if (this.playbackPlayer) {
            try {
                this.playbackPlayer.destroy();
            } catch (error) {
                console.error('Error destroying playback player:', error);
            }
            this.playbackPlayer = null;
        }

        // Clear container and show placeholder
        container.innerHTML = '';
        container.classList.add('hidden');
        placeholder.classList.remove('hidden');

        document.getElementById('start-playback').classList.remove('hidden');
        document.getElementById('stop-playback').classList.add('hidden');
    }

    // Method to remove a device (can be called from device info section)
    async removeDevice(deviceId) {
        if (!confirm(`Are you sure you want to remove device ${deviceId}? This will unbind it from your account.`)) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/devices/${deviceId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess('Device removed successfully');

                // Clear selection if this was the selected device
                if (this.selectedDevice && this.selectedDevice.deviceId === deviceId) {
                    this.selectedDevice = null;
                    this.selectedChannel = null;
                    this.updateDeviceInfo(null);
                    this.disableControls();
                    document.getElementById('device-select').value = '';
                }

                // Refresh device list
                await this.loadDevices();
            } else {
                this.showError(`Failed to remove device: ${data.error}`);
            }
        } catch (error) {
            console.error('Error removing device:', error);
            this.showError('Error removing device');
        }
    }

    // === SUB-ACCOUNT MANAGEMENT METHODS ===

    async testSubAccountConnection() {
        console.log('Testing sub-account connection...');
        this.showInfo('Testing connection to sub-account API...');
        
        try {
            const response = await fetch(`${this.apiBase}/sub-accounts?pageNo=1&pageSize=1`);
            console.log('Test response status:', response.status);
            
            if (response.ok) {
                const data = await response.json();
                console.log('Test response data:', data);
                this.showSuccess('Connection to sub-account API successful!');
            } else {
                this.showError(`Connection failed with status: ${response.status}`);
            }
        } catch (error) {
            console.error('Connection test failed:', error);
            this.showError('Connection test failed: ' + error.message);
        }
    }

    async createSubAccount() {
        const account = document.getElementById('subaccount-email').value.trim();
        
        if (!account) {
            this.showError('Please enter an email or mobile number');
            return;
        }

        console.log('Creating sub-account for:', account);

        try {
            const response = await fetch(`${this.apiBase}/sub-accounts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ account })
            });

            console.log('Response status:', response.status);
            const data = await response.json();
            console.log('Response data:', data);
            
            if (data.success) {
                this.showSuccess(`Sub-account created successfully. OpenID: ${data.openid}`);
                document.getElementById('subaccount-email').value = '';
                this.loadSubAccounts();
            } else {
                this.showError(`Failed to create sub-account: ${data.error}`);
            }
        } catch (error) {
            console.error('Error creating sub-account:', error);
            this.showError('Error creating sub-account: ' + error.message);
        }
    }

    async createSubAccountWithDeviceAccess() {
        const account = document.getElementById('subaccount-email').value.trim();
        const permissionType = document.getElementById('permission-type').value;
        
        if (!account) {
            this.showError('Please enter an email or mobile number');
            return;
        }

        if (!this.selectedDevice) {
            this.showError('Please select a device first');
            return;
        }

        const permissionMap = {
            'live-only': ['Real'],
            'ptz-control': ['Real', 'Ptz'],
            'playback-only': ['RecordReplay'],
            'full-control': ['Real', 'Ptz', 'Talk', 'Config', 'RecordReplay']
        };

        try {
            const response = await fetch(`${this.apiBase}/sub-accounts/with-device-access`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    account,
                    deviceId: this.selectedDevice.deviceId,
                    permissions: permissionMap[permissionType],
                    channelId: this.selectedChannel?.channelId
                })
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess(`Sub-account created with device access! OpenID: ${data.openid}`);
                document.getElementById('subaccount-email').value = '';
                this.loadSubAccounts();
            } else {
                this.showError(`Failed to create sub-account: ${data.error}`);
            }
        } catch (error) {
            console.error('Error creating sub-account with device access:', error);
            this.showError('Error creating sub-account with device access');
        }
    }

    async loadSubAccounts(page = 1) {
        this.currentPage = page;
        
        console.log('Loading sub-accounts, page:', page);
        
        try {
            const url = `${this.apiBase}/sub-accounts?pageNo=${page}&pageSize=10`;
            console.log('Fetching:', url);
            
            const response = await fetch(url);
            console.log('Response status:', response.status);
            
            const data = await response.json();
            console.log('Response data:', data);
            
            if (data.success) {
                this.displaySubAccounts(data.accounts);
                this.updatePagination(data.pageNo, data.pageSize, data.total);
            } else {
                console.error('API error:', data.error);
                this.showError(`Failed to load sub-accounts: ${data.error}`);
            }
        } catch (error) {
            console.error('Error loading sub-accounts:', error);
            this.showError('Error loading sub-accounts: ' + error.message);
        }
    }

    displaySubAccounts(accounts) {
        console.log('Displaying sub-accounts:', accounts);
        const tbody = document.getElementById('subaccount-table-body');
        
        if (!tbody) {
            console.error('Sub-account table body not found');
            return;
        }
        
        tbody.innerHTML = '';

        if (!accounts || accounts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="no-data">No sub-accounts found</td></tr>';
            return;
        }

        accounts.forEach(account => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${account.account || 'N/A'}</td>
                <td><code>${account.openId || account.openid || 'N/A'}</code></td>
                <td>${account.createTime || account.create_time || 'N/A'}</td>
                <td class="actions">
                    <button onclick="controlPanel.getSubAccountToken('${account.openId || account.openid}')" class="btn-token">Get Token</button>
                    <button onclick="controlPanel.managePermissions('${account.openId || account.openid}')" class="btn-permissions">Permissions</button>
                    <button onclick="controlPanel.deleteSubAccount('${account.openId || account.openid}')" class="btn-delete">Delete</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }

    updatePagination(pageNo, pageSize, total) {
        const totalPages = Math.ceil(total / pageSize);
        
        document.getElementById('page-info').textContent = `Page ${pageNo} of ${totalPages}`;
        document.getElementById('prev-page').disabled = pageNo <= 1;
        document.getElementById('next-page').disabled = pageNo >= totalPages;
        
        this.totalPages = totalPages;
    }

    async previousPage() {
        if (this.currentPage > 1) {
            await this.loadSubAccounts(this.currentPage - 1);
        }
    }

    async nextPage() {
        if (this.currentPage < this.totalPages) {
            await this.loadSubAccounts(this.currentPage + 1);
        }
    }

    async getSubAccountToken(openid) {
        try {
            const response = await fetch(`${this.apiBase}/sub-accounts/${openid}/token`, {
                method: 'POST'
            });

            const data = await response.json();
            
            if (data.success) {
                const expiryHours = Math.floor(data.expireTime / 3600);
                this.showSuccess(`Token: ${data.accessToken} (Expires in ${expiryHours} hours)`);
                
                // Copy to clipboard
                navigator.clipboard.writeText(data.accessToken).then(() => {
                    this.showInfo('Token copied to clipboard');
                });
            } else {
                this.showError(`Failed to get token: ${data.error}`);
            }
        } catch (error) {
            console.error('Error getting sub-account token:', error);
            this.showError('Error getting sub-account token');
        }
    }

    async deleteSubAccount(openid) {
        if (!confirm('Are you sure you want to delete this sub-account? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`${this.apiBase}/sub-accounts/${openid}`, {
                method: 'DELETE'
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('Sub-account deleted successfully');
                this.loadSubAccounts(this.currentPage);
            } else {
                this.showError(`Failed to delete sub-account: ${data.error}`);
            }
        } catch (error) {
            console.error('Error deleting sub-account:', error);
            this.showError('Error deleting sub-account');
        }
    }

    async managePermissions(openid) {
        if (!this.selectedDevice) {
            this.showError('Please select a device first to manage permissions');
            return;
        }

        try {
            // Query current permissions
            const response = await fetch(`${this.apiBase}/sub-accounts/${openid}/devices/${this.selectedDevice.deviceId}/permissions`);
            const data = await response.json();
            
            if (data.success) {
                const permissions = data.permissions.join(', ') || 'No permissions';
                const action = confirm(`Current permissions: ${permissions}\n\nClick OK to clear all permissions, or Cancel to keep them.`);
                
                if (action) {
                    await this.clearSubAccountPermissions(openid);
                }
            } else {
                this.showError(`Failed to query permissions: ${data.error}`);
            }
        } catch (error) {
            console.error('Error managing permissions:', error);
            this.showError('Error managing permissions');
        }
    }

    async clearSubAccountPermissions(openid) {
        try {
            const response = await fetch(`${this.apiBase}/sub-accounts/${openid}/permissions`, {
                method: 'DELETE'
            });

            const data = await response.json();
            
            if (data.success) {
                this.showSuccess('All permissions cleared successfully');
            } else {
                this.showError(`Failed to clear permissions: ${data.error}`);
            }
        } catch (error) {
            console.error('Error clearing permissions:', error);
            this.showError('Error clearing permissions');
        }
    }

    // Initialize sub-account management
    initializeSubAccountManagement() {
        console.log('Initializing sub-account management');
        this.currentPage = 1;
        this.totalPages = 1;
        
        // Load sub-accounts but don't fail if it doesn't work
        this.loadSubAccounts().catch(error => {
            console.warn('Failed to load sub-accounts on init:', error);
            // Don't show error to user on init, just log it
        });
    }
}

// Initialize the control panel when the page loads
let controlPanel;
document.addEventListener('DOMContentLoaded', () => {
    controlPanel = new ImouControlPanel();
});