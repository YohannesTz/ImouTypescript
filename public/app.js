class ImouControlPanel {
    constructor() {
        this.apiBase = '/api';
        this.selectedDevice = null;
        this.selectedChannel = null;
        this.isRecording = false;
        this.recordingStartTime = null;
        this.recordingTimer = null;
        this.currentStream = null;
        
        this.init();
    }

    async init() {
        this.bindEvents();
        await this.checkConnection();
        await this.loadDevices();
    }

    bindEvents() {
        // Device controls
        document.getElementById('refresh-devices').addEventListener('click', () => this.loadDevices());
        document.getElementById('device-select').addEventListener('change', (e) => this.selectDevice(e.target.value));
        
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
        
        // Settings
        document.getElementById('night-vision').addEventListener('change', (e) => this.setNightVision(e.target.value));
        document.getElementById('motion-detection').addEventListener('change', (e) => this.setMotionDetection(e.target.checked));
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
        
        // Enable settings
        document.getElementById('night-vision').disabled = false;
        document.getElementById('motion-detection').disabled = false;
    }

    disableControls() {
        // Disable all controls
        document.querySelectorAll('button, select, input').forEach(element => {
            if (!element.id.includes('refresh') && !element.id.includes('device-select')) {
                element.disabled = true;
            }
        });
    }    asyn
c startPreview() {
        if (!this.selectedDevice || !this.selectedChannel) return;

        try {
            // Create live stream
            const response = await fetch(`${this.apiBase}/devices/${this.selectedDevice.deviceId}/channels/${this.selectedChannel.channelId}/live-stream`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ streamId: 0 })
            });

            const data = await response.json();
            
            if (data.success) {
                this.currentStream = data.liveStream;
                
                // Set video source (this would need to be adapted based on actual stream format)
                const video = document.getElementById('live-video');
                const placeholder = document.getElementById('video-placeholder');
                
                // For HLS streams, you might need hls.js library
                if (this.currentStream.url) {
                    video.src = this.currentStream.url;
                    video.classList.remove('hidden');
                    placeholder.classList.add('hidden');
                    
                    document.getElementById('start-preview').classList.add('hidden');
                    document.getElementById('stop-preview').classList.remove('hidden');
                } else {
                    this.showError('No stream URL available');
                }
            } else {
                console.error('Failed to start preview:', data.error);
                this.showError('Failed to start preview');
            }
        } catch (error) {
            console.error('Error starting preview:', error);
            this.showError('Error starting preview');
        }
    }

    async stopPreview() {
        const video = document.getElementById('live-video');
        const placeholder = document.getElementById('video-placeholder');
        
        video.src = '';
        video.classList.add('hidden');
        placeholder.classList.remove('hidden');
        
        document.getElementById('start-preview').classList.remove('hidden');
        document.getElementById('stop-preview').classList.add('hidden');
        
        // Delete live stream if we have one
        if (this.currentStream && this.currentStream.token) {
            try {
                await fetch(`${this.apiBase}/live-streams/${this.currentStream.token}`, {
                    method: 'DELETE'
                });
            } catch (error) {
                console.error('Error deleting live stream:', error);
            }
        }
        
        this.currentStream = null;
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

        try {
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
                
                this.showSuccess('Recording started');
            } else {
                console.error('Failed to start recording:', data.error);
                this.showError('Failed to start recording');
            }
        } catch (error) {
            console.error('Error starting recording:', error);
            this.showError('Error starting recording');
        }
    }

    async stopRecording() {
        if (!this.isRecording) return;

        try {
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
                
                this.showSuccess(`Recording saved: ${data.filename}`);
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

        try {
            const response = await fetch(`${this.apiBase}/storage/local`);
            const data = await response.json();
            
            if (data.success) {
                this.displayRecordings(data.storage);
            } else {
                console.error('Failed to load recordings:', data.error);
                this.showError('Failed to load recordings');
            }
        } catch (error) {
            console.error('Error loading recordings:', error);
            this.showError('Error loading recordings');
        }
    }

    displayRecordings(storage) {
        const container = document.getElementById('recordings-list');
        container.innerHTML = '';

        if (!storage.recordings || storage.recordings.length === 0) {
            container.innerHTML = '<p class="no-recordings">No recordings available</p>';
            return;
        }

        storage.recordings.forEach(deviceRecordings => {
            if (deviceRecordings.deviceId === this.selectedDevice.deviceId) {
                // This is a simplified display - you'd need to get actual file list
                const recordingItem = document.createElement('div');
                recordingItem.className = 'recording-item';
                recordingItem.innerHTML = `
                    <h4>Device Recordings</h4>
                    <p>Files: ${deviceRecordings.fileCount}</p>
                    <p>Size: ${this.formatBytes(deviceRecordings.size)}</p>
                    <button class="btn btn-info" onclick="window.open('/recordings/${deviceRecordings.deviceId}/', '_blank')">
                        📁 Browse Files
                    </button>
                `;
                container.appendChild(recordingItem);
            }
        });
    }    async 
loadDeviceSettings() {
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
                body: JSON.stringify({ enabled })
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

    formatBytes(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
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
}

// Initialize the control panel when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ImouControlPanel();
});