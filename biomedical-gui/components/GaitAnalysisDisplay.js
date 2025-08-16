/**
 * Gait Analysis Display Component
 * 處理SCONE和OpenGym的步態分析數據顯示
 */
class GaitAnalysisDisplay {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.gaitData = null;
        this.currentTime = 0;
        this.isPlaying = false;
        this.viewMode = 'overview'; // 'overview', 'cycles', 'parameters', 'comparison'
        this.selectedCycle = null;
        this.chartInstances = {};
        
        // 步態分析參數
        this.gaitParameters = {
            cadence: 0,           // 步頻 (steps/min)
            strideLength: 0,      // 步幅長度 (m)
            stepWidth: 0,         // 步寬 (m)
            stancePhase: 0,       // 支撐期百分比 (%)
            swingPhase: 0,        // 擺動期百分比 (%)
            doubleSupport: 0,     // 雙支撐期 (%)
            gaitVelocity: 0,      // 步態速度 (m/s)
            stepSymmetry: 0       // 步態對稱性指數
        };
        
        // 步態事件
        this.gaitEvents = {
            leftHeelStrike: [],   // 左腳跟接觸
            rightHeelStrike: [],  // 右腳跟接觸
            leftToeOff: [],       // 左腳趾離地
            rightToeOff: [],      // 右腳趾離地
            gaitCycles: []        // 步態週期
        };
        
        // API端點配置
        this.apiEndpoints = {
            scone: '/api/scone/gait-analysis',
            opengym: '/api/opengym/gait-data',
            processing: '/api/gait/process'
        };

