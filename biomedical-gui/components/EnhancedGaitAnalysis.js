/**
 * Enhanced Gait Analysis System
 * 增強版步態分析，包含與骨架系統的連動
 * 取代原本的 GaitAnalysisDisplay.js
 */

class EnhancedGaitAnalysis {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        
        // Gait data
        this.gaitCycles = [];
        this.currentCycle = 0;
        this.gaitParameters = {};
        
        // Event detection
        this.heelStrikes = [];
        this.toeOffs = [];
        this.doubleSupport = [];
        this.singleSupport = [];
        
        // Visualization
        this.charts = {};
        this.currentTime = 0;
        
        this.init();
    }
    
    init() {
        if (!this.container) {
            console.error(`Container ${this.containerId} not found`);
            return;
        }
        
        this.createUI();
        this.setupEventListeners();
        this.initializeCharts();
        
        console.log('✅ Enhanced Gait Analysis initialized');
    }
    
    createUI() {
        this.container.innerHTML = `
            <div class="gait-analysis-container">
                <!-- Gait Cycle Display -->
                <div class="gait-cycle-display">
                    <h4>Gait Cycle</h4>
                    <div class="cycle-info">
                        <span>Cycle: <strong id="current-cycle">0</strong> / <strong id="total-cycles">0</strong></span>
                        <span>Phase: <strong id="gait-phase">-</strong></span>
                    </div>
                    <canvas id="gait-cycle-chart"></canvas>
                </div>
                
                <!-- Gait Parameters -->
                <div class="gait-parameters">
                    <h4>Spatiotemporal Parameters</h4>
                    <div class="parameters-grid">
                        <div class="param">
                            <label>Cadence</label>
                            <span id="cadence">- steps/min</span>
                        </div>
                        <div class="param">
                            <label>Stride Length</label>
                            <span id="stride-length">- m</span>
                        </div>
                        <div class="param">
                            <label>Walking Speed</label>
                            <span id="walking-speed">- m/s</span>
                        </div>
                        <div class="param">
                            <label>Stance %</label>
                            <span id="stance-percent">- %</span>
                        </div>
                        <div class="param">
                            <label>Swing %</label>
                            <span id="swing-percent">- %</span>
                        </div>
                        <div class="param">
                            <label>Double Support %</label>
                            <span id="double-support">- %</span>
                        </div>
                    </div>
                </div>
                
                <!-- Joint Angles Chart -->
                <div class="joint-angles">
                    <h4>Joint Angles</h4>
                    <canvas id="joint-angles-chart"></canvas>
                </div>
                
                <!-- Ground Reaction Forces -->
                <div class="grf-display">
                    <h4>Ground Reaction Forces</h4>
                    <canvas id="grf-chart"></canvas>
                </div>
                
                <!-- EMG-Gait Correlation -->
                <div class="emg-gait-correlation">
                    <h4>EMG-Gait Phase Correlation</h4>
                    <canvas id="emg-gait-chart"></canvas>
                </div>
            </div>
        `;
    }
    
    setupEventListeners() {
        // Timeline synchronization
        window.addEventListener('timeUpdate', (event) => {
            this.updateTime(event.detail.time);
        });
        
        // Skeleton joint data
        window.addEventListener('skeletonTimeUpdate', (event) => {
            this.updateFromSkeleton(event.detail);
        });
        
        // EMG data integration
        window.addEventListener('emgDataLoaded', (event) => {
            this.integrateEMGData(event.detail);
        });
    }
    
    initializeCharts() {
        // Gait cycle chart
        this.initGaitCycleChart();
        
        // Joint angles chart
        this.initJointAnglesChart();
        
        // Ground reaction forces chart
        this.initGRFChart();
        
        // EMG-Gait correlation chart
        this.initEMGGaitChart();
    }
    
    initGaitCycleChart() {
        const canvas = document.getElementById('gait-cycle-chart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        this.charts.gaitCycle = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Stance', 'Swing'],
                datasets: [{
                    data: [60, 40],
                    backgroundColor: ['#36A2EB', '#FF6384']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
    
    initJointAnglesChart() {
        const canvas = document.getElementById('joint-angles-chart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        this.charts.jointAngles = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Hip',
                        data: [],
                        borderColor: '#FF6384',
                        tension: 0.4
                    },
                    {
                        label: 'Knee',
                        data: [],
                        borderColor: '#36A2EB',
                        tension: 0.4
                    },
                    {
                        label: 'Ankle',
                        data: [],
                        borderColor: '#FFCE56',
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Gait Cycle (%)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Angle (degrees)'
                        }
                    }
                }
            }
        });
    }
    
    initGRFChart() {
        const canvas = document.getElementById('grf-chart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        this.charts.grf = new Chart(ctx, {
            type: 'line',
            data: {
                labels: [],
                datasets: [
                    {
                        label: 'Vertical',
                        data: [],
                        borderColor: '#4BC0C0',
                        tension: 0.4
                    },
                    {
                        label: 'Anterior-Posterior',
                        data: [],
                        borderColor: '#9966FF',
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Time (s)'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Force (N)'
                        }
                    }
                }
            }
        });
    }
    
    initEMGGaitChart() {
        const canvas = document.getElementById('emg-gait-chart');
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        
        this.charts.emgGait = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Initial Contact', 'Loading', 'Mid Stance', 'Terminal Stance', 'Pre-Swing', 'Swing'],
                datasets: []
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: {
                        title: {
                            display: true,
                            text: 'EMG Activation (%)'
                        }
                    }
                }
            }
        });
    }
    
    detectGaitEvents(data) {
        // Automatic gait event detection
        // This would use force plate data or kinematic patterns
        
        // Simplified example using vertical position
        const threshold = 0.5;
        this.heelStrikes = [];
        this.toeOffs = [];
        
        // Detect events based on patterns in data
        // Implementation depends on available sensors
        
        // Update UI
        this.updateGaitCycles();
    }
    
    updateGaitCycles() {
        // Calculate gait cycles from heel strikes
        this.gaitCycles = [];
        
        for (let i = 0; i < this.heelStrikes.length - 1; i++) {
            this.gaitCycles.push({
                start: this.heelStrikes[i],
                end: this.heelStrikes[i + 1],
                duration: this.heelStrikes[i + 1] - this.heelStrikes[i],
                stanceEnd: this.toeOffs[i] || this.heelStrikes[i] + 0.6,
                swingStart: this.toeOffs[i] || this.heelStrikes[i] + 0.6
            });
        }
        
        // Update UI
        document.getElementById('total-cycles').textContent = this.gaitCycles.length;
        
        // Calculate parameters
        this.calculateGaitParameters();
    }
    
    calculateGaitParameters() {
        if (this.gaitCycles.length === 0) return;
        
        // Calculate average cycle duration
        const avgCycleDuration = this.gaitCycles.reduce((sum, cycle) => sum + cycle.duration, 0) / this.gaitCycles.length;
        
        // Cadence (steps per minute)
        const cadence = 60 / avgCycleDuration * 2;
        
        // Stance and swing percentages
        const avgStancePercent = this.gaitCycles.reduce((sum, cycle) => {
            const stanceDuration = cycle.stanceEnd - cycle.start;
            return sum + (stanceDuration / cycle.duration) * 100;
        }, 0) / this.gaitCycles.length;
        
        const avgSwingPercent = 100 - avgStancePercent;
        
        // Update UI
        document.getElementById('cadence').textContent = `${cadence.toFixed(1)} steps/min`;
        document.getElementById('stance-percent').textContent = `${avgStancePercent.toFixed(1)} %`;
        document.getElementById('swing-percent').textContent = `${avgSwingPercent.toFixed(1)} %`;
        
        // Store parameters
        this.gaitParameters = {
            cadence,
            avgCycleDuration,
            stancePercent: avgStancePercent,
            swingPercent: avgSwingPercent
        };
    }
    
    updateTime(time) {
        this.currentTime = time;
        
        // Find current gait cycle
        for (let i = 0; i < this.gaitCycles.length; i++) {
            if (time >= this.gaitCycles[i].start && time < this.gaitCycles[i].end) {
                this.currentCycle = i;
                break;
            }
        }
        
        // Update current cycle display
        document.getElementById('current-cycle').textContent = this.currentCycle + 1;
        
        // Determine gait phase
        const phase = this.determineGaitPhase(time);
        document.getElementById('gait-phase').textContent = phase;
        
        // Update charts with time indicator
        this.updateChartsTimeIndicator(time);
    }
    
    determineGaitPhase(time) {
        if (this.gaitCycles.length === 0) return '-';
        
        const cycle = this.gaitCycles[this.currentCycle];
        if (!cycle) return '-';
        
        const cycleProgress = (time - cycle.start) / cycle.duration;
        
        if (cycleProgress < 0.1) return 'Initial Contact';
        if (cycleProgress < 0.3) return 'Loading Response';
        if (cycleProgress < 0.5) return 'Mid Stance';
        if (cycleProgress < 0.6) return 'Terminal Stance';
        if (cycleProgress < 0.7) return 'Pre-Swing';
        return 'Swing';
    }
    
    updateChartsTimeIndicator(time) {
        // Add time indicators to all charts
        Object.values(this.charts).forEach(chart => {
            if (chart && chart.options && chart.options.plugins) {
                chart.options.plugins.annotation = {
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
                chart.update('none');
            }
        });
    }
    
    updateFromSkeleton(skeletonData) {
        // Update joint angles from skeleton
        if (!skeletonData || !skeletonData.joints) return;
        
        // Extract relevant joint angles
        const hipAngle = skeletonData.joints['Hip']?.angle || 0;
        const kneeAngle = skeletonData.joints['Knee']?.angle || 0;
        const ankleAngle = skeletonData.joints['Ankle']?.angle || 0;
        
        // Update joint angles chart
        if (this.charts.jointAngles) {
            // Add new data point
            this.charts.jointAngles.data.datasets[0].data.push({
                x: skeletonData.time,
                y: hipAngle * 180 / Math.PI
            });
            this.charts.jointAngles.data.datasets[1].data.push({
                x: skeletonData.time,
                y: kneeAngle * 180 / Math.PI
            });
            this.charts.jointAngles.data.datasets[2].data.push({
                x: skeletonData.time,
                y: ankleAngle * 180 / Math.PI
            });
            
            // Limit data points
            const maxPoints = 500;
            this.charts.jointAngles.data.datasets.forEach(dataset => {
                if (dataset.data.length > maxPoints) {
                    dataset.data.shift();
                }
            });
            
            this.charts.jointAngles.update('none');
        }
    }
    
    integrateEMGData(emgData) {
        // Integrate EMG data with gait phases
        if (!emgData || !this.charts.emgGait) return;
        
        // Update EMG-Gait correlation chart
        const muscles = Object.keys(emgData.data || {}).slice(0, 4);
        
        this.charts.emgGait.data.datasets = muscles.map((muscle, index) => ({
            label: muscle,
            data: [10, 20, 30, 40, 30, 20], // Placeholder - would calculate actual activation per phase
            backgroundColor: this.getMuscleColor(index)
        }));
        
        this.charts.emgGait.update();
    }
    
    getMuscleColor(index) {
        const colors = [
            'rgba(255, 99, 132, 0.5)',
            'rgba(54, 162, 235, 0.5)',
            'rgba(255, 206, 86, 0.5)',
            'rgba(75, 192, 192, 0.5)'
        ];
        return colors[index % colors.length];
    }
    
    getCurrentMetrics() {
        return {
            cycle: this.currentCycle,
            phase: this.determineGaitPhase(this.currentTime),
            parameters: this.gaitParameters
        };
    }
    
    loadGaitData(data) {
        if (data.heelStrikes) {
            this.heelStrikes = data.heelStrikes;
        }
        if (data.toeOffs) {
            this.toeOffs = data.toeOffs;
        }
        
        this.updateGaitCycles();
        
        window.dispatchEvent(new CustomEvent('gaitDataLoaded', {
            detail: {
                duration: Math.max(...this.heelStrikes),
                heelStrikes: this.heelStrikes,
                toeOffs: this.toeOffs,
                cycles: this.gaitCycles.length
            }
        }));
        
        console.log('✅ Gait data loaded');
    }
    
    markGaitEvent(type, time) {
        if (type === 'heelStrike') {
            this.heelStrikes.push(time);
            this.heelStrikes.sort((a, b) => a - b);
        } else if (type === 'toeOff') {
            this.toeOffs.push(time);
            this.toeOffs.sort((a, b) => a - b);
        }
        
        this.updateGaitCycles();

        window.dispatchEvent(new CustomEvent('gaitEventDetected', {
            detail: { type, time }
        }));
    }
    
    calculateSymmetry() {
        if (this.gaitCycles.length < 2) return null;
        
        const leftCycles = [];
        const rightCycles = [];
        
        this.gaitCycles.forEach((cycle, index) => {
            if (index % 2 === 0) {
                leftCycles.push(cycle);
            } else {
                rightCycles.push(cycle);
            }
        });
        
        const avgLeft = leftCycles.reduce((sum, c) => sum + c.duration, 0) / leftCycles.length;
        const avgRight = rightCycles.reduce((sum, c) => sum + c.duration, 0) / rightCycles.length;
        
        const symmetryIndex = 100 * (1 - Math.abs(avgLeft - avgRight) / Math.max(avgLeft, avgRight));
        
        return {
            leftAvg: avgLeft,
            rightAvg: avgRight,
            symmetryIndex: symmetryIndex
        };
    }
    
    exportReport() {
        const report = {
            timestamp: new Date().toISOString(),
            totalCycles: this.gaitCycles.length,
            parameters: this.gaitParameters,
            symmetry: this.calculateSymmetry(),
            events: {
                heelStrikes: this.heelStrikes,
                toeOffs: this.toeOffs
            },
            phases: this.gaitCycles.map((cycle, index) => ({
                cycleNumber: index + 1,
                duration: cycle.duration,
                stancePercent: ((cycle.stanceEnd - cycle.start) / cycle.duration * 100).toFixed(1),
                swingPercent: ((cycle.end - cycle.swingStart) / cycle.duration * 100).toFixed(1)
            }))
        };
        
        //JSON
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `gait_report_${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        
        console.log('✅ Gait report exported');
    }
}

// Export for use
window.EnhancedGaitAnalysis = EnhancedGaitAnalysis;