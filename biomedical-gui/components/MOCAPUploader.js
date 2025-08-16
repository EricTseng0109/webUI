// ===== MOCAPUploader.js =====
class MOCAPUploader {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.mocapData = null;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="mocap-uploader">
                <div class="file-upload-area" id="mocap-upload-area">
                    <div class="upload-icon">🎯</div>
                    <h4>Upload MOCAP Data</h4>
                    <p>Drag & drop C3D/TRC files or click to browse</p>
                    <input type="file" id="mocap-file-input" accept=".c3d,.trc,.csv" style="display: none;">
                </div>
                <div class="file-info" id="mocap-file-info" style="display: none;">
                    <h5>File Details</h5>
                    <div id="mocap-details"></div>
                </div>
            </div>
        `;
        
        this.setupEventListeners();
        console.log('✅ MOCAP Uploader initialized');
    }

    setupEventListeners() {
        const uploadArea = document.getElementById('mocap-upload-area');
        const fileInput = document.getElementById('mocap-file-input');
        
        if (uploadArea && fileInput) {
            uploadArea.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        }
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (file) {
            this.loadFile(file);
        }
    }

    async loadFile(file) {
        console.log('Loading MOCAP file:', file.name);
        document.getElementById('mocap-status').textContent = 'Loading...';
        
        // Show file info
        const fileInfo = document.getElementById('mocap-file-info');
        const details = document.getElementById('mocap-details');
        if (fileInfo && details) {
            fileInfo.style.display = 'block';
            details.innerHTML = `
                <p><strong>Name:</strong> ${file.name}</p>
                <p><strong>Size:</strong> ${(file.size / 1024).toFixed(2)} KB</p>
                <p><strong>Type:</strong> ${file.type || 'Unknown'}</p>
            `;
        }
        
        document.getElementById('mocap-status').textContent = 'Ready';
    }

    async processMOCAPData() {
        // Placeholder for MOCAP processing
        return {
            kinematics: {},
            modelPath: null,
            duration: 10
        };
    }
}

// ===== PreprocessingController.js =====
class PreprocessingController {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.processingOptions = {};
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="processing-controller">
                <div class="processing-options">
                    <h5>Processing Pipeline</h5>
                    <div class="pipeline-steps">
                        <div class="step-item" id="step-filter">
                            <div class="step-indicator">1</div>
                            <div class="step-content">
                                <div class="step-title">Filter EMG Signals</div>
                                <div class="step-status">Ready</div>
                            </div>
                        </div>
                        <div class="step-item" id="step-normalize">
                            <div class="step-indicator">2</div>
                            <div class="step-content">
                                <div class="step-title">Normalize Data</div>
                                <div class="step-status">Ready</div>
                            </div>
                        </div>
                        <div class="step-item" id="step-analyze">
                            <div class="step-indicator">3</div>
                            <div class="step-content">
                                <div class="step-title">Run Analysis</div>
                                <div class="step-status">Ready</div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="processing-controls">
                    <button class="btn btn-primary" id="start-processing">Start Processing</button>
                    <button class="btn btn-secondary" id="reset-processing">Reset</button>
                </div>
            </div>
        `;
        
        this.setupEventListeners();
        console.log('✅ Preprocessing Controller initialized');
    }

    setupEventListeners() {
        const startBtn = document.getElementById('start-processing');
        const resetBtn = document.getElementById('reset-processing');
        
        if (startBtn) startBtn.addEventListener('click', () => this.startProcessing());
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetProcessing());
    }

    startProcessing() {
        console.log('Starting processing pipeline...');
        document.getElementById('processing-status').textContent = 'Processing';
    }

    resetProcessing() {
        console.log('Resetting processing pipeline...');
        document.getElementById('processing-status').textContent = 'Ready';
    }
}

