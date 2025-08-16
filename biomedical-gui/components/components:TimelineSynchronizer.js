/**
 * Enhanced Timeline Synchronization System
 * Manages synchronized playback across all biomedical analysis components
 */

class TimelineSynchronizer {
    constructor() {
        // Timeline state
        this.currentTime = 0;
        this.duration = 0;
        this.isPlaying = false;
        this.playbackSpeed = 1.0;
        this.fps = 60;
        
        // Component references
        this.components = {
            skeleton: null,
            emg: null,
            gait: null,
            ceinms: null,
            mocap: null
        };
        
        // Data synchronization
        this.dataSources = new Map();
        this.syncPoints = [];
        this.keyframes = [];
        
        // Animation loop
        this.animationId = null;
        this.lastFrameTime = 0;
        
        // Event markers
        this.eventMarkers = [];
        this.gaitEvents = {
            heelStrikes: [],
            toeOffs: [],
            currentCycle: 0
        };
        
        // Recording state
        this.isRecording = false;
        this.recordedFrames = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createTimelineUI();
        console.log('✅ Timeline Synchronizer initialized');
    }
    
    createTimelineUI() {
        const container = document.getElementById('main-control-content');
        if (!container) return;
        
        container.innerHTML = `
            <div class="timeline-container">
                <!-- Main Timeline -->
                <div class="timeline-main">
                    <canvas id="timeline-canvas" class="timeline-canvas"></canvas>
                    <div class="timeline-scrubber" id="timeline-scrubber"></div>
                    
                    <!-- Multi-track display -->
                    <div class="timeline-tracks">
                        <div class="track" data-track="skeleton">
                            <span class="track-label">Skeleton</span>
                            <div class="track-content" id="track-skeleton"></div>
                        </div>
                        <div class="track" data-track="emg">
                            <span class="track-label">EMG</span>
                            <div class="track-content" id="track-emg"></div>
                        </div>
                        <div class="track" data-track="gait">
                            <span class="track-label">Gait</span>
                            <div class="track-content" id="track-gait"></div>
                        </div>
                    </div>
                </div>
                
                <!-- Playback Controls -->
                <div class="timeline-controls">
                    <button id="play-btn" class="control-btn">▶️</button>
                    <button id="pause-btn" class="control-btn">⏸️</button>
                    <button id="stop-btn" class="control-btn">⏹️</button>
                    <button id="step-back-btn" class="control-btn">⏮️</button>
                    <button id="step-forward-btn" class="control-btn">⏭️</button>
                    
                    <div class="time-display">
                        <span id="current-time">0.000</span> / 
                        <span id="total-time">0.000</span> s
                    </div>
                    
                    <label class="speed-control">
                        Speed: 
                        <select id="speed-select">
                            <option value="0.25">0.25x</option>
                            <option value="0.5">0.5x</option>
                            <option value="1" selected>1x</option>
                            <option value="2">2x</option>
                            <option value="4">4x</option>
                        </select>
                    </label>
                    
                    <label class="sync-mode">
                        <input type="checkbox" id="sync-all" checked>
                        Sync All Components
                    </label>
                </div>
                
                <!-- Advanced Controls -->
                <div class="timeline-advanced">
                    <button id="add-marker-btn" class="control-btn">📍 Add Marker</button>
                    <button id="export-sync-btn" class="control-btn">💾 Export Sync Data</button>
                    <button id="record-btn" class="control-btn">🔴 Record</button>
                    
                    <div class="cycle-info">
                        <span>Gait Cycle: </span>
                        <span id="current-cycle">0</span> / 
                        <span id="total-cycles">0</span>
                    </div>
                </div>
            </div>
        `;
        
        this.setupControlHandlers();
        this.initializeCanvas();
    }
    
