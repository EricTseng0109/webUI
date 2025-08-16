/**
 * Enhanced Main Application Controller with Gait Analysis Integration
 * Biomedical Motion Analysis System with Advanced Component Management
 */
class BiomechanicalApp {
    constructor() {
        this.components = {};
        this.currentTime = 0;
        this.totalDuration = 0;
        this.isPlaying = false;
        this.animationFrame = null;
        this.playbackSpeed = 1.0;
        this.systemState = 'initializing';
        
        // Enhanced features with Gait Analysis
        this.componentLoadOrder = ['emgUploader', 'mocapUploader', 'gaitAnalysis', 'skeletalViewer', 'ceinmsResults', 'mainControl'];
        this.componentStatus = {};
        this.eventListeners = new Map();
        this.performanceMetrics = {
            frameRate: 0,
            memoryUsage: 0,
            lastUpdate: Date.now()
        };
        
        // Gait Analysis specific configuration
        this.gaitAnalysisConfig = {
            apiBaseUrl: 'http://localhost:5001',
            enableRealTimeSync: true,
            autoDetectEvents: true,
            defaultThresholds: {
                heelStrike: 0.5,
                toeOff: 0.3,
                minCycleDuration: 0.8
            }
        };
        
        this.init();
    }

    async init() {
        console.log('🚀 Initializing Enhanced Biomedical Motion Analysis System with Gait Analysis...');
        
        try {
            this.updateSystemStatus('Initializing');
            
            // Setup core event listeners
            this.setupEventListeners();
            
            // Initialize components in order
            await this.initializeComponents();
            
            // Setup inter-component communication
            this.setupComponentCommunication();
            
            // 🔥 NEW: Setup Gait Analysis specific communication
            this.setupGaitAnalysisCommunication();
            
            // Start performance monitoring
            this.startPerformanceMonitoring();
            
            this.updateSystemStatus('Ready');
            this.systemState = 'ready';
            
            console.log('✅ Enhanced system with Gait Analysis initialized successfully');
            
            // Dispatch system ready event
            this.dispatchEvent('systemReady', {
                components: Object.keys(this.components),
                gaitAnalysisEnabled: !!this.components.gaitAnalysis,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error('❌ System initialization failed:', error);
            this.updateSystemStatus('Error');
            this.systemState = 'error';
            this.showError('System initialization failed: ' + error.message);
        }
    }

    setupEventListeners() {
        // Enhanced event listener management
        this.addEventListener('modelLoaded', (event) => {
            this.totalDuration = event.detail.duration;
            this.updateDurationDisplay();
            console.log(`📊 Model loaded with duration: ${this.totalDuration}s`);
            
            // 🔥 NEW: Notify gait analysis of duration change
            if (this.components.gaitAnalysis) {
                this.components.gaitAnalysis.setAnalysisDuration(this.totalDuration);
            }
        });

        this.addEventListener('dataProcessed', (event) => {
            this.handleDataProcessed(event.detail);
        });

        this.addEventListener('timeUpdate', (event) => {
            this.currentTime = event.detail.time;
            this.syncAllComponents();
        });

        // Component-specific events
        this.addEventListener('emgDataLoaded', (event) => {
            this.handleEMGDataLoaded(event.detail);
        });

        this.addEventListener('processingComplete', (event) => {
            this.handleProcessingComplete(event.detail);
        });

        this.addEventListener('componentError', (event) => {
            this.handleComponentError(event.detail);
        });

        // 🔥 NEW: Gait Analysis specific events
        this.addEventListener('gaitDataLoaded', (event) => {
            this.handleGaitDataLoaded(event.detail);
        });

        this.addEventListener('gaitEventDetected', (event) => {
            this.handleGaitEventDetected(event.detail);
        });

        this.addEventListener('gaitParametersCalculated', (event) => {
            this.handleGaitParametersCalculated(event.detail);
        });

        // System events
        this.addEventListener('performanceWarning', (event) => {
            this.handlePerformanceWarning(event.detail);
        });

        // Cleanup on page unload
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }

    // Enhanced event management
    addEventListener(eventName, handler) {
        if (!this.eventListeners.has(eventName)) {
            this.eventListeners.set(eventName, []);
        }
        this.eventListeners.get(eventName).push(handler);
        window.addEventListener(eventName, handler);
    }

    removeEventListener(eventName, handler) {
        const handlers = this.eventListeners.get(eventName);
        if (handlers) {
            const index = handlers.indexOf(handler);
            if (index > -1) {
                handlers.splice(index, 1);
                window.removeEventListener(eventName, handler);
            }
        }
    }

    dispatchEvent(eventName, detail) {
        const event = new CustomEvent(eventName, { detail });
        window.dispatchEvent(event);
    }

    async initializeComponents() {
        console.log('📦 Initializing components in order...');
        
        // Initialize component containers
        this.components = {
            emgUploader: null,          
            mocapUploader: null,        
            processingController: null, 
            videoGenerator: null,       
            gaitAnalysis: null,         // 🔥 NEW: Gait Analysis Component
            skeletalViewer: window.skeletalViewer, // Already initialized
            filteredEMG: null,         
            ceinmsResults: null,       
            mainControl: null          
        };

        // Initialize components in order with error handling
        for (const componentName of this.componentLoadOrder) {
            try {
                await this.initializeComponent(componentName);
            } catch (error) {
                console.error(`❌ Failed to initialize ${componentName}:`, error);
                this.componentStatus[componentName] = 'error';
            }
        }

        console.log('📦 Component initialization completed');
    }

    async initializeComponent(componentName) {
        console.log(`⚙️ Initializing ${componentName}...`);
        
        switch (componentName) {
            case 'emgUploader':
                await this.initializeEMGUploader();
                break;
            case 'mocapUploader':
                await this.initializeMOCAPUploader();
                break;
            case 'gaitAnalysis':
                await this.initializeGaitAnalysis(); // 🔥 NEW
                break;
            case 'skeletalViewer':
                await this.initializeSkeletalViewer();
                break;
            case 'ceinmsResults':
                await this.initializeCEINMSResults();
                break;
            case 'mainControl':
                await this.initializeMainControl();
                break;
            default:
                console.warn(`⚠️ Unknown component: ${componentName}`);
        }
    }

    // 🔥 NEW: Initialize Gait Analysis Component
    async initializeGaitAnalysis() {
        try {
            const container = document.getElementById('gait-analysis-content');
            if (!container) {
                throw new Error('Gait analysis container not found');
            }

            if (typeof GaitAnalysisDisplay !== 'undefined') {
                this.components.gaitAnalysis = new GaitAnalysisDisplay('gait-analysis-content');
                
                // Configure API endpoints
                this.components.gaitAnalysis.apiEndpoints = {
                    scone: `${this.gaitAnalysisConfig.apiBaseUrl}/api/scone/gait-analysis`,
                    opengym: `${this.gaitAnalysisConfig.apiBaseUrl}/api/opengym/gait-data`,
                    mocap: `${this.gaitAnalysisConfig.apiBaseUrl}/api/mocap/gait-data`,
                    processing: `${this.gaitAnalysisConfig.apiBaseUrl}/api/gait/process`
                };
                
                this.componentStatus.gaitAnalysis = 'ready';
                this.updateComponentStatus('gait-status', 'Ready');
                
                // Setup Gait Analysis specific event handlers
                this.setupGaitAnalysisEventHandlers();
                
                console.log('✅ Gait Analysis Display initialized successfully');
            } else {
                throw new Error('GaitAnalysisDisplay class not found');
            }
            
        } catch (error) {
            console.error('❌ Failed to initialize Gait Analysis Display:', error);
            this.componentStatus.gaitAnalysis = 'error';
            this.updateComponentStatus('gait-status', 'Error: ' + error.message);
            throw error;
        }
    }

    // 🔥 NEW: Setup Gait Analysis Event Handlers
    setupGaitAnalysisEventHandlers() {
        if (!this.components.gaitAnalysis) return;

        const gaitContainer = document.getElementById('gait-analysis-content');
        if (gaitContainer) {
            // Listen for gait data loaded
            gaitContainer.addEventListener('gaitDataLoaded', (event) => {
                this.handleGaitDataLoaded(event.detail);
            });

            // Listen for gait events detected
            gaitContainer.addEventListener('gaitEventDetected', (event) => {
                this.handleGaitEventDetected(event.detail);
            });

            // Listen for gait parameters calculated
            gaitContainer.addEventListener('gaitParametersCalculated', (event) => {
                this.handleGaitParametersCalculated(event.detail);
            });

            // Listen for gait processing complete
            gaitContainer.addEventListener('gaitProcessingComplete', (event) => {
                this.handleGaitProcessingComplete(event.detail);
            });

            // Listen for gait analysis errors
            gaitContainer.addEventListener('gaitError', (event) => {
                this.handleComponentError({
                    component: 'gaitAnalysis',
                    error: event.detail.error
                });
            });
        }
    }

    // Enhanced EMG uploader initialization
    async initializeEMGUploader() {
        try {
            const container = document.getElementById('emg-uploader-content');
            if (!container) {
                throw new Error('EMG container not found');
            }

            // Try to use enhanced version first, fallback to basic version
            let EMGClass = null;
            if (typeof EMGUploaderExtended !== 'undefined') {
                EMGClass = EMGUploaderExtended;
                console.log('✅ Using Enhanced EMG Uploader');
            } else if (typeof EMGUploader !== 'undefined') {
                EMGClass = EMGUploader;
                console.log('⚠️ Using Basic EMG Uploader (Enhanced version not available)');
            } else {
                throw new Error('EMGUploader class not found');
            }

            this.components.emgUploader = new EMGClass('emg-uploader-content');
            this.componentStatus.emgUploader = 'ready';
            this.updateComponentStatus('emg-status', 'Ready');
            
            // Setup EMG-specific event handlers
            this.setupEMGEventHandlers();
            
            console.log('✅ EMG Uploader initialized successfully');
            
        } catch (error) {
            console.error('❌ Failed to initialize EMG Uploader:', error);
            this.componentStatus.emgUploader = 'error';
            this.updateComponentStatus('emg-status', 'Error: ' + error.message);
            throw error;
        }
    }

    setupEMGEventHandlers() {
        if (!this.components.emgUploader) return;

        // Listen for EMG data events
        const emgContainer = document.getElementById('emg-uploader-content');
        if (emgContainer) {
            emgContainer.addEventListener('emgDataLoaded', (event) => {
                this.handleEMGDataLoaded(event.detail);
            });

            emgContainer.addEventListener('emgProcessingComplete', (event) => {
                this.handleEMGProcessingComplete(event.detail);
            });

            emgContainer.addEventListener('emgError', (event) => {
                this.handleComponentError({
                    component: 'emgUploader',
                    error: event.detail.error
                });
            });
        }
    }

    async initializeMOCAPUploader() {
        try {
            if (typeof MOCAPUploader !== 'undefined') {
                this.components.mocapUploader = new MOCAPUploader('mocap-uploader-content');
                this.componentStatus.mocapUploader = 'ready';
                this.updateComponentStatus('mocap-status', 'Ready');
                console.log('✅ MOCAP Uploader initialized');
            } else {
                console.warn('⚠️ MOCAPUploader class not found');
                this.componentStatus.mocapUploader = 'unavailable';
                this.updateComponentStatus('mocap-status', 'Unavailable');
            }
        } catch (error) {
            console.error('❌ Failed to initialize MOCAP Uploader:', error);
            this.componentStatus.mocapUploader = 'error';
            this.updateComponentStatus('mocap-status', 'Error');
        }
    }

    async initializeSkeletalViewer() {
        try {
            // SkeletalViewer is already initialized globally
            if (window.skeletalViewer) {
                this.components.skeletalViewer = window.skeletalViewer;
                this.componentStatus.skeletalViewer = 'ready';
                console.log('✅ Skeletal Viewer connected');
            } else {
                console.warn('⚠️ Skeletal Viewer not found');
                this.componentStatus.skeletalViewer = 'unavailable';
            }
        } catch (error) {
            console.error('❌ Failed to connect Skeletal Viewer:', error);
            this.componentStatus.skeletalViewer = 'error';
        }
    }

    async initializeCEINMSResults() {
        try {
            if (typeof CEINMSResultsDisplay !== 'undefined') {
                this.components.ceinmsResults = new CEINMSResultsDisplay('ceinms-results-content');
                this.componentStatus.ceinmsResults = 'ready';
                this.updateComponentStatus('ceinms-status', 'Ready');
                console.log('✅ CEINMS Results initialized');
            } else {
                console.warn('⚠️ CEINMSResultsDisplay class not found');
                this.componentStatus.ceinmsResults = 'unavailable';
                this.updateComponentStatus('ceinms-status', 'Unavailable');
            }
        } catch (error) {
            console.error('❌ Failed to initialize CEINMS Results:', error);
            this.componentStatus.ceinmsResults = 'error';
            this.updateComponentStatus('ceinms-status', 'Error');
        }
    }

    async initializeMainControl() {
        try {
            if (typeof MainControlPanel !== 'undefined') {
                this.components.mainControl = new MainControlPanel('main-control-content');
                this.componentStatus.mainControl = 'ready';
                console.log('✅ Main Control Panel initialized');
            } else {
                console.warn('⚠️ MainControlPanel class not found');
                this.componentStatus.mainControl = 'unavailable';
            }
        } catch (error) {
            console.error('❌ Failed to initialize Main Control Panel:', error);
            this.componentStatus.mainControl = 'error';
        }
    }

    setupComponentCommunication() {
        // Enhanced inter-component communication
        this.setupTimelineSynchronization();
        this.setupDataSynchronization();
        this.setupProcessingSynchronization();
    }

    // 🔥 NEW: Setup Gait Analysis Communication
    setupGaitAnalysisCommunication() {
        // EMG to Gait Analysis data sharing
        this.addEventListener('emgDataLoaded', (event) => {
            if (this.components.gaitAnalysis && this.gaitAnalysisConfig.enableRealTimeSync) {
                // Use EMG data to enhance gait event detection
                this.components.gaitAnalysis.integrateEMGData(event.detail.data);
            }
        });

        // MOCAP to Gait Analysis data sharing  
        this.addEventListener('mocapDataProcessed', (event) => {
            if (this.components.gaitAnalysis) {
                // Load MOCAP processed gait data
                this.components.gaitAnalysis.loadMOCAPGaitData(event.detail.gaitData);
            }
        });

        // Gait Analysis to 3D Model synchronization
        this.addEventListener('gaitEventDetected', (event) => {
            if (this.components.skeletalViewer) {
                // Highlight gait events in 3D model
                this.components.skeletalViewer.highlightGaitEvent(event.detail);
            }
        });

        // Gait Analysis to Timeline synchronization
        this.addEventListener('gaitParametersCalculated', (event) => {
            // Update timeline with gait cycle information
            this.updateTimelineWithGaitCycles(event.detail.gaitCycles);
        });
    }

    setupTimelineSynchronization() {
        // Sync all components with timeline
        this.addEventListener('playbackStateChanged', (event) => {
            const { isPlaying, time, speed } = event.detail;
            
            Object.values(this.components).forEach(component => {
                if (component && typeof component.setPlaybackState === 'function') {
                    component.setPlaybackState(isPlaying, time, speed);
                }
            });
        });
    }

    setupDataSynchronization() {
        // Sync data between components
        this.addEventListener('dataLoaded', (event) => {
            const { type, data, metadata } = event.detail;
            
            // Broadcast to relevant components
            Object.values(this.components).forEach(component => {
                if (component && typeof component.onDataUpdate === 'function') {
                    component.onDataUpdate(type, data, metadata);
                }
            });
        });
    }

    setupProcessingSynchronization() {
        // Coordinate processing across components
        this.addEventListener('processingRequest', (event) => {
            this.handleProcessingRequest(event.detail);
        });
    }

    // 🔥 NEW: Gait Analysis Event Handlers
    handleGaitDataLoaded(detail) {
        console.log('🚶‍♂️ Gait data loaded:', detail);
        
        // Update system duration if gait data is longer
        if (detail.duration > this.totalDuration) {
            this.totalDuration = detail.duration;
            this.updateDurationDisplay();
        }
        
        // Update component status
        this.updateComponentStatus('gait-status', 'Data Loaded');
        
        // Notify other components
        this.dispatchEvent('dataLoaded', {
            type: 'gait',
            data: detail.data,
            metadata: detail.metadata
        });
    }

    handleGaitEventDetected(detail) {
        console.log('👣 Gait event detected:', detail);
        
        // Add visual markers to timeline or 3D model
        if (detail.eventType && detail.timestamp) {
            this.addGaitEventMarker(detail);
        }
    }

    handleGaitParametersCalculated(detail) {
        console.log('📊 Gait parameters calculated:', detail);
        
        // Update system with gait analysis results
        this.updateSystemWithGaitParameters(detail.parameters);
    }

    handleGaitProcessingComplete(detail) {
        console.log('✅ Gait processing complete:', detail);
        
        this.updateComponentStatus('gait-status', 'Analysis Complete');
        
        // Dispatch processing complete event
        this.dispatchEvent('processingComplete', {
            type: 'gait',
            results: detail
        });
    }

    // Enhanced component status management
    updateComponentStatus(statusElementId, status) {
        const statusElement = document.getElementById(statusElementId);
        if (statusElement) {
            statusElement.textContent = status;
            
            // Enhanced status styling
            statusElement.className = 'section-status';
            
            // Add specific status classes
            if (status.includes('Error') || status.includes('Failed')) {
                statusElement.classList.add('status-error');
            } else if (status.includes('Processing') || status.includes('Loading') || status.includes('Analyzing')) {
                statusElement.classList.add('status-processing');
            } else if (status === 'Ready' || status.includes('Success') || status.includes('Complete') || status === 'Data Loaded') {
                statusElement.classList.add('status-ready');
            } else if (status.includes('Warning') || status.includes('Unavailable')) {
                statusElement.classList.add('status-warning');
            }
        }
    }

    // Event handlers
    handleEMGDataLoaded(detail) {
        console.log('📊 EMG data loaded:', detail);
        
        // Update system duration if EMG data is longer
        if (detail.duration > this.totalDuration) {
            this.totalDuration = detail.duration;
            this.updateDurationDisplay();
        }
        
        // 🔥 NEW: Share EMG data with Gait Analysis for enhanced detection
        if (this.components.gaitAnalysis && this.gaitAnalysisConfig.enableRealTimeSync) {
            this.components.gaitAnalysis.integrateEMGData(detail.data);
        }
        
        // Notify other components
        this.dispatchEvent('dataLoaded', {
            type: 'emg',
            data: detail.data,
            metadata: detail.metadata
        });
    }

    handleEMGProcessingComplete(detail) {
        console.log('✅ EMG processing complete:', detail);
        
        // Update filtered EMG display if available
        if (this.components.filteredEMG) {
            this.components.filteredEMG.updateData(detail.processedData);
        }
        
        // Dispatch processing complete event
        this.dispatchEvent('processingComplete', {
            type: 'emg',
            results: detail
        });
    }

    handleDataProcessed(detail) {
        console.log('📊 Data processed:', detail);
        
        // Update relevant displays based on data type
        switch (detail.type) {
            case 'emg':
                this.handleEMGDataProcessed(detail);
                break;
            case 'mocap':
                this.handleMOCAPDataProcessed(detail);
                break;
            case 'gait':
                this.handleGaitDataProcessed(detail);
                break;
            case 'ceinms':
                this.handleCEINMSDataProcessed(detail);
                break;
        }
    }

    handleEMGDataProcessed(detail) {
        if (this.components.filteredEMG) {
            this.components.filteredEMG.updateData(detail.data);
        }
    }

    handleMOCAPDataProcessed(detail) {
        if (this.components.skeletalViewer && detail.modelPath) {
            this.components.skeletalViewer.loadNewGLTF(detail.modelPath);
        }
        
        // 🔥 NEW: Pass MOCAP gait data to gait analysis
        if (this.components.gaitAnalysis && detail.gaitData) {
            this.components.gaitAnalysis.loadMOCAPGaitData(detail.gaitData);
        }
    }

    handleGaitDataProcessed(detail) {
        if (this.components.gaitAnalysis) {
            this.components.gaitAnalysis.updateAnalysisResults(detail.data);
        }
    }

    handleCEINMSDataProcessed(detail) {
        if (this.components.ceinmsResults) {
            this.components.ceinmsResults.updateData(detail.data);
        }
    }

    handleComponentError(detail) {
        console.error(`❌ Component error in ${detail.component}:`, detail.error);
        
        // Update component status
        this.componentStatus[detail.component] = 'error';
        
        // Show error notification
        this.showError(`Error in ${detail.component}: ${detail.error}`);
        
        // Dispatch error event
        this.dispatchEvent('componentError', detail);
    }

    handleProcessingComplete(detail) {
        console.log('✅ Processing complete:', detail);
        
        // Update system status
        if (detail.type === 'all') {
            this.updateSystemStatus('Processing Complete');
        }
        
        // Update relevant components
        this.updateAllDisplays(detail.results);
    }

    handleProcessingRequest(detail) {
        console.log('🔄 Processing request:', detail);
        
        // Start processing workflow
        this.processData(detail.emgData, detail.mocapData, detail.gaitData, detail.options);
    }

    // Enhanced data processing workflow with Gait Analysis
    async processData(emgData, mocapData, gaitData, options = {}) {
        try {
            this.updateSystemStatus('Processing');
            this.showLoadingOverlay('Processing biomedical data...');

            const results = {};

            // Step 1: Preprocess EMG data
            if (emgData) {
                this.updateLoadingMessage('Processing EMG signals...');
                this.updateProgress(15);
                results.emg = await this.processEMGData(emgData, options);
            }

            // Step 2: Process MOCAP data  
            if (mocapData) {
                this.updateLoadingMessage('Processing motion capture data...');
                this.updateProgress(30);
                results.mocap = await this.processMOCAPData(mocapData, options);
            }

            // Step 3: 🔥 NEW: Process Gait Analysis
            if (gaitData || results.mocap) {
                this.updateLoadingMessage('Analyzing gait patterns...');
                this.updateProgress(45);
                results.gait = await this.processGaitAnalysis(gaitData || results.mocap, options);
            }

            // Step 4: Generate 3D model
            if (results.mocap) {
                this.updateLoadingMessage('Generating 3D skeletal model...');
                this.updateProgress(60);
                results.model = await this.generateSkeletalModel(results.mocap);
            }

            // Step 5: Execute CEINMS analysis
            if (results.emg && results.model) {
                this.updateLoadingMessage('Running CEINMS muscle analysis...');
                this.updateProgress(80);
                results.ceinms = await this.executeCEINMS(results.emg, results.model);
            }

            // Step 6: Update all displays
            this.updateLoadingMessage('Updating displays...');
            this.updateProgress(100);
            await this.updateAllDisplays(results);

            this.hideLoadingOverlay();
            this.updateSystemStatus('Processing Complete');
            
            console.log('✅ Data processing completed successfully');
            
            // Dispatch processing complete event
            this.dispatchEvent('processingComplete', {
                type: 'all',
                results: results
            });
            
        } catch (error) {
            console.error('❌ Data processing failed:', error);
            this.hideLoadingOverlay();
            this.updateSystemStatus('Processing Error');
            this.showError('Data processing failed: ' + error.message);
            
            // Dispatch error event
            this.dispatchEvent('processingError', {
                error: error.message,
                timestamp: new Date().toISOString()
            });
        }
    }

    // 🔥 NEW: Gait Analysis Processing
    async processGaitAnalysis(gaitData, options) {
        try {
            if (this.components.gaitAnalysis && typeof this.components.gaitAnalysis.processGaitData === 'function') {
                return await this.components.gaitAnalysis.processGaitData(gaitData, options);
            }
            
            // Fallback to mock processing
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        events: this.generateMockGaitEvents(),
                        parameters: this.generateMockGaitParameters(),
                        cycles: this.generateMockGaitCycles(),
                        duration: 10
                    });
                }, 1000);
            });
        } catch (error) {
            console.error('❌ Gait analysis processing failed:', error);
            throw error;
        }
    }

    // Performance monitoring
    startPerformanceMonitoring() {
        const monitor = () => {
            // Update frame rate
            const now = Date.now();
            const deltaTime = now - this.performanceMetrics.lastUpdate;
            this.performanceMetrics.frameRate = 1000 / deltaTime;
            this.performanceMetrics.lastUpdate = now;
            
            // Update memory usage (if available)
            if (performance.memory) {
                this.performanceMetrics.memoryUsage = performance.memory.usedJSHeapSize / 1048576; // MB
            }
            
            // Check for performance issues
            if (this.performanceMetrics.frameRate < 30 && this.isPlaying) {
                this.dispatchEvent('performanceWarning', {
                    type: 'lowFrameRate',
                    frameRate: this.performanceMetrics.frameRate
                });
            }
            
            if (this.performanceMetrics.memoryUsage > 500) { // 500MB
                this.dispatchEvent('performanceWarning', {
                    type: 'highMemoryUsage',
                    memoryUsage: this.performanceMetrics.memoryUsage
                });
            }
        };
        
        // Monitor every 5 seconds
        setInterval(monitor, 5000);
    }

    handlePerformanceWarning(detail) {
        console.warn('⚠️ Performance warning:', detail);
        
        // Take appropriate action based on warning type
        switch (detail.type) {
            case 'lowFrameRate':
                // Reduce update frequency or quality
                this.optimizeForPerformance();
                break;
            case 'highMemoryUsage':
                // Trigger garbage collection or data cleanup
                this.cleanupMemory();
                break;
        }
    }

    optimizeForPerformance() {
        // Reduce chart update frequency
        Object.values(this.components).forEach(component => {
            if (component && typeof component.optimizePerformance === 'function') {
                component.optimizePerformance();
            }
        });
    }

    cleanupMemory() {
        // Trigger memory cleanup in components
        Object.values(this.components).forEach(component => {
            if (component && typeof component.cleanupMemory === 'function') {
                component.cleanupMemory();
            }
        });
    }

    // Individual processing methods (enhanced with better error handling)
    async processEMGData(emgData, options) {
        try {
            // If EMG component is available, use its processing
            if (this.components.emgUploader && typeof this.components.emgUploader.processEMGData === 'function') {
                return await this.components.emgUploader.processEMGData();
            }
            
            // Fallback to mock processing
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        filteredSignals: this.generateMockEMGData(),
                        channels: ['biceps', 'triceps', 'quadriceps', 'hamstring'],
                        duration: 10
                    });
                }, 1000);
            });
        } catch (error) {
            console.error('❌ EMG processing failed:', error);
            throw error;
        }
    }

    async processMOCAPData(mocapData, options) {
        try {
            // If MOCAP component is available, use its processing
            if (this.components.mocapUploader && typeof this.components.mocapUploader.processMOCAPData === 'function') {
                return await this.components.mocapUploader.processMOCAPData();
            }
            
            // Fallback to mock processing
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        kinematics: this.generateMockKinematicsData(),
                        gaitData: this.generateMockGaitDataForMOCAP(), // 🔥 NEW: Include gait data
                        modelPath: null,
                        duration: 10
                    });
                }, 1000);
            });
        } catch (error) {
            console.error('❌ MOCAP processing failed:', error);
            throw error;
        }
    }

    async generateSkeletalModel(mocapResults) {
        try {
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        gltfPath: null, // Will be set when real conversion is implemented
                        modelData: null
                    });
                }, 500);
            });
        } catch (error) {
            console.error('❌ Skeletal model generation failed:', error);
            throw error;
        }
    }

    async executeCEINMS(emgResults, modelResults) {
        try {
            return new Promise((resolve) => {
                setTimeout(() => {
                    resolve({
                        muscleForces: this.generateMockMuscleForces(),
                        activations: this.generateMockMuscleActivations()
                    });
                }, 1200);
            });
        } catch (error) {
            console.error('❌ CEINMS execution failed:', error);
            throw error;
        }
    }

    // Enhanced display update methods
    async updateAllDisplays(results) {
        try {
            const updatePromises = [];

            // Update EMG display
            if (this.components.filteredEMG && results.emg) {
                updatePromises.push(this.updateEMGDisplay(results.emg));
            }

            // 🔥 NEW: Update gait analysis display
            if (this.components.gaitAnalysis && results.gait) {
                updatePromises.push(this.updateGaitDisplay(results.gait));
            }

            // Update CEINMS display
            if (this.components.ceinmsResults && results.ceinms) {
                updatePromises.push(this.updateCEINMSDisplay(results.ceinms));
            }

            // Load 3D model if available
            if (this.components.skeletalViewer && results.model && results.model.gltfPath) {
                updatePromises.push(this.updateSkeletalModel(results.model.gltfPath));
            }

            // Wait for all updates to complete
            await Promise.all(updatePromises);

            // Update timeline duration
            this.totalDuration = Math.max(
                results.emg?.duration || 0,
                results.mocap?.duration || 0,
                results.gait?.duration || 0 // 🔥 NEW: Include gait duration
            );
            this.updateDurationDisplay();

            console.log('✅ All displays updated successfully');
            
        } catch (error) {
            console.error('❌ Failed to update displays:', error);
            throw error;
        }
    }

    async updateEMGDisplay(emgData) {
        if (this.components.filteredEMG && typeof this.components.filteredEMG.updateData === 'function') {
            await this.components.filteredEMG.updateData(emgData);
        }
    }

    // 🔥 NEW: Update Gait Display
    async updateGaitDisplay(gaitData) {
        if (this.components.gaitAnalysis && typeof this.components.gaitAnalysis.updateData === 'function') {
            await this.components.gaitAnalysis.updateData(gaitData);
        }
    }

    async updateCEINMSDisplay(ceinmsData) {
        if (this.components.ceinmsResults && typeof this.components.ceinmsResults.updateData === 'function') {
            await this.components.ceinmsResults.updateData(ceinmsData);
        }
    }

    async updateSkeletalModel(gltfPath) {
        if (this.components.skeletalViewer && typeof this.components.skeletalViewer.loadNewGLTF === 'function') {
            await this.components.skeletalViewer.loadNewGLTF(gltfPath);
        }
    }

    // Enhanced animation and timeline control
    play() {
        if (this.isPlaying) return;
        
        this.isPlaying = true;
        this.startAnimation();
        this.broadcastPlayState(true);
        
        // Dispatch playback state event
        this.dispatchEvent('playbackStateChanged', {
            isPlaying: true,
            time: this.currentTime,
            speed: this.playbackSpeed
        });
    }

    pause() {
        if (!this.isPlaying) return;
        
        this.isPlaying = false;
        this.stopAnimation();
        this.broadcastPlayState(false);
        
        // Dispatch playback state event
        this.dispatchEvent('playbackStateChanged', {
            isPlaying: false,
            time: this.currentTime,
            speed: this.playbackSpeed
        });
    }

    setTime(time) {
        this.currentTime = Math.max(0, Math.min(time, this.totalDuration));
        this.syncAllComponents();
        this.updateTimeDisplay();
        
        // Dispatch time update event
        this.dispatchEvent('timeUpdate', {
            time: this.currentTime,
            progress: this.totalDuration > 0 ? this.currentTime / this.totalDuration : 0
        });
    }

    setPlaybackSpeed(speed) {
        this.playbackSpeed = speed;
        
        // Dispatch speed change event
        this.dispatchEvent('playbackSpeedChanged', {
            speed: this.playbackSpeed
        });
    }

    startAnimation() {
        const animate = () => {
            if (!this.isPlaying) return;
            
            this.currentTime += (1/60) * this.playbackSpeed; // 60fps
            
            if (this.currentTime >= this.totalDuration) {
                this.currentTime = this.totalDuration;
                this.pause();
                return;
            }
            
            this.syncAllComponents();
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

    syncAllComponents() {
        const progress = this.totalDuration > 0 ? this.currentTime / this.totalDuration : 0;
        
        // Sync 3D viewer
        if (this.components.skeletalViewer && typeof this.components.skeletalViewer.updateAnimationProgress === 'function') {
            this.components.skeletalViewer.updateAnimationProgress(progress);
        }
        
        // 🔥 NEW: Sync Gait Analysis
        if (this.components.gaitAnalysis && typeof this.components.gaitAnalysis.updateTime === 'function') {
            this.components.gaitAnalysis.updateTime(this.currentTime);
        }
        
        // Sync other time-based components
        Object.values(this.components).forEach(component => {
            if (component && typeof component.updateTime === 'function') {
                component.updateTime(this.currentTime);
            }
        });
    }

    broadcastPlayState(isPlaying) {
        // Update 3D viewer animation state
        if (this.components.skeletalViewer) {
            if (isPlaying && typeof this.components.skeletalViewer.startAnimation === 'function') {
                this.components.skeletalViewer.startAnimation();
            } else if (!isPlaying && typeof this.components.skeletalViewer.stopAnimation === 'function') {
                this.components.skeletalViewer.stopAnimation();
            }
        }

        // Broadcast to other components
        Object.values(this.components).forEach(component => {
            if (component && typeof component.setPlaybackState === 'function') {
                component.setPlaybackState(isPlaying);
            }
        });
    }

    // Enhanced UI update methods
    updateSystemStatus(status) {
        const systemStatus = document.getElementById('system-status');
        if (systemStatus) {
            systemStatus.textContent = `● ${status}`;
            systemStatus.className = `status-indicator ${status.toLowerCase().replace(/\s+/g, '-')}`;
        }
        
        // Update browser title
        document.title = `Biomedical Analysis System - ${status}`;
    }

    updateTimeDisplay() {
        const currentTimeEl = document.getElementById('current-time');
        const totalDurationEl = document.getElementById('total-duration');
        
        if (currentTimeEl) {
            currentTimeEl.textContent = this.formatTime(this.currentTime);
        }
        if (totalDurationEl) {
            totalDurationEl.textContent = this.formatTime(this.totalDuration);
        }
    }

    updateDurationDisplay() {
        this.updateTimeDisplay();
    }

    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = (seconds % 60).toFixed(2);
        return `${mins}:${secs.padStart(5, '0')}`;
    }

    // Enhanced loading overlay methods
    showLoadingOverlay(message = 'Processing...') {
        const overlay = document.getElementById('loading-overlay');
        const messageEl = document.getElementById('loading-message');
        
        if (overlay) {
            overlay.style.display = 'flex';
            if (messageEl) messageEl.textContent = message;
        }
    }

    updateLoadingMessage(message) {
        const messageEl = document.getElementById('loading-message');
        if (messageEl) messageEl.textContent = message;
    }

    updateProgress(percentage) {
        const progressFill = document.getElementById('progress-fill');
        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }
    }

    hideLoadingOverlay() {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
        this.updateProgress(0);
    }

    showError(message) {
        // Enhanced error display
        console.error('🚨 System Error:', message);
        
        // Create toast notification
        this.showToast('error', 'System Error', message);
        
        // Fallback to alert if toast fails
        setTimeout(() => {
            if (!document.querySelector('.toast-notification')) {
                alert('Error: ' + message);
            }
        }, 100);
    }

    showToast(type, title, message, duration = 5000) {
        // Create toast notification element
        const toast = document.createElement('div');
        toast.className = `toast-notification toast-${type}`;
        toast.innerHTML = `
            <div class="toast-header">
                <strong>${title}</strong>
                <button class="toast-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
            <div class="toast-body">${message}</div>
        `;
        
        // Add to page
        document.body.appendChild(toast);
        
        // Auto-remove after duration
        setTimeout(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, duration);
    }

    // 🔥 NEW: Gait Analysis Utility Methods
    addGaitEventMarker(eventDetail) {
        // Add visual markers for gait events in timeline or 3D view
        console.log('Adding gait event marker:', eventDetail);
        
        // This could add markers to the timeline or highlight events in the 3D model
        if (this.components.skeletalViewer && typeof this.components.skeletalViewer.addEventMarker === 'function') {
            this.components.skeletalViewer.addEventMarker(eventDetail);
        }
    }

    updateSystemWithGaitParameters(parameters) {
        // Update system state with calculated gait parameters
        console.log('Updating system with gait parameters:', parameters);
        
        // This could update the main display with key gait metrics
        // or trigger other system responses based on gait analysis results
    }

    updateTimelineWithGaitCycles(gaitCycles) {
        // Update timeline display with gait cycle information
        console.log('Updating timeline with gait cycles:', gaitCycles);
        
        // This could add cycle markers to the main timeline control
    }

    // Cleanup method
    cleanup() {
        console.log('🧹 Cleaning up system...');
        
        // Stop animation
        this.stopAnimation();
        
        // Dispose all components
        Object.keys(this.components).forEach(componentName => {
            this.disposeComponent(componentName);
        });
        
        // Remove all event listeners
        this.eventListeners.forEach((handlers, eventName) => {
            handlers.forEach(handler => {
                window.removeEventListener(eventName, handler);
            });
        });
        this.eventListeners.clear();
        
        console.log('✅ System cleanup completed');
    }

    // Enhanced component management methods
    loadComponent(componentName, componentClass, containerId, ...args) {
        try {
            // Dispose existing component
            if (this.components[componentName]) {
                this.disposeComponent(componentName);
            }
            
            // Create new component instance
            this.components[componentName] = new componentClass(containerId, ...args);
            this.componentStatus[componentName] = 'ready';
            
            console.log(`✅ ${componentName} component loaded`);
            
            // Dispatch component loaded event
            this.dispatchEvent('componentLoaded', {
                componentName,
                timestamp: new Date().toISOString()
            });
            
            return this.components[componentName];
        } catch (error) {
            console.error(`❌ Failed to load ${componentName}:`, error);
            this.componentStatus[componentName] = 'error';
            return null;
        }
    }

    disposeComponent(componentName) {
        const component = this.components[componentName];
        if (component) {
            try {
                // Call dispose method if available
                if (typeof component.dispose === 'function') {
                    component.dispose();
                }
                
                // Remove from components
                delete this.components[componentName];
                delete this.componentStatus[componentName];
                
                console.log(`🗑️ ${componentName} component disposed`);
            } catch (error) {
                console.error(`❌ Error disposing ${componentName}:`, error);
            }
        }
    }

    getComponent(componentName) {
        return this.components[componentName];
    }

    getComponentStatus(componentName) {
        return this.componentStatus[componentName] || 'unknown';
    }

    // Mock data generators (same as before but with enhanced logging)
    generateMockEMGData() {
        console.log('📊 Generating mock EMG data...');
        const timePoints = 1000;
        const channels = 4;
        const data = [];
        
        for (let i = 0; i < timePoints; i++) {
            const time = i / 100; // 100Hz sampling
            const row = [time];
            
            for (let c = 0; c < channels; c++) {
                const signal = Math.sin(time * 2 * Math.PI * (1 + c * 0.5)) * 
                              Math.exp(-time * 0.1) + 
                              Math.random() * 0.1;
                row.push(Math.max(0, signal));
            }
            data.push(row);
        }
        
        return data;
    }

    generateMockKinematicsData() {
        console.log('🦴 Generating mock kinematics data...');
        return {
            hipAngle: Array.from({length: 1000}, (_, i) => Math.sin(i / 100) * 30),
            kneeAngle: Array.from({length: 1000}, (_, i) => Math.cos(i / 100) * 45),
            ankleAngle: Array.from({length: 1000}, (_, i) => Math.sin(i / 150) * 20)
        };
    }

    // 🔥 NEW: Mock Gait Data Generators
    generateMockGaitDataForMOCAP() {
        console.log('🚶‍♂️ Generating mock MOCAP gait data...');
        return {
            groundReactionForces: {
                left: Array.from({length: 1000}, (_, i) => Math.max(0, Math.sin(i / 100 * 2 * Math.PI) * 800 + Math.random() * 50)),
                right: Array.from({length: 1000}, (_, i) => Math.max(0, Math.sin((i / 100 + 0.5) * 2 * Math.PI) * 800 + Math.random() * 50))
            },
            footPosition: {
                left: Array.from({length: 1000}, (_, i) => i * 0.01),
                right: Array.from({length: 1000}, (_, i) => i * 0.01 + 0.3)
            },
            samplingRate: 100
        };
    }

    generateMockGaitEvents() {
        console.log('👣 Generating mock gait events...');
        return {
            leftHeelStrike: [0.5, 1.8, 3.1, 4.4, 5.7],
            rightHeelStrike: [1.15, 2.45, 3.75, 5.05, 6.35],
            leftToeOff: [1.1, 2.4, 3.7, 5.0, 6.3],
            rightToeOff: [0.45, 1.75, 3.05, 4.35, 5.65]
        };
    }

    generateMockGaitCycles() {
        console.log('👟 Generating mock gait cycles...');
        return [
            { start: 0.5, end: 1.8, phase: 'left_cycle', duration: 1.3 },
            { start: 1.15, end: 2.45, phase: 'right_cycle', duration: 1.3 },
            { start: 1.8, end: 3.1, phase: 'left_cycle', duration: 1.3 },
            { start: 2.45, end: 3.75, phase: 'right_cycle', duration: 1.3 }
        ];
    }

    generateMockGaitParameters() {
        console.log('📏 Generating mock gait parameters...');
        return {
            cadence: 115,
            strideLength: 1.35,
            stepWidth: 0.11,
            stancePhasePercent: 62,
            swingPhasePercent: 38,
            gaitVelocity: 1.25,
            symmetryIndex: 92.5
        };
    }

    generateMockMuscleForces() {
        console.log('💪 Generating mock muscle forces...');
        const muscles = ['biceps', 'triceps', 'quadriceps', 'hamstring', 'gastrocnemius', 'tibialis'];
        const forces = {};
        
        muscles.forEach(muscle => {
            forces[muscle] = Array.from({length: 1000}, (_, i) => 
                Math.abs(Math.sin(i / 100 * Math.PI) * (100 + Math.random() * 50))
            );
        });
        
        return forces;
    }

    generateMockMuscleActivations() {
        console.log('⚡ Generating mock muscle activations...');
        const muscles = ['biceps', 'triceps', 'quadriceps', 'hamstring', 'gastrocnemius', 'tibialis'];
        const activations = {};
        
        muscles.forEach(muscle => {
            activations[muscle] = Array.from({length: 1000}, (_, i) => 
                Math.abs(Math.sin(i / 100 * Math.PI + Math.random()) * 0.8)
            );
        });
        
        return activations;
    }

    // Public API methods for external control
    getSystemState() {
        return {
            state: this.systemState,
            components: this.componentStatus,
            currentTime: this.currentTime,
            totalDuration: this.totalDuration,
            isPlaying: this.isPlaying,
            playbackSpeed: this.playbackSpeed,
            performance: this.performanceMetrics,
            gaitAnalysisConfig: this.gaitAnalysisConfig // 🔥 NEW
        };
    }

    exportSystemState() {
        const state = this.getSystemState();
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `biomedical-system-state-${new Date().toISOString().slice(0, 19)}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.biomechanicalApp = new BiomechanicalApp();
    console.log('🎉 Enhanced Biomedical Motion Analysis System with Gait Analysis ready!');
});

// Global API for external access
window.getBiomechanicalApp = () => window.biomechanicalApp;
window.exportSystemState = () => window.biomechanicalApp?.exportSystemState();