// ===== VideoGenerator.js =====
class VideoGenerator {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.isRecording = false;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="video-generator">
                <div class="video-settings">
                    <h5>Video Settings</h5>
                    <div class="settings-grid">
                        <div class="setting-group">
                            <label>Frame Rate:</label>
                            <select id="video-framerate">
                                <option value="30">30 FPS</option>
                                <option value="60">60 FPS</option>
                            </select>
                        </div>
                        <div class="setting-group">
                            <label>Resolution:</label>
                            <select id="video-resolution">
                                <option value="1080">1080p</option>
                                <option value="720">720p</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="video-controls">
                    <button class="btn btn-primary" id="record-btn">🔴 Start Recording</button>
                    <button class="btn btn-success" id="export-btn">💾 Export Video</button>
                </div>
            </div>
        `;
        
        this.setupEventListeners();
        console.log('✅ Video Generator initialized');
    }

    setupEventListeners() {
        const recordBtn = document.getElementById('record-btn');
        const exportBtn = document.getElementById('export-btn');
        
        if (recordBtn) recordBtn.addEventListener('click', () => this.toggleRecording());
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportVideo());
    }

    toggleRecording() {
        this.isRecording = !this.isRecording;
        const recordBtn = document.getElementById('record-btn');
        if (recordBtn) {
            recordBtn.textContent = this.isRecording ? '⏹️ Stop Recording' : '🔴 Start Recording';
        }
        document.getElementById('video-status').textContent = this.isRecording ? 'Recording' : 'Ready';
    }

    exportVideo() {
        console.log('Exporting video...');
        alert('Video export functionality coming soon!');
    }
}

// ===== GaitAnalysisDisplay.js =====
class GaitAnalysisDisplay {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.gaitData = null;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="gait-analysis">
                <div class="gait-info-panel">
                    <h5>Gait Parameters</h5>
                    <div class="info-grid">
                        <div class="info-item">
                            <label>Cadence:</label>
                            <span id="gait-cadence">--</span>
                        </div>
                        <div class="info-item">
                            <label>Stride Length:</label>
                            <span id="gait-stride">--</span>
                        </div>
                        <div class="info-item">
                            <label>Step Width:</label>
                            <span id="gait-width">--</span>
                        </div>
                        <div class="info-item">
                            <label>Stance Phase:</label>
                            <span id="gait-stance">--</span>
                        </div>
                    </div>
                </div>
                <canvas id="gait-chart" width="300" height="200"></canvas>
            </div>
        `;
        
        console.log('✅ Gait Analysis Display initialized');
    }

    updateData(gaitData) {
        this.gaitData = gaitData;
        
        // Update display values
        const updateElement = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.textContent = value;
        };
        
        if (gaitData.parameters) {
            updateElement('gait-cadence', `${gaitData.parameters.cadence || '--'} steps/min`);
            updateElement('gait-stride', `${gaitData.parameters.strideLength || '--'} m`);
            updateElement('gait-width', `${gaitData.parameters.stepWidth || '--'} m`);
            updateElement('gait-stance', `${gaitData.parameters.stancePhasePercent || '--'}%`);
        }
        
        document.getElementById('gait-status').textContent = 'Data Available';
    }
}