    setupControlHandlers() {
        // Playback controls
        document.getElementById('play-btn')?.addEventListener('click', () => this.play());
        document.getElementById('pause-btn')?.addEventListener('click', () => this.pause());
        document.getElementById('stop-btn')?.addEventListener('click', () => this.stop());
        document.getElementById('step-back-btn')?.addEventListener('click', () => this.stepBackward());
        document.getElementById('step-forward-btn')?.addEventListener('click', () => this.stepForward());
        
        // Speed control
        document.getElementById('speed-select')?.addEventListener('change', (e) => {
            this.setPlaybackSpeed(parseFloat(e.target.value));
        });
        
        // Sync toggle
        document.getElementById('sync-all')?.addEventListener('change', (e) => {
            this.setSyncMode(e.target.checked);
        });
        
        // Advanced controls
        document.getElementById('add-marker-btn')?.addEventListener('click', () => this.addMarker());
        document.getElementById('export-sync-btn')?.addEventListener('click', () => this.exportSyncData());
        document.getElementById('record-btn')?.addEventListener('click', () => this.toggleRecording());
        
        // Timeline scrubbing
        const canvas = document.getElementById('timeline-canvas');
        if (canvas) {
            canvas.addEventListener('click', (e) => this.handleTimelineClick(e));
            canvas.addEventListener('mousemove', (e) => this.handleTimelineHover(e));
        }
    }
    
    initializeCanvas() {
        const canvas = document.getElementById('timeline-canvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        canvas.width = canvas.offsetWidth;
        canvas.height = 100;
        
        this.drawTimeline(ctx, canvas.width, canvas.height);
    }
    
    drawTimeline(ctx, width, height) {
        // Clear canvas
        ctx.clearRect(0, 0, width, height);
        
        // Draw timeline background
        ctx.fillStyle = '#f0f0f0';
        ctx.fillRect(0, 0, width, height);
        
        // Draw time ruler
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, height - 20);
        ctx.lineTo(width, height - 20);
        ctx.stroke();
        
        // Draw time markers
        const numMarkers = 10;
        for (let i = 0; i <= numMarkers; i++) {
            const x = (width / numMarkers) * i;
            const time = (this.duration / numMarkers) * i;
            
            ctx.beginPath();
            ctx.moveTo(x, height - 20);
            ctx.lineTo(x, height - 10);
            ctx.stroke();
            
            ctx.fillStyle = '#333';
            ctx.font = '10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(time.toFixed(2), x, height - 2);
        }
        
        // Draw data tracks
        this.drawDataTracks(ctx, width, height);
        
        // Draw event markers
        this.drawEventMarkers(ctx, width, height);
        
        // Draw current time indicator
        this.drawTimeIndicator(ctx, width, height);
    }
    
    drawDataTracks(ctx, width, height) {
        const trackHeight = 20;
        let yOffset = 10;
        
        // Draw skeleton track
        if (this.dataSources.has('skeleton')) {
            ctx.fillStyle = 'rgba(100, 126, 234, 0.3)';
            ctx.fillRect(0, yOffset, width, trackHeight);
            yOffset += trackHeight + 5;
        }
        
        // Draw EMG track
        if (this.dataSources.has('emg')) {
            ctx.fillStyle = 'rgba(72, 187, 120, 0.3)';
            ctx.fillRect(0, yOffset, width, trackHeight);
            
            // Draw EMG amplitude envelope
            const emgData = this.dataSources.get('emg');
            if (emgData && emgData.envelope) {
                this.drawWaveform(ctx, emgData.envelope, 0, yOffset, width, trackHeight);
            }
            yOffset += trackHeight + 5;
        }
        
        // Draw gait track
        if (this.dataSources.has('gait')) {
            ctx.fillStyle = 'rgba(237, 137, 54, 0.3)';
            ctx.fillRect(0, yOffset, width, trackHeight);
            
            // Draw gait events
            this.drawGaitEvents(ctx, width, yOffset, trackHeight);
        }
    }
    
