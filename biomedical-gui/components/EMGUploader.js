/**
 * Fixed EMG Data Uploader Component
 * Corrected chart display and visualization issues
 */
class EMGUploader {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.emgData = null;
        this.filteredData = null;
        this.isPlaying = false;
        this.currentTime = 0;
        this.animationFrame = null;
        this.playbackSpeed = 1.0;
        this.chartMode = 'single'; // 'single' or 'multi'
        this.windowSize = 10; // seconds to display
        this.maxDataPoints = 2000; // Maximum points for performance
        this.updateInterval = 50; // ms between chart updates
        this.lastUpdateTime = 0;
        this.chartInitialized = false;
        
        // EMG processing parameters
        this.processingOptions = {
            highpassFreq: 20,    // Hz
            lowpassFreq: 450,    // Hz
            notchFreq: 50,       // Hz (power line noise)
            rectify: true,       // Full-wave rectification
            envelope: true,      // Linear envelope
            envelopeFreq: 6,     // Hz for envelope filter
            samplingRate: 1000   // Hz
        };

        // Channel configuration
        this.channels = [
            { name: 'Biceps', color: '#667eea', visible: true },
            { name: 'Triceps', color: '#48bb78', visible: true },
            { name: 'Quadriceps', color: '#ed8936', visible: true },
            { name: 'Hamstring', color: '#f56565', visible: true },
            { name: 'Gastrocnemius', color: '#9b59b6', visible: true },
            { name: 'Tibialis', color: '#1abc9c', visible: true }
        ];