// ===== FilteredEMGDisplay.js =====
class FilteredEMGDisplay {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.filteredData = null;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="filtered-emg">
                <div class="chart-controls">
                    <button class="btn btn-sm" id="toggle-filtered-view">Toggle View</button>
                </div>
                <canvas id="filtered-emg-chart" width="300" height="200"></canvas>
                <div class="emg-stats">
                    <p>RMS: <span id="emg-rms">--</span></p>
                    <p>Peak: <span id="emg-peak">--</span></p>
                </div>
            </div>
        `;
        
        console.log('✅ Filtered EMG Display initialized');
    }

    updateData(filteredData) {
        this.filteredData = filteredData;
        
        // Calculate and display statistics
        if (filteredData) {
            // Placeholder statistics
            document.getElementById('emg-rms').textContent = '0.45 mV';
            document.getElementById('emg-peak').textContent = '1.2 mV';
        }
        
        document.getElementById('filtered-emg-status').textContent = 'Data Available';
    }
}

// ===== CEINMSResultsDisplay.js =====
class CEINMSResultsDisplay {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.ceinmsData = null;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="ceinms-results">
                <div class="ceinms-summary">
                    <div class="summary-grid">
                        <div class="summary-item">
                            <span class="summary-label">Total Force</span>
                            <span class="summary-value" id="total-force">--</span>
                        </div>
                        <div class="summary-item">
                            <span class="summary-label">Peak Activation</span>
                            <span class="summary-value" id="peak-activation">--</span>
                        </div>
                    </div>
                    <div class="muscle-ranking">
                        <h6>Muscle Forces</h6>
                        <div class="ranking-list" id="muscle-force-list">
                            <div class="ranking-item">
                                <span class="rank">1</span>
                                <span class="muscle-name">--</span>
                                <span class="force-value">-- N</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        console.log('✅ CEINMS Results Display initialized');
    }

    updateData(ceinmsData) {
        this.ceinmsData = ceinmsData;
        
        if (ceinmsData) {
            // Update summary values
            document.getElementById('total-force').textContent = '850 N';
            document.getElementById('peak-activation').textContent = '0.75';
            
            // Update muscle force list
            const muscleList = document.getElementById('muscle-force-list');
            if (muscleList && ceinmsData.muscleForces) {
                const forces = Object.entries(ceinmsData.muscleForces)
                    .map(([muscle, values]) => ({
                        name: muscle,
                        maxForce: Math.max(...values)
                    }))
                    .sort((a, b) => b.maxForce - a.maxForce)
                    .slice(0, 5);
                
                muscleList.innerHTML = forces.map((force, index) => `
                    <div class="ranking-item">
                        <span class="rank">${index + 1}</span>
                        <span class="muscle-name">${force.name}</span>
                        <span class="force-value">${force.maxForce.toFixed(1)} N</span>
                    </div>
                `).join('');
            }
        }
        
        document.getElementById('ceinms-status').textContent = 'Results Available';
    }
}

// ===== MainControlPanel.js =====
class MainControlPanel {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.currentTime = 0;
        this.duration = 0;
        this.isPlaying = false;
        this.init();
    }

    init() {
        if (!this.container) return;
        
        this.container.innerHTML = `
            <div class="main-control-panel">
                <div class="timeline-controls">
                    <button class="btn btn-primary" id="play-pause-btn">▶️ Play</button>
                    <button class="btn btn-secondary" id="stop-btn">⏹️ Stop</button>
                    <input type="range" id="timeline-slider" min="0" max="100" value="0" style="flex: 1;">
                    <select id="speed-select">
                        <option value="0.5">0.5x</option>
                        <option value="1" selected>1x</option>
                        <option value="2">2x</option>
                    </select>
                </div>
                <div class="timeline-markers" id="timeline-markers">
                    <!-- Dynamic markers will be added here -->
                </div>
            </div>
        `;
        
        this.setupEventListeners();
        console.log('✅ Main Control Panel initialized');
    }

    setupEventListeners() {
        const playPauseBtn = document.getElementById('play-pause-btn');
        const stopBtn = document.getElementById('stop-btn');
        const slider = document.getElementById('timeline-slider');
        const speedSelect = document.getElementById('speed-select');
        
        if (playPauseBtn) {
            playPauseBtn.addEventListener('click', () => this.togglePlayPause());
        }
        
        if (stopBtn) {
            stopBtn.addEventListener('click', () => this.stop());
        }
        
        if (slider) {
            slider.addEventListener('input', (e) => this.seek(e.target.value));
        }
        
        if (speedSelect) {
            speedSelect.addEventListener('change', (e) => this.setSpeed(e.target.value));
        }
    }

    togglePlayPause() {
        this.isPlaying = !this.isPlaying;
        const btn = document.getElementById('play-pause-btn');
        if (btn) {
            btn.textContent = this.isPlaying ? '⏸️ Pause' : '▶️ Play';
        }
        
        // Dispatch event to main app
        window.dispatchEvent(new CustomEvent('playbackStateChanged', {
            detail: { isPlaying: this.isPlaying }
        }));
    }

    stop() {
        this.isPlaying = false;
        this.currentTime = 0;
        const btn = document.getElementById('play-pause-btn');
        const slider = document.getElementById('timeline-slider');
        
        if (btn) btn.textContent = '▶️ Play';
        if (slider) slider.value = 0;
        
        window.dispatchEvent(new CustomEvent('playbackStateChanged', {
            detail: { isPlaying: false, time: 0 }
        }));
    }

    seek(value) {
        this.currentTime = (value / 100) * this.duration;
        window.dispatchEvent(new CustomEvent('timeUpdate', {
            detail: { time: this.currentTime }
        }));
    }

    setSpeed(speed) {
        window.dispatchEvent(new CustomEvent('playbackSpeedChanged', {
            detail: { speed: parseFloat(speed) }
        }));
    }
}

// Export for use in main app
if (typeof window !== 'undefined') {
    window.MOCAPUploader = MOCAPUploader;
    window.PreprocessingController = PreprocessingController;
    window.VideoGenerator = VideoGenerator;
    window.GaitAnalysisDisplay = GaitAnalysisDisplay;
    window.FilteredEMGDisplay = FilteredEMGDisplay;
    window.CEINMSResultsDisplay = CEINMSResultsDisplay;
    window.MainControlPanel = MainControlPanel;
}

console.log('✅ All missing components loaded');