    drawWaveform(ctx, data, x, y, width, height) {
        if (!data || data.length === 0) return;
        
        ctx.strokeStyle = 'rgba(72, 187, 120, 0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        
        const step = width / data.length;
        for (let i = 0; i < data.length; i++) {
            const xPos = x + (i * step);
            const yPos = y + height - (data[i] * height);
            
            if (i === 0) {
                ctx.moveTo(xPos, yPos);
            } else {
                ctx.lineTo(xPos, yPos);
            }
        }
        
        ctx.stroke();
    }
    
    drawGaitEvents(ctx, width, yOffset, height) {
        // Draw heel strikes
        ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
        this.gaitEvents.heelStrikes.forEach(time => {
            const x = (time / this.duration) * width;
            ctx.beginPath();
            ctx.moveTo(x, yOffset);
            ctx.lineTo(x - 3, yOffset + height);
            ctx.lineTo(x + 3, yOffset + height);
            ctx.closePath();
            ctx.fill();
        });
        
        // Draw toe offs
        ctx.fillStyle = 'rgba(0, 0, 255, 0.8)';
        this.gaitEvents.toeOffs.forEach(time => {
            const x = (time / this.duration) * width;
            ctx.beginPath();
            ctx.arc(x, yOffset + height/2, 3, 0, 2 * Math.PI);
            ctx.fill();
        });
    }
    