        this.init();
    }

    init() {
        if (!this.container) {
            console.error(`Container ${this.containerId} not found`);
            return;
        }

        // Check if Plotly is available
        this.checkPlotlyAvailability();
        this.createInterface();
        this.setupEventListeners();
        this.updateStatus('Ready for EMG data');
        console.log('✅ EMG Uploader initialized');
    }

    checkPlotlyAvailability() {
        if (typeof Plotly === 'undefined') {
            console.error('❌ Plotly.js not found. Loading from CDN...');
            this.loadPlotly();
        } else {
            console.log('✅ Plotly.js is available');
        }
    }

    loadPlotly() {
        const script = document.createElement('script');
        script.src = 'https://cdn.plot.ly/plotly-2.26.0.min.js';
        script.onload = () => {
            console.log('✅ Plotly.js loaded successfully');
        };
        script.onerror = () => {
            console.error('❌ Failed to load Plotly.js');
            this.showErrorMessage('Failed to load Plotly.js library. Chart functionality will be limited.');
        };
        document.head.appendChild(script);
    }

    createInterface() {
        this.container.innerHTML = `
            <div class="emg-uploader">
                <!-- File Upload Area -->
                <div class="file-upload-area" id="emg-upload-area">
                    <div class="upload-icon">📊</div>
                    <h4>Upload EMG Data</h4>
                    <p>Drag & drop CSV files or click to browse</p>
                    <input type="file" id="emg-file-input" accept=".csv,.txt" style="display: none;">
                    <div class="supported-formats">
                        <small>Supported: CSV, TXT | Max size: 50MB</small>
                    </div>
                </div>

                <!-- File Information -->
                <div class="emg-file-info" id="emg-file-info" style="display: none;">
                    <h5>📁 File Information</h5>
                    <div class="file-details">
                        <div class="detail-item">
                            <label>Filename:</label>
                            <span id="file-name">-</span>
                        </div>
                        <div class="detail-item">
                            <label>Size:</label>
                            <span id="file-size">-</span>
                        </div>
                        <div class="detail-item">
                            <label>Channels:</label>
                            <span id="channel-count">-</span>
                        </div>
                        <div class="detail-item">
                            <label>Duration:</label>
                            <span id="data-duration">-</span>
                        </div>
                        <div class="detail-item">
                            <label>Sample Rate:</label>
                            <span id="sample-rate">-</span>
                        </div>
                    </div>
                </div>

                <!-- Chart Mode Selection -->
                <div class="chart-mode-selection" id="chart-mode-selection" style="display: none;">
                    <h5>📊 Visualization Mode</h5>
                    <div class="mode-buttons">
                        <button class="mode-btn active" id="single-mode-btn" data-mode="single">
                            Single Channel
                        </button>
                        <button class="mode-btn" id="multi-mode-btn" data-mode="multi">
                            Multi Channel
                        </button>
                    </div>
                </div>

                <!-- EMG Visualization Panel -->
                <div class="visualization-panel" id="visualization-panel" style="display: none;">
                    <div class="panel-header">
                        <h5>📊 EMG Signal Analysis</h5>
                        <div class="performance-indicator">
                            <span class="status-dot status-good" id="chart-performance"></span>
                            <span id="chart-fps">60 FPS</span>
                        </div>
                    </div>
                    
                    <!-- Chart Controls -->
                    <div class="chart-controls">
                        <div class="control-group">
                            <button class="control-btn" id="play-btn" title="Play">▶️</button>
                            <button class="control-btn" id="pause-btn" title="Pause">⏸️</button>
                            <button class="control-btn" id="reset-btn" title="Reset">⏹️</button>
                        </div>
                        <div class="control-group">
                            <label>Speed:</label>
                            <select id="speed-select" class="control-select" title="Playback Speed">
                                <option value="0.5">0.5x</option>
                                <option value="1" selected>1.0x</option>
                                <option value="2">2.0x</option>
                                <option value="5">5.0x</option>
                            </select>
                        </div>
                        <div class="control-group">
                            <label>Window:</label>
                            <select id="window-select" class="control-select">
                                <option value="5">5 sec</option>
                                <option value="10" selected>10 sec</option>
                                <option value="20">20 sec</option>
                                <option value="30">30 sec</option>
                            </select>
                        </div>
                    </div>

                    <!-- Status Display -->
                    <div class="status-display">
                        <div class="status-item">
                            <span class="status-indicator status-disconnected" id="chart-status-indicator"></span>
                            <span id="chart-status-text">Ready</span>
                        </div>
                        <div class="status-separator">|</div>
                        <div class="status-item">
                            <span id="current-time-display">00:00.00</span>
                        </div>
                    </div>

                    <!-- Chart Container -->
                    <div id="emgChart" class="chart-container"></div>

                    <!-- Data Statistics -->
                    <div class="data-stats">
                        <div class="stat-item">
                            <div class="stat-value" id="current-sample-rate">0</div>
                            <div class="stat-label">Sample Rate (Hz)</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value" id="current-data-points">0</div>
                            <div class="stat-label">Data Points</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value" id="max-amplitude">0</div>
                            <div class="stat-label">Max Amplitude (mV)</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value" id="current-time-display">00:00.00</div>
                            <div class="stat-label">Current Time</div>
                        </div>
                    </div>
                </div>

                <!-- Processing Options -->
                <div class="emg-processing-options" id="processing-options" style="display: none;">
                    <div class="options-header" onclick="this.parentElement.querySelector('.options-content').style.display = this.parentElement.querySelector('.options-content').style.display === 'none' ? 'block' : 'none'">
                        <h5>⚙️ Processing Options</h5>
                        <button class="toggle-btn" type="button">▼</button>
                    </div>
                    <div class="options-content" id="options-content">
                        <div class="option-section">
                            <h6>🔧 Filter Settings</h6>
                            <div class="options-grid">
                                <div class="option-group">
                                    <label>High-pass Filter (Hz):</label>
                                    <input type="range" id="highpass-freq" min="1" max="100" value="20" step="1">
                                    <span id="highpass-value">20</span>
                                </div>
                                <div class="option-group">
                                    <label>Low-pass Filter (Hz):</label>
                                    <input type="range" id="lowpass-freq" min="100" max="1000" value="450" step="10">
                                    <span id="lowpass-value">450</span>
                                </div>
                                <div class="option-group">
                                    <label>Notch Filter (Hz):</label>
                                    <select id="notch-freq">
                                        <option value="50">50 Hz</option>
                                        <option value="60">60 Hz</option>
                                    </select>
                                </div>
                                <div class="option-group">
                                    <label>Envelope Filter (Hz):</label>
                                    <input type="range" id="envelope-freq" min="1" max="20" value="6" step="0.5">
                                    <span id="envelope-value">6</span>
                                </div>
                            </div>
                        </div>
                        <div class="option-section">
                            <h6>📊 Processing Methods</h6>
                            <div class="options-grid">
                                <div class="option-group">
                                    <label>
                                        <input type="checkbox" id="rectify-option" checked> 
                                        Full-wave Rectification
                                    </label>
                                </div>
                                <div class="option-group">
                                    <label>
                                        <input type="checkbox" id="envelope-option" checked> 
                                        Linear Envelope
                                    </label>
                                </div>
                            </div>
                        </div>
                        <div class="processing-controls">
                            <button class="btn btn-primary" id="process-emg-btn">
                                🔄 Process EMG Data
                            </button>
                            <button class="btn btn-warning" id="reset-processing-btn">
                                ↻ Reset to Raw Data
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Channel Control -->
                <div class="channel-control" id="channel-control" style="display: none;">
                    <div class="channel-header">
                        <h5>📡 Channel Control</h5>
                        <div class="channel-actions">
                            <button class="btn btn-sm btn-secondary" id="select-all-channels">All</button>
                            <button class="btn btn-sm btn-secondary" id="select-no-channels">None</button>
                        </div>
                    </div>
                    <div class="channel-toggles" id="channel-toggles">
                        <!-- Dynamically populated -->
                    </div>
                </div>

                <!-- Data Export -->
                <div class="data-export" id="data-export" style="display: none;">
                    <h5>💾 Export Options</h5>
                    <div class="export-grid">
                        <button class="export-btn" id="export-csv-btn">
                            <div class="export-icon">📄</div>
                            <div class="export-label">Export CSV</div>
                        </button>
                        <button class="export-btn" id="export-opensim-btn">
                            <div class="export-icon">🦴</div>
                            <div class="export-label">OpenSim Format</div>
                        </button>
                        <button class="export-btn" id="export-ceinms-btn">
                            <div class="export-icon">💪</div>
                            <div class="export-label">CEINMS Format</div>
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Setup range input value display
        this.setupRangeInputs();
    }

    setupRangeInputs() {
        // Setup real-time value display for range inputs
        const setupRangeInput = (inputId, displayId) => {
            const input = document.getElementById(inputId);
            const display = document.getElementById(displayId);
            if (input && display) {
                input.addEventListener('input', (e) => {
                    display.textContent = e.target.value;
                });
            }
        };

        setupRangeInput('highpass-freq', 'highpass-value');
        setupRangeInput('lowpass-freq', 'lowpass-value');
        setupRangeInput('envelope-freq', 'envelope-value');
    }

    setupEventListeners() {
        try {
            const uploadArea = document.getElementById('emg-upload-area');
            const fileInput = document.getElementById('emg-file-input');

            if (!uploadArea || !fileInput) {
                console.error('Required elements not found in EMG uploader');
                return;
            }

            // File upload events
            uploadArea.addEventListener('click', () => fileInput.click());
            uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
            uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
            uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
            fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

            // Chart mode selection
            const singleBtn = document.getElementById('single-mode-btn');
            const multiBtn = document.getElementById('multi-mode-btn');
            if (singleBtn) singleBtn.addEventListener('click', () => this.setChartMode('single'));
            if (multiBtn) multiBtn.addEventListener('click', () => this.setChartMode('multi'));

            // Processing controls
            const processBtn = document.getElementById('process-emg-btn');
            const resetBtn = document.getElementById('reset-processing-btn');
            if (processBtn) processBtn.addEventListener('click', () => this.processEMGData());
            if (resetBtn) resetBtn.addEventListener('click', () => this.resetToRawData());

            // Playback controls
            const playBtn = document.getElementById('play-btn');
            const pauseBtn = document.getElementById('pause-btn');
            const resetPlayBtn = document.getElementById('reset-btn');
            const speedSelect = document.getElementById('speed-select');
            const windowSelect = document.getElementById('window-select');
            
            if (playBtn) playBtn.addEventListener('click', () => this.playData());
            if (pauseBtn) pauseBtn.addEventListener('click', () => this.pauseData());
            if (resetPlayBtn) resetPlayBtn.addEventListener('click', () => this.resetPlayback());
            if (speedSelect) speedSelect.addEventListener('change', (e) => this.changePlaybackSpeed(e));
            if (windowSelect) windowSelect.addEventListener('change', (e) => this.changeWindowSize(e));

            // Export controls
            const csvBtn = document.getElementById('export-csv-btn');
            const opensimBtn = document.getElementById('export-opensim-btn');
            const ceinmsBtn = document.getElementById('export-ceinms-btn');
            
            if (csvBtn) csvBtn.addEventListener('click', () => this.exportData('csv'));
            if (opensimBtn) opensimBtn.addEventListener('click', () => this.exportData('opensim'));
            if (ceinmsBtn) ceinmsBtn.addEventListener('click', () => this.exportData('ceinms'));

            // Channel controls
            const selectAllBtn = document.getElementById('select-all-channels');
            const selectNoneBtn = document.getElementById('select-no-channels');
            if (selectAllBtn) selectAllBtn.addEventListener('click', () => this.selectAllChannels());
            if (selectNoneBtn) selectNoneBtn.addEventListener('click', () => this.selectNoChannels());

            // Processing parameter updates
            ['highpass-freq', 'lowpass-freq', 'notch-freq', 'envelope-freq'].forEach(id => {
                const element = document.getElementById(id);
                if (element) element.addEventListener('change', () => this.updateProcessingOptions());
            });

            ['rectify-option', 'envelope-option'].forEach(id => {
                const element = document.getElementById(id);
                if (element) element.addEventListener('change', () => this.updateProcessingOptions());
            });

            console.log('✅ EMG event listeners setup complete');
            
        } catch (error) {
            console.error('❌ Error setting up EMG event listeners:', error);
        }
    }

    // File handling methods
    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            this.loadFile(files[0]);
        }
    }

    handleFileSelect(e) {
        const files = e.target.files;
        if (files.length > 0) {
            this.loadFile(files[0]);
        }
    }

    async loadFile(file) {
        try {
            this.updateStatus('Loading EMG file...');
            
            // Validate file
            if (!this.validateFile(file)) {
                return;
            }

            // Read file content
            const content = await this.readFileContent(file);
            
            // Parse EMG data
            this.emgData = this.parseEMGData(content);
            
            // Update file information
            this.updateFileInfo(file, this.emgData);
            
            // Show components
            this.showComponents();
            
            // Initialize chart with delay to ensure DOM is ready
            setTimeout(() => {
                this.initializeChart();
            }, 100);
            
            // Create channel controls
            this.createChannelControls();
            
            this.updateStatus('EMG data loaded successfully');
            
            // Dispatch data loaded event
            this.dispatchDataLoadedEvent();
            
        } catch (error) {
            console.error('Error loading EMG file:', error);
            this.updateStatus('Error loading file: ' + error.message);
        }
    }

    validateFile(file) {
        // Check file type
        const validTypes = ['text/csv', 'text/plain', 'application/csv'];
        if (!validTypes.includes(file.type) && !file.name.toLowerCase().endsWith('.csv')) {
            this.showErrorMessage('Please select a valid CSV file');
            return false;
        }

        // Check file size (50MB limit)
        if (file.size > 50 * 1024 * 1024) {
            this.showErrorMessage('File size too large. Maximum 50MB allowed.');
            return false;
        }

        return true;
    }

    readFileContent(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = e => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    parseEMGData(content) {
        const lines = content.trim().split('\n');
        const data = [];
        let headers = null;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line) continue;

            const values = line.split(',').map(v => v.trim());

            if (i === 0 && isNaN(parseFloat(values[0]))) {
                // First line is headers
                headers = values;
                continue;
            }

            // Parse numeric data
            const numericValues = values.map(v => {
                const num = parseFloat(v);
                return isNaN(num) ? 0 : num;
            });

            data.push(numericValues);
        }

        // Auto-detect structure
        const numChannels = data[0].length - 1; // Assuming first column is time
        const duration = data[data.length - 1][0] - data[0][0];
        const samplingRate = Math.round(data.length / duration);

        return {
            rawData: data,
            headers: headers,
            numChannels: numChannels,
            numSamples: data.length,
            duration: duration,
            samplingRate: samplingRate,
            timeColumn: data.map(row => row[0]),
            channelData: this.extractChannelData(data, numChannels)
        };
    }

    extractChannelData(data, numChannels) {
        const channels = {};
        for (let ch = 0; ch < numChannels; ch++) {
            const channelName = this.channels[ch]?.name || `Channel ${ch + 1}`;
            channels[channelName] = data.map(row => row[ch + 1]);
        }
        return channels;
    }

    updateFileInfo(file, emgData) {
        const setElementText = (id, text) => {
            const element = document.getElementById(id);
            if (element) element.textContent = text;
        };

        setElementText('file-name', file.name);
        setElementText('file-size', this.formatFileSize(file.size));
        setElementText('channel-count', emgData.numChannels);
        setElementText('data-duration', this.formatTime(emgData.duration));
        setElementText('sample-rate', `${emgData.samplingRate} Hz`);

        const fileInfo = document.getElementById('emg-file-info');
        if (fileInfo) fileInfo.style.display = 'block';
    }

    showComponents() {
        const componentIds = [
            'chart-mode-selection',
            'processing-options', 
            'visualization-panel',
            'channel-control',
            'data-export'
        ];
        
        componentIds.forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.style.display = 'block';
                element.classList.add('fade-in');
            }
        });
    }

    // Chart mode management
    setChartMode(mode) {
        this.chartMode = mode;
        
        // Update button states
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.getElementById(`${mode}-mode-btn`);
        if (activeBtn) activeBtn.classList.add('active');

        // Reinitialize chart if data exists
        if (this.emgData && this.chartInitialized) {
            this.initializeChart();
        }
    }

    changeWindowSize(e) {
        this.windowSize = parseFloat(e.target.value);
        if (this.chartInitialized) {
            this.updateChart();
        }
    }

    // Chart initialization and management
    initializeChart() {
        if (typeof Plotly === 'undefined') {
            console.error('Plotly.js not loaded. Cannot initialize chart.');
            this.showErrorMessage('Chart library not available. Please refresh the page.');
            return;
        }

        const chartDiv = document.getElementById('emgChart');
        if (!chartDiv) {
            console.error('Chart container not found');
            return;
        }

        console.log('🎯 Initializing EMG chart...');

        // Clear existing chart
        if (this.chartInitialized) {
            Plotly.purge(chartDiv);
        }

        try {
            if (this.chartMode === 'single') {
                this.initSingleChannelChart();
            } else {
                this.initMultiChannelChart();
            }

            this.chartInitialized = true;
            this.updateChart();
            this.updateDataStats();
            
            console.log('✅ EMG chart initialized successfully');
        } catch (error) {
            console.error('❌ Failed to initialize chart:', error);
            this.showErrorMessage('Failed to initialize chart: ' + error.message);
        }
    }

    initSingleChannelChart() {
        const firstVisibleChannel = Object.keys(this.emgData.channelData).find((key, idx) => 
            this.channels[idx]?.visible
        );
        
        if (!firstVisibleChannel) {
            console.warn('No visible channels found');
            return;
        }

        const trace = {
            x: [],
            y: [],
            type: 'scattergl',
            mode: 'lines',
            name: firstVisibleChannel,
            line: {
                color: this.channels[0]?.color || '#667eea', 
                width: 2
            },
            hovertemplate: 'Time: %{x:.3f}s<br>Amplitude: %{y:.3f}mV<extra></extra>'
        };

        const layout = {
            title: {
                text: `EMG Signal - ${firstVisibleChannel}`,
                font: { size: 16, color: '#2c3e50' }
            },
            xaxis: {
                title: 'Time (s)',
                range: [0, this.windowSize],
                gridcolor: '#f0f0f0',
                showgrid: true
            },
            yaxis: {
                title: 'Amplitude (mV)',
                gridcolor: '#f0f0f0',
                showgrid: true
            },
            showlegend: false,
            margin: {l: 60, r: 20, t: 50, b: 60},
            plot_bgcolor: 'white',
            paper_bgcolor: 'white',
            font: { family: 'Arial, sans-serif', size: 12 },
            autosize: true
        };

        const config = {
            responsive: true,
            displayModeBar: true,
            displaylogo: false,
            modeBarButtonsToRemove: ['pan2d', 'lasso2d', 'select2d'],
            doubleClick: 'reset',
            showTips: false
        };

        Plotly.newPlot('emgChart', [trace], layout, config);
    }

    initMultiChannelChart() {
        const visibleChannels = Object.keys(this.emgData.channelData).filter((key, idx) => 
            this.channels[idx]?.visible && idx < this.emgData.numChannels
        );
        
        if (visibleChannels.length === 0) {
            console.warn('No visible channels found');
            return;
        }

        const traces = visibleChannels.map((channel, index) => ({
            x: [],
            y: [],
            type: 'scattergl',
            mode: 'lines',
            name: channel,
            line: {
                color: this.channels[index]?.color || `hsl(${index * 60}, 70%, 50%)`,
                width: 2
            },
            hovertemplate: `${channel}<br>Time: %{x:.3f}s<br>Amplitude: %{y:.3f}mV<extra></extra>`
        }));

        const layout = {
            title: {
                text: 'Multi-channel EMG Signals',
                font: { size: 16, color: '#2c3e50' }
            },
            xaxis: {
                title: 'Time (s)',
                range: [0, this.windowSize],
                gridcolor: '#f0f0f0',
                showgrid: true
            },
            yaxis: {
                title: 'Amplitude (mV)',
                gridcolor: '#f0f0f0',
                showgrid: true
            },
            showlegend: true,
            legend: {
                x: 1.02,
                y: 1,
                bgcolor: 'rgba(255,255,255,0.8)',
                bordercolor: '#E2E2E2',
                borderwidth: 1
            },
            margin: {l: 60, r: 120, t: 50, b: 60},
            plot_bgcolor: 'white',
            paper_bgcolor: 'white',
            font: { family: 'Arial, sans-serif', size: 12 },
            autosize: true
        };

        const config = {
            responsive: true,
            displayModeBar: true,
            displaylogo: false,
            modeBarButtonsToRemove: ['pan2d', 'lasso2d', 'select2d'],
            doubleClick: 'reset',
            showTips: false
        };

        Plotly.newPlot('emgChart', traces, layout, config);
    }

    updateChart() {
        if (!this.emgData || !this.chartInitialized || typeof Plotly === 'undefined') {
            return;
        }

        const now = Date.now();
        if (now - this.lastUpdateTime < this.updateInterval) {
            return;
        }
        this.lastUpdateTime = now;

        const data = this.filteredData || this.emgData.channelData;
        const timeData = this.emgData.timeColumn;

        try {
            if (this.chartMode === 'single') {
                this.updateSingleChannelChart(data, timeData);
            } else {
                this.updateMultiChannelChart(data, timeData);
            }
        } catch (error) {
            console.error('Error updating chart:', error);
        }
    }

    updateSingleChannelChart(data, timeData) {
        const firstChannel = Object.keys(data).find((key, idx) => 
            this.channels[idx]?.visible
        );
        
        if (!firstChannel) return;

        const startTime = this.currentTime;
        const endTime = startTime + this.windowSize;
        
        const startIndex = Math.max(0, Math.floor(startTime * this.emgData.samplingRate));
        const endIndex = Math.min(timeData.length, Math.ceil(endTime * this.emgData.samplingRate));

        if (startIndex >= endIndex) return;

        const step = Math.max(1, Math.floor((endIndex - startIndex) / this.maxDataPoints));
        
        const windowTimes = [];
        const windowValues = [];
        
        for (let i = startIndex; i < endIndex; i += step) {
            windowTimes.push(timeData[i]);
            windowValues.push(data[firstChannel][i]);
        }

        const update = {
            x: [windowTimes],
            y: [windowValues]
        };

        const xRange = [startTime, endTime];
        
        // Auto-scale Y axis
        if (windowValues.length > 0) {
            const minVal = Math.min(...windowValues);
            const maxVal = Math.max(...windowValues);
            const padding = Math.max(10, (maxVal - minVal) * 0.1);
            const yRange = [minVal - padding, maxVal + padding];
            
            Plotly.restyle('emgChart', update, [0]);
            Plotly.relayout('emgChart', {
                'xaxis.range': xRange,
                'yaxis.range': yRange
            });
        }
    }

    updateMultiChannelChart(data, timeData) {
        const startTime = this.currentTime;
        const endTime = startTime + this.windowSize;
        
        const startIndex = Math.max(0, Math.floor(startTime * this.emgData.samplingRate));
        const endIndex = Math.min(timeData.length, Math.ceil(endTime * this.emgData.samplingRate));

        if (startIndex >= endIndex) return;

        const visibleChannels = Object.keys(data).filter((key, idx) => 
            this.channels[idx]?.visible && idx < this.emgData.numChannels
        );

        const step = Math.max(1, Math.floor((endIndex - startIndex) / this.maxDataPoints));
        
        const windowTimes = [];
        for (let i = startIndex; i < endIndex; i += step) {
            windowTimes.push(timeData[i]);
        }

        const update = {
            x: visibleChannels.map(() => windowTimes),
            y: visibleChannels.map(channel => {
                const values = [];
                for (let i = startIndex; i < endIndex; i += step) {
                    values.push(data[channel][i]);
                }
                return values;
            })
        };

        const xRange = [startTime, endTime];

        // Auto-scale Y axis
        let globalMin = Infinity;
        let globalMax = -Infinity;
        
        visibleChannels.forEach(channel => {
            for (let i = startIndex; i < endIndex; i += step) {
                const val = data[channel][i];
                globalMin = Math.min(globalMin, val);
                globalMax = Math.max(globalMax, val);
            }
        });

        if (isFinite(globalMin) && isFinite(globalMax)) {
            const padding = Math.max(10, (globalMax - globalMin) * 0.1);
            const yRange = [globalMin - padding, globalMax + padding];

            Plotly.restyle('emgChart', update);
            Plotly.relayout('emgChart', {
                'xaxis.range': xRange,
                'yaxis.range': yRange
            });
        }
    }

    // Data processing methods
    updateProcessingOptions() {
        this.processingOptions = {
            highpassFreq: parseFloat(document.getElementById('highpass-freq')?.value || 20),
            lowpassFreq: parseFloat(document.getElementById('lowpass-freq')?.value || 450),
            notchFreq: parseFloat(document.getElementById('notch-freq')?.value || 50),
            envelopeFreq: parseFloat(document.getElementById('envelope-freq')?.value || 6),
            rectify: document.getElementById('rectify-option')?.checked || false,
            envelope: document.getElementById('envelope-option')?.checked || false,
            samplingRate: this.emgData?.samplingRate || 1000
        };
    }

    async processEMGData() {
        if (!this.emgData) {
            this.showErrorMessage('No EMG data loaded');
            return;
        }

        try {
            this.updateStatus('Processing EMG data...');
            this.updateProcessingOptions();

            // Create a deep copy to avoid modifying original data
            let processedData = {};
            Object.keys(this.emgData.channelData).forEach(channel => {
                processedData[channel] = [...this.emgData.channelData[channel]];
            });

            // Apply processing filters in sequence
            console.log('Applying high-pass filter...');
            processedData = this.applyHighPassFilter(processedData);

            console.log('Applying low-pass filter...');
            processedData = this.applyLowPassFilter(processedData);

            if (this.processingOptions.rectify) {
                console.log('Applying rectification...');
                processedData = this.applyRectification(processedData);
            }

            if (this.processingOptions.envelope) {
                console.log('Applying linear envelope...');
                processedData = this.applyLinearEnvelope(processedData);
            }

            this.filteredData = processedData;
            this.updateChart();
            this.updateDataStats();
            this.updateStatus('EMG data processed successfully');

            // Dispatch processing complete event
            this.dispatchProcessingCompleteEvent();

        } catch (error) {
            console.error('Error processing EMG data:', error);
            this.updateStatus('Error processing data: ' + error.message);
            this.showErrorMessage('Processing failed: ' + error.message);
        }
    }

    applyHighPassFilter(data) {
        const filtered = {};
        const cutoff = this.processingOptions.highpassFreq;
        const RC = 1.0 / (2 * Math.PI * cutoff);
        const dt = 1.0 / this.processingOptions.samplingRate;
        const alpha = RC / (RC + dt);

        Object.keys(data).forEach(channel => {
            const input = data[channel];
            const output = new Array(input.length);
            output[0] = input[0];

            for (let i = 1; i < input.length; i++) {
                output[i] = alpha * (output[i-1] + input[i] - input[i-1]);
            }
            filtered[channel] = output;
        });

        return filtered;
    }

    applyLowPassFilter(data) {
        const filtered = {};
        const cutoff = this.processingOptions.lowpassFreq;
        const RC = 1.0 / (2 * Math.PI * cutoff);
        const dt = 1.0 / this.processingOptions.samplingRate;
        const alpha = dt / (RC + dt);

        Object.keys(data).forEach(channel => {
            const input = data[channel];
            const output = new Array(input.length);
            output[0] = input[0];

            for (let i = 1; i < input.length; i++) {
                output[i] = output[i-1] + alpha * (input[i] - output[i-1]);
            }
            filtered[channel] = output;
        });

        return filtered;
    }

    applyRectification(data) {
        const rectified = {};
        Object.keys(data).forEach(channel => {
            rectified[channel] = data[channel].map(value => Math.abs(value));
        });
        return rectified;
    }

    applyLinearEnvelope(data) {
        const envelope = {};
        const cutoff = this.processingOptions.envelopeFreq;
        const RC = 1.0 / (2 * Math.PI * cutoff);
        const dt = 1.0 / this.processingOptions.samplingRate;
        const alpha = dt / (RC + dt);

        Object.keys(data).forEach(channel => {
            const input = data[channel];
            const output = new Array(input.length);
            output[0] = input[0];

            for (let i = 1; i < input.length; i++) {
                output[i] = output[i-1] + alpha * (input[i] - output[i-1]);
            }
            envelope[channel] = output;
        });

        return envelope;
    }

    resetToRawData() {
        this.filteredData = null;
        this.updateChart();
        this.updateDataStats();
        this.updateStatus('Reset to raw EMG data');
    }

    // Playback control methods
    playData() {
        if (this.isPlaying || !this.emgData) return;
        
        this.isPlaying = true;
        this.startAnimation();
        this.updateChartStatus('processing');
        
        const playBtn = document.getElementById('play-btn');
        const pauseBtn = document.getElementById('pause-btn');
        if (playBtn) playBtn.style.opacity = '0.5';
        if (pauseBtn) pauseBtn.style.opacity = '1';
    }

    pauseData() {
        if (!this.isPlaying) return;
        
        this.isPlaying = false;
        this.stopAnimation();
        this.updateChartStatus('connected');
        
        const playBtn = document.getElementById('play-btn');
        const pauseBtn = document.getElementById('pause-btn');
        if (playBtn) playBtn.style.opacity = '1';
        if (pauseBtn) pauseBtn.style.opacity = '0.5';
    }

    resetPlayback() {
        this.isPlaying = false;
        this.stopAnimation();
        this.currentTime = 0;
        this.updateChart();
        this.updateTimeDisplay();
        this.updateChartStatus('disconnected');
        
        const playBtn = document.getElementById('play-btn');
        const pauseBtn = document.getElementById('pause-btn');
        if (playBtn) playBtn.style.opacity = '1';
        if (pauseBtn) pauseBtn.style.opacity = '0.5';
    }

    changePlaybackSpeed(e) {
        this.playbackSpeed = parseFloat(e.target.value);
    }

    startAnimation() {
        const animate = () => {
            if (!this.isPlaying || !this.emgData) return;
            
            this.currentTime += (1/60) * this.playbackSpeed;
            
            if (this.currentTime >= this.emgData.duration) {
                this.currentTime = this.emgData.duration;
                this.pauseData();
                return;
            }
            
            this.updateChart();
            this.updateTimeDisplay();
            
            this.animationFrame = requestAnimationFrame(animate);
        };
        
        this.animationFrame = requestAnimationFrame(animate);
    }

    stopAnimation() {
        if (this.animationFrame) {
            cancelAnimationFrame(this.animationFrame);
            this.animationFrame = null;
        }
    }

    // Channel control methods
    createChannelControls() {
        const container = document.getElementById('channel-toggles');
        if (!container) return;
        
        container.innerHTML = '';
        
        this.channels.slice(0, this.emgData.numChannels).forEach((channel, index) => {
            const channelControl = document.createElement('div');
            channelControl.className = 'channel-toggle';
            channelControl.innerHTML = `
                <label>
                    <input type="checkbox" ${channel.visible ? 'checked' : ''} 
                           data-channel="${index}">
                    <span class="color-indicator" style="background-color: ${channel.color}"></span>
                    ${channel.name}
                </label>
            `;
            
            const checkbox = channelControl.querySelector('input');
            checkbox.addEventListener('change', (e) => {
                this.channels[index].visible = e.target.checked;
                if (this.chartInitialized) {
                    this.initializeChart();
                }
            });
            
            container.appendChild(channelControl);
        });
    }

    selectAllChannels() {
        this.channels.forEach((channel, index) => {
            if (index < this.emgData.numChannels) {
                channel.visible = true;
            }
        });
        this.updateChannelControls();
        if (this.chartInitialized) {
            this.initializeChart();
        }
    }

    selectNoChannels() {
        this.channels.forEach(channel => {
            channel.visible = false;
        });
        this.updateChannelControls();
        if (this.chartInitialized) {
            this.initializeChart();
        }
    }

    updateChannelControls() {
        const container = document.getElementById('channel-toggles');
        if (!container) return;
        
        const checkboxes = container.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach((checkbox, index) => {
            if (this.channels[index]) {
                checkbox.checked = this.channels[index].visible;
            }
        });
    }

    // Status and display update methods
    updateStatus(message) {
        const statusElement = document.getElementById('emg-status');
        if (statusElement) {
            statusElement.textContent = message;
            
            // Update status classes
            statusElement.className = 'section-status';
            if (message.includes('Error') || message.includes('Failed')) {
                statusElement.classList.add('status-error');
            } else if (message.includes('Processing') || message.includes('Loading')) {
                statusElement.classList.add('status-processing');
            } else if (message.includes('success') || message.includes('Ready')) {
                statusElement.classList.add('status-ready');
            }
        }
        console.log('EMG Status:', message);
    }

    updateChartStatus(status) {
        const statusIndicator = document.getElementById('chart-status-indicator');
        const statusText = document.getElementById('chart-status-text');
        
        if (statusIndicator && statusText) {
            switch (status) {
                case 'processing':
                    statusIndicator.className = 'status-indicator status-processing';
                    statusText.textContent = 'Playing';
                    break;
                case 'connected':
                    statusIndicator.className = 'status-indicator status-connected';
                    statusText.textContent = 'Paused';
                    break;
                default:
                    statusIndicator.className = 'status-indicator status-disconnected';
                    statusText.textContent = 'Ready';
            }
        }
    }

    updateTimeDisplay() {
        const currentDisplay = document.getElementById('current-time-display');
        if (currentDisplay) {
            currentDisplay.textContent = this.formatTime(this.currentTime);
        }
    }

    updateDataStats() {
        if (!this.emgData) return;

        const data = this.filteredData || this.emgData.channelData;
        
        const setElementText = (id, text) => {
            const element = document.getElementById(id);
            if (element) element.textContent = text;
        };

        setElementText('current-sample-rate', this.emgData.samplingRate);
        setElementText('current-data-points', this.emgData.numSamples.toLocaleString());
        
        let maxAmplitude = 0;
        Object.keys(data).forEach(channel => {
            const channelMax = Math.max(...data[channel].map(Math.abs));
            maxAmplitude = Math.max(maxAmplitude, channelMax);
        });
        setElementText('max-amplitude', maxAmplitude.toFixed(2));
    }

    // Error handling methods
    showErrorMessage(message) {
        // Create a simple toast notification
        const toast = document.createElement('div');
        toast.className = 'error-toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
        
        console.error('EMG Error:', message);
    }

    // Data export methods
    exportData(format) {
        if (!this.emgData) {
            this.showErrorMessage('No EMG data to export');
            return;
        }
        
        const data = this.filteredData || this.emgData.channelData;
        const timeData = this.emgData.timeColumn;
        
        switch (format) {
            case 'csv':
                this.exportToCSV(data, timeData);
                break;
            case 'opensim':
                this.exportToOpenSim(data, timeData);
                break;
            case 'ceinms':
                this.exportToCEINMS(data, timeData);
                break;
        }
    }

    exportToCSV(data, timeData) {
        let csvContent = 'Time';
        Object.keys(data).forEach(channel => {
            csvContent += `,${channel}`;
        });
        csvContent += '\n';
        
        for (let i = 0; i < timeData.length; i++) {
            csvContent += timeData[i].toFixed(6);
            Object.keys(data).forEach(channel => {
                csvContent += `,${data[channel][i].toFixed(6)}`;
            });
            csvContent += '\n';
        }
        
        this.downloadFile(csvContent, 'emg_processed.csv', 'text/csv');
    }

    exportToOpenSim(data, timeData) {
        let content = `${Object.keys(data).join('_')}\n`;
        content += `version=1\n`;
        content += `nRows=${timeData.length}\n`;
        content += `nColumns=${Object.keys(data).length + 1}\n`;
        content += `inDegrees=no\n`;
        content += `endheader\n`;
        
        content += 'time';
        Object.keys(data).forEach(channel => {
            content += `\t${channel}`;
        });
        content += '\n';
        
        for (let i = 0; i < timeData.length; i++) {
            content += timeData[i].toFixed(6);
            Object.keys(data).forEach(channel => {
                content += `\t${data[channel][i].toFixed(6)}`;
            });
            content += '\n';
        }
        
        this.downloadFile(content, 'emg_for_opensim.sto', 'text/plain');
    }

    exportToCEINMS(data, timeData) {
        let xmlContent = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xmlContent += '<EMGData>\n';
        xmlContent += '  <Header>\n';
        xmlContent += `    <samplingRate>${this.emgData.samplingRate}</samplingRate>\n`;
        xmlContent += `    <duration>${this.emgData.duration}</duration>\n`;
        xmlContent += '  </Header>\n';
        xmlContent += '  <Data>\n';
        
        for (let i = 0; i < timeData.length; i++) {
            xmlContent += `    <Frame time="${timeData[i].toFixed(6)}">\n`;
            Object.keys(data).forEach(channel => {
                xmlContent += `      <${channel}>${data[channel][i].toFixed(6)}</${channel}>\n`;
            });
            xmlContent += '    </Frame>\n';
        }
        
        xmlContent += '  </Data>\n';
        xmlContent += '</EMGData>\n';
        
        this.downloadFile(xmlContent, 'emg_for_ceinms.xml', 'text/xml');
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Event dispatchers
    dispatchDataLoadedEvent() {
        const event = new CustomEvent('emgDataLoaded', {
            detail: {
                data: this.emgData.channelData,
                duration: this.emgData.duration,
                channels: this.channels.filter(ch => ch.visible),
                metadata: {
                    samplingRate: this.emgData.samplingRate,
                    numChannels: this.emgData.numChannels,
                    numSamples: this.emgData.numSamples
                }
            }
        });
        
        this.container.dispatchEvent(event);
        window.dispatchEvent(event);
    }

    dispatchProcessingCompleteEvent() {
        const event = new CustomEvent('emgProcessingComplete', {
            detail: {
                processedData: this.filteredData,
                processingOptions: this.processingOptions
            }
        });
        
        this.container.dispatchEvent(event);
        window.dispatchEvent(event);
    }

    // Utility methods
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = (seconds % 60).toFixed(2);
        return `${mins.toString().padStart(2, '0')}:${secs.padStart(5, '0')}`;
    }

    formatFileSize(bytes) {
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        if (bytes === 0) return '0 Bytes';
        const i = Math.floor(Math.log(bytes) / Math.log(1024));
        return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
    }

    // Public API methods
    updateTime(time) {
        this.currentTime = time;
        this.updateChart();
        this.updateTimeDisplay();
    }

    getData() {
        return this.filteredData || this.emgData?.channelData;
    }

    dispose() {
        this.stopAnimation();
        this.emgData = null;
        this.filteredData = null;
        
        if (this.chartInitialized && document.getElementById('emgChart')) {
            Plotly.purge('emgChart');
        }
        this.chartInitialized = false;
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('✅ Fixed EMGUploader component ready for loading');
});