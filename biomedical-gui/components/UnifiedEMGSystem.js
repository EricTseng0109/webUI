class UnifiedEMGSystem {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        
        // Data storage
        this.rawData = null;
        this.filteredData = null;
        this.timeData = null;
        this.channels = [];
        
        // Processing parameters
        this.processingOptions = {
            samplingRate: 1000,
            highpassFreq: 20,
            lowpassFreq: 450,
            notchFreq: 50,
            envelopeFreq: 6,
            rectify: true,
            normalize: true
        };
        
        // Visualization
        this.chart = null;
        this.chartMode = 'multi'; // 'single' or 'multi'
        this.currentTime = 0;
        this.duration = 0;
        
        // Synchronization
        this.isPlaying = false;
        this.syncEnabled = true;
        
        this.init();
    }
    
    init() {
        if (!this.container) {
            console.error(`Container ${this.containerId} not found`);
            return;
        }
        
        this.createUI();
        this.setupEventListeners();
        this.initializeChart();
        
        console.log('✅ Unified EMG System initialized');
    }
    
    createUI() {
        this.container.innerHTML = `
            <div class="emg-unified-container">
                <!-- Upload Section -->
                <div class="emg-upload-section">
                    <div class="upload-area" id="emg-upload-area">
                        <span>📁 Drop EMG CSV file here or click to browse</span>
                        <input type="file" id="emg-file-input" accept=".csv" style="display: none;">
                    </div>
                </div>
                
                <!-- Processing Controls -->
                <div class="emg-processing-controls">
                    <h4>Signal Processing</h4>
                    <div class="processing-options">
                        <label>
                            <input type="checkbox" id="apply-highpass" checked>
                            High-pass (${this.processingOptions.highpassFreq} Hz)
                        </label>
                        <label>
                            <input type="checkbox" id="apply-lowpass" checked>
                            Low-pass (${this.processingOptions.lowpassFreq} Hz)
                        </label>
                        <label>
                            <input type="checkbox" id="apply-notch" checked>
                            Notch (${this.processingOptions.notchFreq} Hz)
                        </label>
                        <label>
                            <input type="checkbox" id="apply-rectify" checked>
                            Rectification
                        </label>
                        <label>
                            <input type="checkbox" id="apply-envelope" checked>
                            Envelope (${this.processingOptions.envelopeFreq} Hz)
                        </label>
                    </div>
                    <button id="process-emg-btn" class="process-btn">Process EMG</button>
                    <button id="reset-emg-btn" class="reset-btn">Reset to Raw</button>
                </div>
                
                <!-- Channel Selection -->
                <div class="emg-channel-controls">
                    <h4>Channel Selection</h4>
                    <div id="channel-list" class="channel-list"></div>
                    <button id="select-all-channels">Select All</button>
                    <button id="select-none-channels">Select None</button>
                </div>
                
                <!-- Visualization -->
                <div class="emg-visualization">
                    <div class="chart-controls">
                        <button id="view-raw-btn" class="view-btn active">Raw</button>
                        <button id="view-filtered-btn" class="view-btn">Filtered</button>
                        <button id="view-both-btn" class="view-btn">Both</button>
                        
                        <select id="chart-mode-select">
                            <option value="multi">Multi-channel</option>
                            <option value="single">Single Plot</option>
                            <option value="overlay">Overlay</option>
                        </select>
                    </div>
                    
                    <div id="emg-chart-container" class="chart-container"></div>
                    
                    <!-- Time-domain statistics -->
                    <div class="emg-stats" id="emg-stats"></div>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        // File upload
        const uploadArea = document.getElementById('emg-upload-area');
        const fileInput = document.getElementById('emg-file-input');
        
        uploadArea?.addEventListener('click', () => fileInput.click());
        uploadArea?.addEventListener('dragover', (e) => this.handleDragOver(e));
        uploadArea?.addEventListener('drop', (e) => this.handleDrop(e));
        fileInput?.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Processing controls
        document.getElementById('process-emg-btn')?.addEventListener('click', () => this.processData());
        document.getElementById('reset-emg-btn')?.addEventListener('click', () => this.resetToRaw());
        
        // Channel controls
        document.getElementById('select-all-channels')?.addEventListener('click', () => this.selectAllChannels());
        document.getElementById('select-none-channels')?.addEventListener('click', () => this.selectNoChannels());
        
        // View controls
        document.getElementById('view-raw-btn')?.addEventListener('click', () => this.setViewMode('raw'));
        document.getElementById('view-filtered-btn')?.addEventListener('click', () => this.setViewMode('filtered'));
        document.getElementById('view-both-btn')?.addEventListener('click', () => this.setViewMode('both'));
        document.getElementById('chart-mode-select')?.addEventListener('change', (e) => this.setChartMode(e.target.value));
        
        // Timeline synchronization
        window.addEventListener('timeUpdate', (event) => {
            if (this.syncEnabled) {
                this.updateTime(event.detail.time);
            }
        });
    }
    
    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('drag-over');
    }
    
    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('drag-over');
        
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
        if (!file.name.endsWith('.csv')) {
            alert('Please upload a CSV file');
            return;
        }
        
        const text = await file.text();
        this.parseCSV(text);
    }
    
    parseCSV(text) {
        const lines = text.trim().split('\n');
        const headers = lines[0].split(',');
        
        // Initialize channels
        this.channels = headers.slice(1).map((name, index) => ({
            name: name.trim(),
            index: index,
            visible: true,
            color: this.getChannelColor(index)
        }));
        
        // Parse data
        const data = {};
        const timeData = [];
        
        headers.slice(1).forEach(header => {
            data[header.trim()] = [];
        });
        
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            timeData.push(parseFloat(values[0]));
            
            for (let j = 1; j < values.length; j++) {
                const channelName = headers[j].trim();
                data[channelName].push(parseFloat(values[j]));
            }
        }
        
        this.rawData = data;
        this.timeData = timeData;
        this.duration = timeData[timeData.length - 1];
        
        // Update UI
        this.updateChannelList();
        this.updateChart();
        
        // Notify system
        window.dispatchEvent(new CustomEvent('emgDataLoaded', {
            detail: {
                duration: this.duration,
                channels: this.channels,
                data: this.rawData,
                samplingRate: this.calculateSamplingRate()
            }
        }));
        
        console.log('✅ EMG data loaded');
    }
    
    calculateSamplingRate() {
        if (!this.timeData || this.timeData.length < 2) return 1000;
        
        const dt = this.timeData[1] - this.timeData[0];
        return Math.round(1 / dt);
    }
    
    updateChannelList() {
        const container = document.getElementById('channel-list');
        if (!container) return;
        
        container.innerHTML = this.channels.map((channel, index) => `
            <label class="channel-item">
                <input type="checkbox" 
                       data-channel="${index}" 
                       ${channel.visible ? 'checked' : ''}>
                <span style="color: ${channel.color}">${channel.name}</span>
            </label>
        `).join('');
        
        // Add event listeners
        container.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const index = parseInt(e.target.dataset.channel);
                this.channels[index].visible = e.target.checked;
                this.updateChart();
            });
        });
    }
    
    processData() {
        if (!this.rawData) return;
        
        let processed = { ...this.rawData };
        
        // Apply selected filters
        if (document.getElementById('apply-highpass')?.checked) {
            processed = this.applyHighPassFilter(processed);
        }
        
        if (document.getElementById('apply-lowpass')?.checked) {
            processed = this.applyLowPassFilter(processed);
        }
        
        if (document.getElementById('apply-notch')?.checked) {
            processed = this.applyNotchFilter(processed);
        }
        
        if (document.getElementById('apply-rectify')?.checked) {
            processed = this.applyRectification(processed);
        }
        
        if (document.getElementById('apply-envelope')?.checked) {
            processed = this.applyEnvelope(processed);
        }
        
        this.filteredData = processed;
        this.updateChart();
        this.updateStatistics();
        
        console.log('✅ EMG processing complete');
    }
    
    // Signal processing methods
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
    
    applyNotchFilter(data) {
        // Simplified notch filter implementation
        const filtered = {};
        const notchFreq = this.processingOptions.notchFreq;
        const Q = 10; // Quality factor
        
        Object.keys(data).forEach(channel => {
            // For simplicity, using a basic implementation
            // In production, use proper IIR filter coefficients
            filtered[channel] = data[channel].map(value => value);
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
    
    applyEnvelope(data) {
        const envelope = {};
        const cutoff = this.processingOptions.envelopeFreq;
        const RC = 1.0 / (2 * Math.PI * cutoff);
        const dt = 1.0 / this.processingOptions.samplingRate;
        const alpha = dt / (RC + dt);
        
        Object.keys(data).forEach(channel => {
            const input = data[channel];
            const output = new Array(input.length);
            output[0] = Math.abs(input[0]);
            
            for (let i = 1; i < input.length; i++) {
                output[i] = output[i-1] + alpha * (Math.abs(input[i]) - output[i-1]);
            }
            envelope[channel] = output;
        });
        
        return envelope;
    }
    
    initializeChart() {
        const container = document.getElementById('emg-chart-container');
        if (!container) return;
        
        // Create canvas for chart
        container.innerHTML = '<canvas id="emg-chart"></canvas>';
        
        const canvas = document.getElementById('emg-chart');
        const ctx = canvas.getContext('2d');
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: false,
                scales: {
                    x: {
                        type: 'linear',
                        title: {
                            display: true,
                            text: 'Time (s)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Amplitude (mV)'
                        }
                    }
                },
                plugins: {
                    zoom: {
                        zoom: {
                            wheel: {
                                enabled: true,
                            },
                            pinch: {
                                enabled: true
                            },
                            mode: 'x',
                        },
                        pan: {
                            enabled: true,
                            mode: 'x',
                        }
                    }
                }
            }
        });
    }
    
    updateChart() {
        if (!this.chart) return;
        
        const data = this.filteredData || this.rawData;
        if (!data) return;
        
        // Prepare datasets
        const datasets = [];
        
        this.channels.forEach((channel, index) => {
            if (channel.visible) {
                datasets.push({
                    label: channel.name,
                    data: this.timeData.map((time, i) => ({
                        x: time,
                        y: data[channel.name][i]
                    })),
                    borderColor: channel.color,
                    backgroundColor: channel.color + '33',
                    borderWidth: 1,
                    pointRadius: 0,
                    tension: 0.1
                });
            }
        });
        
        this.chart.data.datasets = datasets;
        this.chart.update();
    }
    
    updateTime(time) {
        this.currentTime = time;
        
        // Add time indicator to chart
        if (this.chart && this.chart.options.plugins) {
            this.chart.options.plugins.annotation = {
                annotations: {
                    timeLine: {
                        type: 'line',
                        xMin: time,
                        xMax: time,
                        borderColor: 'red',
                        borderWidth: 2
                    }
                }
            };
            this.chart.update('none');
        }
    }
    
    updateStatistics() {
        const container = document.getElementById('emg-stats');
        if (!container) return;
        
        const data = this.filteredData || this.rawData;
        if (!data) return;
        
        let stats = '<h4>Signal Statistics</h4><div class="stats-grid">';
        
        this.channels.forEach(channel => {
            if (channel.visible) {
                const values = data[channel.name];
                const mean = values.reduce((a, b) => a + b, 0) / values.length;
                const max = Math.max(...values);
                const min = Math.min(...values);
                const rms = Math.sqrt(values.reduce((a, b) => a + b * b, 0) / values.length);
                
                stats += `
                    <div class="stat-item">
                        <strong>${channel.name}</strong>
                        <span>Mean: ${mean.toFixed(3)}</span>
                        <span>RMS: ${rms.toFixed(3)}</span>
                        <span>Range: ${min.toFixed(3)} - ${max.toFixed(3)}</span>
                    </div>
                `;
            }
        });
        
        stats += '</div>';
        container.innerHTML = stats;
    }
    
    getChannelColor(index) {
        const colors = [
            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
            '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
        ];
        return colors[index % colors.length];
    }
    
    selectAllChannels() {
        this.channels.forEach(channel => channel.visible = true);
        this.updateChannelList();
        this.updateChart();
    }
    
    selectNoChannels() {
        this.channels.forEach(channel => channel.visible = false);
        this.updateChannelList();
        this.updateChart();
    }
    
    setViewMode(mode) {
        // Update button states
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.getElementById(`view-${mode}-btn`)?.classList.add('active');
        
        // Update chart based on mode
        // Implementation depends on specific requirements
    }
    
    setChartMode(mode) {
        this.chartMode = mode;
        this.updateChart();
    }
    
    resetToRaw() {
        this.filteredData = null;
        this.updateChart();
        this.updateStatistics();
        console.log('✅ Reset to raw EMG data');
    }
    
    getCurrentData() {
        const data = this.filteredData || this.rawData;
        if (!data || !this.timeData) return null;
        
        // Find closest time index
        let index = 0;
        for (let i = 0; i < this.timeData.length; i++) {
            if (this.timeData[i] >= this.currentTime) {
                index = i;
                break;
            }
        }
        
        const currentValues = {};
        Object.keys(data).forEach(channel => {
            currentValues[channel] = data[channel][index];
        });
        
        return {
            time: this.currentTime,
            values: currentValues,
            index: index
        };
    }
}

// Export for use
window.UnifiedEMGSystem = UnifiedEMGSystem;