    drawEventMarkers(ctx, width, height) {
        ctx.strokeStyle = 'rgba(255, 165, 0, 0.8)';
        ctx.lineWidth = 2;
        
        this.eventMarkers.forEach(marker => {
            const x = (marker.time / this.duration) * width;
            
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height - 20);
            ctx.stroke();
            
            // Draw marker label
            if (marker.label) {
                ctx.fillStyle = 'rgba(255, 165, 0, 0.9)';
                ctx.font = '10px Arial';
                ctx.save();
                ctx.translate(x, 5);
                ctx.rotate(-Math.PI / 2);
                ctx.fillText(marker.label, 0, 0);
                ctx.restore();
            }
        });
    }
    
    drawTimeIndicator(ctx, width, height) {
        const x = (this.currentTime / this.duration) * width;
        
        ctx.strokeStyle = '#ff0000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
        
        // Draw time handle
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(x, height - 20, 5, 0, 2 * Math.PI);
        ctx.fill();
    }
    
    registerComponent(name, component) {
        this.components[name] = component;
        console.log(`✅ Registered component: ${name}`);
    }
    
    registerDataSource(name, data) {
        this.dataSources.set(name, data);
        
        // Update duration if necessary
        if (data.duration && data.duration > this.duration) {
            this.duration = data.duration;
            this.updateTimeDisplay();
        }
        
        // Extract sync points
        if (data.syncPoints) {
            this.syncPoints.push(...data.syncPoints);
        }
        
        console.log(`✅ Registered data source: ${name}`);
        this.redrawTimeline();
    }
    
    play() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.lastFrameTime = performance.now();
        this.animate();
        
        // Notify all components
        this.broadcastPlaybackState();
        
        console.log('▶️ Playback started');
    }
    
    pause() {
        this.isPlaying = false;
        
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        
        this.broadcastPlaybackState();
        console.log('⏸️ Playback paused');
    }
    
    stop() {
        this.pause();
        this.currentTime = 0;
        this.updateAllComponents();
        this.updateTimeDisplay();
        console.log('⏹️ Playback stopped');
    }
    
    stepForward() {
        const frameTime = 1 / this.fps;
        this.setTime(this.currentTime + frameTime);
    }
    
    stepBackward() {
        const frameTime = 1 / this.fps;
        this.setTime(this.currentTime - frameTime);
    }
    
    setTime(time) {
        this.currentTime = Math.max(0, Math.min(time, this.duration));
        this.updateAllComponents();
        this.updateTimeDisplay();
        this.redrawTimeline();
    }
    
    setPlaybackSpeed(speed) {
        this.playbackSpeed = speed;
        console.log(`⚡ Playback speed: ${speed}x`);
    }
    
    setSyncMode(enabled) {
        this.syncEnabled = enabled;
        console.log(`🔄 Sync mode: ${enabled ? 'ON' : 'OFF'}`);
    }
    
    animate() {
        if (!this.isPlaying) return;
        
        this.animationId = requestAnimationFrame(() => this.animate());
        
        const currentFrameTime = performance.now();
        const deltaTime = (currentFrameTime - this.lastFrameTime) / 1000;
        this.lastFrameTime = currentFrameTime;
        
        // Update time
        this.currentTime += deltaTime * this.playbackSpeed;
        
        // Loop or stop at end
        if (this.currentTime >= this.duration) {
            if (this.loop) {
                this.currentTime = 0;
            } else {
                this.currentTime = this.duration;
                this.pause();
            }
        }
        
        // Update all components
        this.updateAllComponents();
        
        // Update UI
        this.updateTimeDisplay();
        this.redrawTimeline();
        
        // Record frame if recording
        if (this.isRecording) {
            this.recordFrame();
        }
        
        // Check for gait cycle updates
        this.updateGaitCycle();
    }
    
    updateAllComponents() {
        const updateData = {
            time: this.currentTime,
            normalizedTime: this.duration > 0 ? this.currentTime / this.duration : 0,
            frame: Math.floor(this.currentTime * this.fps),
            playbackSpeed: this.playbackSpeed
        };
        
        // Update skeleton
        if (this.components.skeleton) {
            this.components.skeleton.updateTime(this.currentTime);
        }
        
        // Update EMG
        if (this.components.emg) {
            this.components.emg.updateTime(this.currentTime);
        }
        
        // Update gait analysis
        if (this.components.gait) {
            this.components.gait.updateTime(this.currentTime);
        }
        
        // Update CEINMS
        if (this.components.ceinms) {
            this.components.ceinms.updateTime(this.currentTime);
        }
        
        // Broadcast time update event
        window.dispatchEvent(new CustomEvent('timeUpdate', { detail: updateData }));
    }
    
    updateTimeDisplay() {
        const currentTimeEl = document.getElementById('current-time');
        const totalTimeEl = document.getElementById('total-time');
        
        if (currentTimeEl) currentTimeEl.textContent = this.currentTime.toFixed(3);
        if (totalTimeEl) totalTimeEl.textContent = this.duration.toFixed(3);
    }
    
    updateGaitCycle() {
        // Find current gait cycle based on heel strikes
        let currentCycle = 0;
        for (let i = 0; i < this.gaitEvents.heelStrikes.length - 1; i++) {
            if (this.currentTime >= this.gaitEvents.heelStrikes[i] && 
                this.currentTime < this.gaitEvents.heelStrikes[i + 1]) {
                currentCycle = i;
                break;
            }
        }
        
        if (currentCycle !== this.gaitEvents.currentCycle) {
            this.gaitEvents.currentCycle = currentCycle;
            document.getElementById('current-cycle')?.textContent = currentCycle + 1;
        }
    }
    
    redrawTimeline() {
        const canvas = document.getElementById('timeline-canvas');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        this.drawTimeline(ctx, canvas.width, canvas.height);
    }
    
    handleTimelineClick(event) {
        const canvas = event.target;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const time = (x / canvas.width) * this.duration;
        
        this.setTime(time);
    }
    
    handleTimelineHover(event) {
        const canvas = event.target;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const time = (x / canvas.width) * this.duration;
        
        // Show time tooltip
        canvas.title = `Time: ${time.toFixed(3)}s`;
    }
    
    addMarker() {
        const label = prompt('Enter marker label:');
        if (label) {
            this.eventMarkers.push({
                time: this.currentTime,
                label: label,
                timestamp: Date.now()
            });
            this.redrawTimeline();
        }
    }
    
    addGaitEvent(type, time) {
        if (type === 'heelStrike') {
            this.gaitEvents.heelStrikes.push(time);
            this.gaitEvents.heelStrikes.sort((a, b) => a - b);
        } else if (type === 'toeOff') {
            this.gaitEvents.toeOffs.push(time);
            this.gaitEvents.toeOffs.sort((a, b) => a - b);
        }
        
        // Update total cycles
        const totalCycles = Math.max(0, this.gaitEvents.heelStrikes.length - 1);
        document.getElementById('total-cycles')?.textContent = totalCycles;
        
        this.redrawTimeline();
    }
    
    toggleRecording() {
        this.isRecording = !this.isRecording;
        const btn = document.getElementById('record-btn');
        
        if (this.isRecording) {
            this.recordedFrames = [];
            btn.textContent = '⏹️ Stop Recording';
            btn.style.color = 'red';
        } else {
            btn.textContent = '🔴 Record';
            btn.style.color = '';
            
            // Export recorded data
            if (this.recordedFrames.length > 0) {
                this.exportRecording();
            }
        }
    }
    
    recordFrame() {
        const frameData = {
            time: this.currentTime,
            frame: Math.floor(this.currentTime * this.fps),
            skeleton: this.components.skeleton?.exportJointData(),
            emg: this.components.emg?.getCurrentData(),
            gait: this.components.gait?.getCurrentMetrics()
        };
        
        this.recordedFrames.push(frameData);
    }
    
    exportRecording() {
        const data = {
            metadata: {
                duration: this.duration,
                fps: this.fps,
                frameCount: this.recordedFrames.length,
                recordedAt: new Date().toISOString()
            },
            frames: this.recordedFrames
        };
        
        // Create download link
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `recording_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }
    
    exportSyncData() {
        const syncData = {
            duration: this.duration,
            currentTime: this.currentTime,
            dataSources: Array.from(this.dataSources.keys()),
            syncPoints: this.syncPoints,
            eventMarkers: this.eventMarkers,
            gaitEvents: this.gaitEvents,
            timestamp: new Date().toISOString()
        };
        
        // Create download link
        const blob = new Blob([JSON.stringify(syncData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sync_data_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        console.log('✅ Sync data exported');
    }
    
    importSyncData(data) {
        if (data.syncPoints) {
            this.syncPoints = data.syncPoints;
        }
        
        if (data.eventMarkers) {
            this.eventMarkers = data.eventMarkers;
        }
        
        if (data.gaitEvents) {
            this.gaitEvents = data.gaitEvents;
        }
        
        this.redrawTimeline();
        console.log('✅ Sync data imported');
    }
    
    broadcastPlaybackState() {
        window.dispatchEvent(new CustomEvent('playbackStateChanged', {
            detail: {
                isPlaying: this.isPlaying,
                time: this.currentTime,
                speed: this.playbackSpeed
            }
        }));
    }
    
    setupEventListeners() {
        // Listen for component data loads
        window.addEventListener('skeletonAnimationLoaded', (event) => {
            this.registerDataSource('skeleton', {
                duration: event.detail.duration,
                frameCount: event.detail.frameCount
            });
        });
        
        window.addEventListener('emgDataLoaded', (event) => {
            this.registerDataSource('emg', {
                duration: event.detail.duration,
                data: event.detail.data,
                envelope: event.detail.envelope
            });
        });
        
        window.addEventListener('gaitDataLoaded', (event) => {
            this.registerDataSource('gait', {
                duration: event.detail.duration,
                heelStrikes: event.detail.heelStrikes,
                toeOffs: event.detail.toeOffs
            });
            
            // Update gait events
            if (event.detail.heelStrikes) {
                this.gaitEvents.heelStrikes = event.detail.heelStrikes;
            }
            if (event.detail.toeOffs) {
                this.gaitEvents.toeOffs = event.detail.toeOffs;
            }
        });
    }
}

// Export for use
window.TimelineSynchronizer = TimelineSynchronizer;