        this.init();
    }

    init() {
        if (!this.container) {
            console.error(`Container ${this.containerId} not found`);
            return;
        }

        this.createInterface();
        this.setupEventListeners();
        this.updateStatus('Ready for gait analysis');
        console.log('✅ GaitAnalysisDisplay initialized');
    }

    createInterface() {
        this.container.innerHTML = `
            <div class="gait-analysis">
                <!-- 控制面板 -->
                <div class="gait-controls">
                    <div class="view-mode-selector">
                        <button class="mode-btn active" data-mode="overview">🔍 Overview</button>
                        <button class="mode-btn" data-mode="cycles">🔄 Gait Cycles</button>
                        <button class="mode-btn" data-mode="parameters">📊 Parameters</button>
                        <button class="mode-btn" data-mode="comparison">⚖️ Comparison</button>
                    </div>
                    
                    <div class="data-source-selector">
                        <label>Data Source:</label>
                        <select id="data-source-select">
                            <option value="">Select source...</option>
                            <option value="scone">SCONE Simulation</option>
                            <option value="opengym">OpenGym Data</option>
                            <option value="mocap">MOCAP Processing</option>
                            <option value="upload">Upload File</option>
                        </select>
                        <button class="btn btn-primary" id="load-gait-data">📂 Load Data</button>
                    </div>
                </div>

                <!-- 文件上傳區域 -->
                <div class="file-upload-section" id="gait-upload-section" style="display: none;">
                    <div class="file-upload-area" id="gait-upload-area">
                        <div class="upload-icon">🚶</div>
                        <h4>Upload Gait Analysis Data</h4>
                        <p>Drag & drop analysis files or click to browse</p>
                        <input type="file" id="gait-file-input" accept=".json,.csv,.mat,.sto" multiple style="display: none;">
                        <div class="supported-formats">
                            <small>Supported: JSON, CSV, MAT, STO | Multiple files allowed</small>
                        </div>
                    </div>
                </div>

                <!-- 主要顯示區域 -->
                <div class="gait-display-area">
                    <!-- Overview模式 -->
                    <div class="view-content" id="overview-content">
                        <!-- 步態信息面板 -->
                        <div class="gait-info-panel">
                            <h5>📋 Gait Analysis Summary</h5>
                            <div class="info-grid">
                                <div class="info-item">
                                    <label>Cadence</label>
                                    <span id="cadence-value">--</span>
                                </div>
                                <div class="info-item">
                                    <label>Stride Length</label>
                                    <span id="stride-length-value">--</span>
                                </div>
                                <div class="info-item">
                                    <label>Step Width</label>
                                    <span id="step-width-value">--</span>
                                </div>
                                <div class="info-item">
                                    <label>Gait Velocity</label>
                                    <span id="velocity-value">--</span>
                                </div>
                                <div class="info-item">
                                    <label>Stance Phase</label>
                                    <span id="stance-phase-value">--</span>
                                </div>
                                <div class="info-item">
                                    <label>Swing Phase</label>
                                    <span id="swing-phase-value">--</span>
                                </div>
                            </div>
                        </div>

                        <!-- 實時步態圖表 -->
                        <div class="chart-container">
                            <canvas id="gait-overview-chart"></canvas>
                        </div>
                    </div>

                    <!-- Gait Cycles模式 -->
                    <div class="view-content" id="cycles-content" style="display: none;">
                        <div class="cycles-controls">
                            <label>Select Cycle:</label>
                            <select id="cycle-selector">
                                <option value="">All Cycles</option>
                            </select>
                            <button class="btn btn-secondary" id="analyze-cycle">📊 Analyze Selected</button>
                        </div>
                        
                        <div class="chart-container">
                            <canvas id="gait-cycles-chart"></canvas>
                        </div>
                        
                        <div class="cycle-events-panel">
                            <h6>Gait Events</h6>
                            <div id="gait-events-list"></div>
                        </div>
                    </div>

                    <!-- Parameters模式 -->
                    <div class="view-content" id="parameters-content" style="display: none;">
                        <div class="parameters-grid">
                            <div class="parameter-card">
                                <h6>🦵 Temporal Parameters</h6>
                                <div class="chart-container small">
                                    <canvas id="temporal-params-chart"></canvas>
                                </div>
                            </div>
                            
                            <div class="parameter-card">
                                <h6>📏 Spatial Parameters</h6>
                                <div class="chart-container small">
                                    <canvas id="spatial-params-chart"></canvas>
                                </div>
                            </div>
                            
                            <div class="parameter-card">
                                <h6>⚖️ Symmetry Analysis</h6>
                                <div class="chart-container small">
                                    <canvas id="symmetry-chart"></canvas>
                                </div>
                            </div>
                            
                            <div class="parameter-card">
                                <h6>📈 Trend Analysis</h6>
                                <div class="chart-container small">
                                    <canvas id="trend-chart"></canvas>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Comparison模式 -->
                    <div class="view-content" id="comparison-content" style="display: none;">
                        <div class="comparison-controls">
                            <div class="comparison-source">
                                <label>Reference Data:</label>
                                <select id="reference-data-select">
                                    <option value="normal">Normal Gait Database</option>
                                    <option value="previous">Previous Session</option>
                                    <option value="upload">Upload Reference</option>
                                </select>
                            </div>
                            <button class="btn btn-primary" id="compare-gait">🔀 Compare</button>
                        </div>
                        
                        <div class="comparison-results">
                            <div class="chart-container">
                                <canvas id="comparison-chart"></canvas>
                            </div>
                            
                            <div class="comparison-summary">
                                <h6>📊 Comparison Summary</h6>
                                <div id="comparison-summary-content"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- 處理選項 -->
                <div class="gait-processing-options" style="display: none;">
                    <div class="options-header">
                        <h5>⚙️ Analysis Options</h5>
                        <button class="toggle-btn">▼</button>
                    </div>
                    <div class="options-content">
                        <div class="option-section">
                            <h6>🔧 Detection Parameters</h6>
                            <div class="options-grid">
                                <div class="option-group">
                                    <label>Heel Strike Threshold:</label>
                                    <input type="range" id="heel-strike-threshold" min="0.1" max="2.0" value="0.5" step="0.1">
                                    <span id="heel-strike-value">0.5</span>
                                </div>
                                <div class="option-group">
                                    <label>Toe Off Threshold:</label>
                                    <input type="range" id="toe-off-threshold" min="0.1" max="2.0" value="0.3" step="0.1">
                                    <span id="toe-off-value">0.3</span>
                                </div>
                                <div class="option-group">
                                    <label>Minimum Cycle Duration (s):</label>
                                    <input type="range" id="min-cycle-duration" min="0.5" max="2.0" value="0.8" step="0.1">
                                    <span id="min-cycle-value">0.8</span>
                                </div>
                            </div>
                        </div>
                        
                        <div class="option-section">
                            <h6>📊 Analysis Methods</h6>
                            <div class="options-grid">
                                <div class="option-group">
                                    <label>
                                        <input type="checkbox" id="auto-event-detection" checked> 
                                        Automatic Event Detection
                                    </label>
                                </div>
                                <div class="option-group">
                                    <label>
                                        <input type="checkbox" id="symmetry-analysis" checked> 
                                        Bilateral Symmetry Analysis
                                    </label>
                                </div>
                                <div class="option-group">
                                    <label>
                                        <input type="checkbox" id="trend-analysis"> 
                                        Temporal Trend Analysis
                                    </label>
                                </div>
                            </div>
                        </div>
                        
                        <div class="processing-controls">
                            <button class="btn btn-primary" id="process-gait-btn">
                                🔄 Process Gait Data
                            </button>
                            <button class="btn btn-warning" id="reset-gait-btn">
                                ↻ Reset Analysis
                            </button>
                        </div>
                    </div>
                </div>

                <!-- 導出選項 -->
                <div class="gait-export" style="display: none;">
                    <h5>💾 Export Gait Analysis</h5>
                    <div class="export-grid">
                        <button class="export-btn" id="export-report-btn">
                            <div class="export-icon">📄</div>
                            <div class="export-label">Analysis Report</div>
                        </button>
                        <button class="export-btn" id="export-parameters-btn">
                            <div class="export-icon">📊</div>
                            <div class="export-label">Parameters CSV</div>
                        </button>
                        <button class="export-btn" id="export-events-btn">
                            <div class="export-icon">⏱️</div>
                            <div class="export-label">Gait Events</div>
                        </button>
                        <button class="export-btn" id="export-opensim-btn">
                            <div class="export-icon">🦴</div>
                            <div class="export-label">OpenSim Format</div>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    setupEventListeners() {
        // View mode selection
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setViewMode(e.target.dataset.mode);
            });
        });

        // Data source selection
        const dataSourceSelect = document.getElementById('data-source-select');
        const loadDataBtn = document.getElementById('load-gait-data');
        
        if (dataSourceSelect) {
            dataSourceSelect.addEventListener('change', (e) => {
                this.handleDataSourceChange(e.target.value);
            });
        }
        
        if (loadDataBtn) {
            loadDataBtn.addEventListener('click', () => {
                this.loadGaitData();
            });
        }

        // File upload
        const uploadArea = document.getElementById('gait-upload-area');
        const fileInput = document.getElementById('gait-file-input');
        
        if (uploadArea && fileInput) {
            uploadArea.addEventListener('click', () => fileInput.click());
            uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
            uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
            fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        }

        // Cycle selection
        const cycleSelector = document.getElementById('cycle-selector');
        const analyzeCycleBtn = document.getElementById('analyze-cycle');
        
        if (cycleSelector) {
            cycleSelector.addEventListener('change', (e) => {
                this.selectGaitCycle(e.target.value);
            });
        }
        
        if (analyzeCycleBtn) {
            analyzeCycleBtn.addEventListener('click', () => {
                this.analyzeSelectedCycle();
            });
        }

        // Processing controls
        const processBtn = document.getElementById('process-gait-btn');
        const resetBtn = document.getElementById('reset-gait-btn');
        
        if (processBtn) processBtn.addEventListener('click', () => this.processGaitData());
        if (resetBtn) resetBtn.addEventListener('click', () => this.resetAnalysis());

        // Comparison controls
        const compareBtn = document.getElementById('compare-gait');
        if (compareBtn) compareBtn.addEventListener('click', () => this.performComparison());

        // Export controls
        ['report', 'parameters', 'events', 'opensim'].forEach(type => {
            const btn = document.getElementById(`export-${type}-btn`);
            if (btn) btn.addEventListener('click', () => this.exportData(type));
        });

        console.log('✅ Gait analysis event listeners setup complete');
    }

    // Data loading and processing methods
    async loadGaitData() {
        const dataSource = document.getElementById('data-source-select')?.value;
        if (!dataSource) {
            this.showError('Please select a data source');
            return;
        }

        try {
            this.updateStatus('Loading gait data...');
            
            let data;
            switch (dataSource) {
                case 'scone':
                    data = await this.loadSconeData();
                    break;
                case 'opengym':
                    data = await this.loadOpenGymData();
                    break;
                case 'mocap':
                    data = await this.loadMocapData();
                    break;
                case 'upload':
                    this.showUploadArea();
                    return;
            }

            await this.processGaitAnalysis(data);
            this.updateStatus('Gait data loaded successfully');
            
        } catch (error) {
            console.error('Error loading gait data:', error);
            this.updateStatus('Error loading data: ' + error.message);
        }
    }

    async loadSconeData() {
        const response = await fetch(this.apiEndpoints.scone);
        if (!response.ok) throw new Error('Failed to load SCONE data');
        return await response.json();
    }

    async loadOpenGymData() {
        const response = await fetch(this.apiEndpoints.opengym);
        if (!response.ok) throw new Error('Failed to load OpenGym data');
        return await response.json();
    }

    async loadMocapData() {
        // Load from MOCAP processing results
        const mocapPath = 'simulation/mocap_EMG_EEG_data/data_1009/path1_01/preprocessing/gait_slicing';
        const response = await fetch(`/api/mocap/gait-data?path=${encodeURIComponent(mocapPath)}`);
        if (!response.ok) throw new Error('Failed to load MOCAP data');
        return await response.json();
    }

    async processGaitAnalysis(data) {
        this.gaitData = data;
        
        // 檢測步態事件
        await this.detectGaitEvents();
        
        // 計算步態參數
        this.calculateGaitParameters();
        
        // 分析步態週期
        this.analyzeGaitCycles();
        
        // 更新顯示
        this.updateAllDisplays();
        
        // 顯示相關組件
        this.showAnalysisComponents();
    }

    async detectGaitEvents() {
        if (!this.gaitData) return;

        // 自動檢測步態事件
        const threshold = parseFloat(document.getElementById('heel-strike-threshold')?.value || 0.5);
        
        // 這裡實施步態事件檢測算法
        // 通常基於地面反力或足部位置數據
        const events = this.performEventDetection(this.gaitData, threshold);
        
        this.gaitEvents = events;
        console.log('Gait events detected:', events);
    }

    performEventDetection(data, threshold) {
        // 簡化的事件檢測邏輯
        const events = {
            leftHeelStrike: [],
            rightHeelStrike: [],
            leftToeOff: [],
            rightToeOff: [],
            gaitCycles: []
        };

        // 實際實施中，這裡會有複雜的信號處理算法
        // 來檢測足部接觸地面和離地的時間點
        
        if (data.groundReactionForces) {
            // 基於地面反力的檢測
            events.leftHeelStrike = this.detectHeelStrikes(data.groundReactionForces.left, threshold);
            events.rightHeelStrike = this.detectHeelStrikes(data.groundReactionForces.right, threshold);
        }
        
        if (data.footPosition) {
            // 基於足部位置的檢測
            events.leftToeOff = this.detectToeOffs(data.footPosition.left);
            events.rightToeOff = this.detectToeOffs(data.footPosition.right);
        }

        // 計算步態週期
        events.gaitCycles = this.calculateGaitCycles(events);
        
        return events;
    }

    detectHeelStrikes(forceData, threshold) {
        const heelStrikes = [];
        for (let i = 1; i < forceData.length; i++) {
            if (forceData[i] > threshold && forceData[i-1] <= threshold) {
                heelStrikes.push(i / this.gaitData.samplingRate);
            }
        }
        return heelStrikes;
    }

    detectToeOffs(positionData) {
        const toeOffs = [];
        // 實施趾離地檢測邏輯
        return toeOffs;
    }

    calculateGaitCycles(events) {
        const cycles = [];
        const leftStrikeIx = events.leftHeelStrike;
        
        for (let i = 0; i < leftStrikeIx.length - 1; i++) {
            cycles.push({
                id: i + 1,
                start: leftStrikeIx[i],
                end: leftStrikeIx[i + 1],
                duration: leftStrikeIx[i + 1] - leftStrikeIx[i],
                leg: 'left'
            });
        }
        
        return cycles;
    }

    calculateGaitParameters() {
        if (!this.gaitEvents.gaitCycles.length) return;

        const cycles = this.gaitEvents.gaitCycles;
        
        // 計算步頻
        const totalTime = cycles[cycles.length - 1].end - cycles[0].start;
        this.gaitParameters.cadence = (cycles.length / totalTime) * 60; // steps/min

        // 計算平均步態參數
        const avgCycleDuration = cycles.reduce((sum, cycle) => sum + cycle.duration, 0) / cycles.length;
        
        // 其他參數計算...
        this.gaitParameters.strideLength = this.calculateStrideLength();
        this.gaitParameters.stepWidth = this.calculateStepWidth();
        this.gaitParameters.gaitVelocity = this.gaitParameters.strideLength * (this.gaitParameters.cadence / 60);
        
        this.updateParameterDisplay();
    }

    calculateStrideLength() {
        // 基於足部軌跡計算步幅長度
        if (!this.gaitData.footPosition) return 0;
        
        const leftPos = this.gaitData.footPosition.left;
        const strikes = this.gaitEvents.leftHeelStrike;
        
        if (strikes.length < 2) return 0;
        
        const avgStride = strikes.slice(1).reduce((sum, strike, i) => {
            const idx1 = Math.floor(strikes[i] * this.gaitData.samplingRate);
            const idx2 = Math.floor(strike * this.gaitData.samplingRate);
            const distance = Math.abs(leftPos[idx2] - leftPos[idx1]);
            return sum + distance;
        }, 0) / (strikes.length - 1);
        
        return avgStride;
    }

    calculateStepWidth() {
        // 計算步寬
        return 0.12; // 預設值，實際需要從數據計算
    }

    // Display update methods
    setViewMode(mode) {
        this.viewMode = mode;
        
        // Update button states
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-mode="${mode}"]`)?.classList.add('active');

        // Show/hide content
        document.querySelectorAll('.view-content').forEach(content => {
            content.style.display = 'none';
        });
        document.getElementById(`${mode}-content`)?.style.display = 'block';

        // Update display for current mode
        this.updateCurrentView();
    }

    updateCurrentView() {
        if (!this.gaitData) return;

        switch (this.viewMode) {
            case 'overview':
                this.updateOverviewDisplay();
                break;
            case 'cycles':
                this.updateCyclesDisplay();
                break;
            case 'parameters':
                this.updateParametersDisplay();
                break;
            case 'comparison':
                this.updateComparisonDisplay();
                break;
        }
    }

    updateOverviewDisplay() {
        if (this.chartInstances.overview) {
            this.chartInstances.overview.destroy();
        }

        const ctx = document.getElementById('gait-overview-chart');
        if (!ctx) return;

        // 創建概覽圖表，顯示步態時間序列數據
        this.chartInstances.overview = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.generateTimeLabels(),
                datasets: [{
                    label: 'Left Foot Vertical Force',
                    data: this.gaitData.groundReactionForces?.left || [],
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    tension: 0.4
                }, {
                    label: 'Right Foot Vertical Force',
                    data: this.gaitData.groundReactionForces?.right || [],
                    borderColor: '#f56565',
                    backgroundColor: 'rgba(245, 101, 101, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: { display: true, text: 'Time (s)' }
                    },
                    y: {
                        title: { display: true, text: 'Force (N)' }
                    }
                },
                plugins: {
                    legend: { display: true },
                    title: {
                        display: true,
                        text: 'Ground Reaction Forces Over Time'
                    }
                }
            }
        });

        // 添加步態事件標記
        this.addGaitEventMarkers(this.chartInstances.overview);
    }

    addGaitEventMarkers(chart) {
        if (!this.gaitEvents || !chart) return;

        // 添加垂直線標記步態事件
        const annotations = [];
        
        this.gaitEvents.leftHeelStrike.forEach((time, i) => {
            annotations.push({
                type: 'line',
                mode: 'vertical',
                scaleID: 'x',
                value: time,
                borderColor: '#48bb78',
                borderWidth: 2,
                label: {
                    content: `LHS ${i+1}`,
                    enabled: true
                }
            });
        });

        this.gaitEvents.rightHeelStrike.forEach((time, i) => {
            annotations.push({
                type: 'line',
                mode: 'vertical',
                scaleID: 'x',
                value: time,
                borderColor: '#ed8936',
                borderWidth: 2,
                label: {
                    content: `RHS ${i+1}`,
                    enabled: true
                }
            });
        });

        // 更新圖表配置以包含註釋
        chart.options.plugins.annotation = { annotations };
        chart.update();
    }

    updateParameterDisplay() {
        const setValue = (id, value, unit = '') => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = `${value.toFixed(2)} ${unit}`;
            }
        };

        setValue('cadence-value', this.gaitParameters.cadence, 'steps/min');
        setValue('stride-length-value', this.gaitParameters.strideLength, 'm');
        setValue('step-width-value', this.gaitParameters.stepWidth, 'm');
        setValue('velocity-value', this.gaitParameters.gaitVelocity, 'm/s');
        setValue('stance-phase-value', this.gaitParameters.stancePhase, '%');
        setValue('swing-phase-value', this.gaitParameters.swingPhase, '%');
    }

    updateCyclesDisplay() {
        // 更新週期選擇器
        const cycleSelector = document.getElementById('cycle-selector');
        if (cycleSelector && this.gaitEvents.gaitCycles) {
            cycleSelector.innerHTML = '<option value="">All Cycles</option>';
            this.gaitEvents.gaitCycles.forEach((cycle, i) => {
                const option = document.createElement('option');
                option.value = i;
                option.textContent = `Cycle ${cycle.id} (${cycle.duration.toFixed(2)}s)`;
                cycleSelector.appendChild(option);
            });
        }

        // 更新步態事件列表
        this.updateGaitEventsList();
        
        // 創建週期圖表
        this.createCyclesChart();
    }

    updateGaitEventsList() {
        const container = document.getElementById('gait-events-list');
        if (!container || !this.gaitEvents) return;

        container.innerHTML = '';
        
        // 創建事件時間表
        const events = [];
        
        this.gaitEvents.leftHeelStrike.forEach(time => {
            events.push({ time, type: 'Left Heel Strike', color: '#48bb78' });
        });
        
        this.gaitEvents.rightHeelStrike.forEach(time => {
            events.push({ time, type: 'Right Heel Strike', color: '#ed8936' });
        });
        
        // 按時間排序
        events.sort((a, b) => a.time - b.time);
        
        events.forEach(event => {
            const eventItem = document.createElement('div');
            eventItem.className = 'event-item';
            eventItem.innerHTML = `
                <span class="event-marker" style="background-color: ${event.color}"></span>
                <span class="event-time">${event.time.toFixed(3)}s</span>
                <span class="event-type">${event.type}</span>
            `;
            container.appendChild(eventItem);
        });
    }

    // Utility methods
    generateTimeLabels() {
        if (!this.gaitData || !this.gaitData.samplingRate) return [];
        
        const numSamples = this.gaitData.groundReactionForces?.left?.length || 0;
        const labels = [];
        
        for (let i = 0; i < numSamples; i += Math.floor(numSamples / 100)) {
            labels.push((i / this.gaitData.samplingRate).toFixed(2));
        }
        
        return labels;
    }

    showAnalysisComponents() {
        const components = [
            'gait-processing-options',
            'gait-export'
        ];
        
        components.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.style.display = 'block';
        });
    }

    handleDataSourceChange(source) {
        const uploadSection = document.getElementById('gait-upload-section');
        if (uploadSection) {
            uploadSection.style.display = source === 'upload' ? 'block' : 'none';
        }
    }

    showUploadArea() {
        const uploadSection = document.getElementById('gait-upload-section');
        if (uploadSection) {
            uploadSection.style.display = 'block';
        }
    }

    // File handling
    handleDragOver(e) {
        e.preventDefault();
        e.currentTarget.classList.add('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        e.currentTarget.classList.remove('dragover');
        const files = e.dataTransfer.files;
        this.processUploadedFiles(files);
    }

    handleFileSelect(e) {
        const files = e.target.files;
        this.processUploadedFiles(files);
    }

    async processUploadedFiles(files) {
        try {
            this.updateStatus('Processing uploaded files...');
            
            const fileData = [];
            for (const file of files) {
                const data = await this.readFile(file);
                fileData.push({ name: file.name, data });
            }
            
            const combinedData = this.combineFileData(fileData);
            await this.processGaitAnalysis(combinedData);
            
        } catch (error) {
            console.error('Error processing files:', error);
            this.showError('Error processing uploaded files: ' + error.message);
        }
    }

    readFile(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => {
                try {
                    if (file.name.endsWith('.json')) {
                        resolve(JSON.parse(e.target.result));
                    } else if (file.name.endsWith('.csv')) {
                        resolve(this.parseCSV(e.target.result));
                    } else {
                        resolve(e.target.result);
                    }
                } catch (error) {
                    reject(error);
                }
            };
            reader.onerror = reject;
            reader.readAsText(file);
        });
    }

    parseCSV(csvText) {
        const lines = csvText.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim());
        const data = {};
        
        headers.forEach(header => data[header] = []);
        
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',');
            headers.forEach((header, j) => {
                const value = parseFloat(values[j]);
                data[header].push(isNaN(value) ? 0 : value);
            });
        }
        
        return data;
    }

    combineFileData(fileData) {
        // 合併多個文件的數據
        const combined = {
            samplingRate: 100, // 預設採樣率
            groundReactionForces: {},
            footPosition: {},
            metadata: {}
        };
        
        fileData.forEach(file => {
            // 根據文件名和內容智能合併數據
            if (file.name.includes('force') || file.name.includes('grf')) {
                combined.groundReactionForces = { ...combined.groundReactionForces, ...file.data };
            } else if (file.name.includes('position') || file.name.includes('marker')) {
                combined.footPosition = { ...combined.footPosition, ...file.data };
            }
        });
        
        return combined;
    }

    // Export methods
    exportData(type) {
        if (!this.gaitData || !this.gaitParameters) {
            this.showError('No gait analysis data to export');
            return;
        }

        switch (type) {
            case 'report':
                this.exportAnalysisReport();
                break;
            case 'parameters':
                this.exportParametersCSV();
                break;
            case 'events':
                this.exportGaitEvents();
                break;
            case 'opensim':
                this.exportOpenSimFormat();
                break;
        }
    }

    exportAnalysisReport() {
        const report = this.generateAnalysisReport();
        this.downloadFile(report, 'gait_analysis_report.html', 'text/html');
    }

    generateAnalysisReport() {
        return `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Gait Analysis Report</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 40px; }
                .header { background: #f8f9fa; padding: 20px; border-radius: 8px; }
                .parameter { margin: 10px 0; padding: 10px; background: #fff; border: 1px solid #ddd; }
                .value { font-weight: bold; color: #2c3e50; }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Gait Analysis Report</h1>
                <p>Generated on: ${new Date().toLocaleString()}</p>
            </div>
            
            <h2>Gait Parameters</h2>
            <div class="parameter">
                <label>Cadence:</label>
                <span class="value">${this.gaitParameters.cadence.toFixed(2)} steps/min</span>
            </div>
            <div class="parameter">
                <label>Stride Length:</label>
                <span class="value">${this.gaitParameters.strideLength.toFixed(2)} m</span>
            </div>
            <div class="parameter">
                <label>Gait Velocity:</label>
                <span class="value">${this.gaitParameters.gaitVelocity.toFixed(2)} m/s</span>
            </div>
            
            <h2>Gait Events</h2>
            <p>Total gait cycles analyzed: ${this.gaitEvents.gaitCycles.length}</p>
        </body>
        </html>
        `;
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

    // Status and error handling
    updateStatus(message) {
        const statusElement = document.getElementById('gait-status');
        if (statusElement) {
            statusElement.textContent = message;
            console.log('Gait Analysis Status:', message);
        }
    }

    showError(message) {
        console.error('Gait Analysis Error:', message);
        this.updateStatus('Error: ' + message);
        
        // Show error toast
        const toast = document.createElement('div');
        toast.className = 'error-toast';
        toast.textContent = message;
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 5000);
    }

    // Public API methods
    updateTime(time) {
        this.currentTime = time;
        // 高亮當前時間點在圖表中的位置
        this.highlightCurrentTime();
    }

    highlightCurrentTime() {
        // 在當前圖表中顯示時間指示器
        Object.values(this.chartInstances).forEach(chart => {
            if (chart && chart.options) {
                // 添加當前時間的垂直線
                const annotation = {
                    type: 'line',
                    mode: 'vertical',
                    scaleID: 'x',
                    value: this.currentTime,
                    borderColor: '#ff6b6b',
                    borderWidth: 3,
                    label: {
                        content: 'Current Time',
                        enabled: true
                    }
                };
                
                if (!chart.options.plugins.annotation) {
                    chart.options.plugins.annotation = { annotations: [] };
                }
                
                // 移除之前的時間指示器
                chart.options.plugins.annotation.annotations = 
                    chart.options.plugins.annotation.annotations.filter(a => a.label?.content !== 'Current Time');
                
                // 添加新的時間指示器
                chart.options.plugins.annotation.annotations.push(annotation);
                chart.update('none');
            }
        });
    }

    getData() {
        return {
            gaitData: this.gaitData,
            gaitParameters: this.gaitParameters,
            gaitEvents: this.gaitEvents
        };
    }

    dispose() {
        // 清理圖表實例
        Object.values(this.chartInstances).forEach(chart => {
            if (chart) chart.destroy();
        });
        this.chartInstances = {};
        
        // 清理數據
        this.gaitData = null;
        this.gaitEvents = null;
    }
}

// Export for use in main application
window.GaitAnalysisDisplay = GaitAnalysisDisplay;

console.log('✅ GaitAnalysisDisplay component loaded');