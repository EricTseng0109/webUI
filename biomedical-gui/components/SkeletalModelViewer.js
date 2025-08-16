class SkeletalModelViewer {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.mixer = null;
        this.model = null;
        this.animationDuration = 1;
        this.isAnimating = false;
        this.clock = new THREE.Clock();
        this.currentModelPath = null;
        
        this.init();
    }

    init() {
        if (!this.container) {
            console.error(`Container ${this.containerId} not found`);
            return;
        }

        this.setupScene();
        this.setupCamera();
        this.setupRenderer();
        this.setupLights();
        this.setupFloor();
        this.setupControls();
        this.setupHelpers();
        this.setupEventListeners();
        this.animate();
        
        console.log('✅ SkeletalModelViewer initialized');
        this.updateStatus('Ready');
    }

    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xffffff);
    }

    setupCamera() {
        this.camera = new THREE.PerspectiveCamera(
            75, 
            this.container.clientWidth / this.container.clientHeight, 
            0.1, 
            1000
        );
        this.camera.position.set(0, 2, 5);
        this.camera.lookAt(0, 0, 0);
    }

    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.container.appendChild(this.renderer.domElement);
    }

    setupLights() {
        // Hemisphere light
        const hemisphereLight = new THREE.HemisphereLight(0xddeeff, 0xddeeff, 0.5);
        hemisphereLight.position.set(0, 20, 0);
        this.scene.add(hemisphereLight);

        // Directional light
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
        directionalLight.position.set(0, 5, 5);
        directionalLight.castShadow = true;
        directionalLight.shadow.mapSize.width = 2048;
        directionalLight.shadow.mapSize.height = 2048;
        this.scene.add(directionalLight);
    }

    setupFloor() {
        // Create programmatic tile texture (replacement for tile.jpg)
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const context = canvas.getContext('2d');
        
        // Create tile pattern
        context.fillStyle = '#f5f5f5';
        context.fillRect(0, 0, 256, 256);
        context.fillStyle = '#e8e8e8';
        
        const tileSize = 32;
        for (let x = 0; x < 256; x += tileSize) {
            for (let y = 0; y < 256; y += tileSize) {
                if ((x + y) % (tileSize * 2) === 0) {
                    context.fillRect(x, y, tileSize, tileSize);
                }
            }
        }
        
        // Add grid lines
        context.strokeStyle = '#d0d0d0';
        context.lineWidth = 1;
        for (let i = 0; i <= 256; i += tileSize) {
            context.beginPath();
            context.moveTo(i, 0);
            context.lineTo(i, 256);
            context.stroke();
            context.beginPath();
            context.moveTo(0, i);
            context.lineTo(256, i);
            context.stroke();
        }

        const tileTexture = new THREE.CanvasTexture(canvas);
        tileTexture.wrapS = tileTexture.wrapT = THREE.RepeatWrapping;
        tileTexture.repeat.set(50, 50);
        tileTexture.anisotropy = 16;

        // Floor material and geometry
        const floorMaterial = new THREE.MeshStandardMaterial({
            map: tileTexture,
            roughness: 0.8,
            metalness: 0.0
        });

        const floorGeometry = new THREE.PlaneGeometry(50, 50);
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.position.y = 0;
        floor.receiveShadow = true;
        this.scene.add(floor);
    }

    setupControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 2;
        this.controls.maxDistance = 20;
        this.controls.maxPolarAngle = Math.PI / 2;
    }

    setupHelpers() {
        const axesHelper = new THREE.AxesHelper(5);
        axesHelper.name = 'axesHelper';
        this.scene.add(axesHelper);
    }

    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.handleResize());
        
        // Control buttons
        document.getElementById('reset-camera')?.addEventListener('click', () => this.resetCamera());
        document.getElementById('toggle-wireframe')?.addEventListener('click', () => this.toggleWireframe());
        document.getElementById('toggle-axes')?.addEventListener('click', () => this.toggleAxes());
    }

    handleResize() {
        if (!this.camera || !this.renderer || !this.container) return;
        
        this.camera.aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    }

    resetCamera() {
        this.camera.position.set(0, 2, 5);
        this.camera.lookAt(0, 0, 0);
        this.controls.reset();
    }

    toggleWireframe() {
        if (!this.model) return;
        
        this.model.traverse((child) => {
            if (child.isMesh && child.material) {
                child.material.wireframe = !child.material.wireframe;
            }
        });
    }

    toggleAxes() {
        const axesHelper = this.scene.getObjectByName('axesHelper');
        if (axesHelper) {
            axesHelper.visible = !axesHelper.visible;
        }
    }

    loadModel(modelPath) {
        if (!modelPath) {
            console.warn('No model path provided');
            return;
        }

        this.updateStatus('Loading...');
        console.log(`Loading GLTF File: ${modelPath}`);

        const loader = new THREE.GLTFLoader();
        loader.load(
            modelPath,
            (gltf) => this.onModelLoaded(gltf),
            (progress) => this.onModelProgress(progress),
            (error) => this.onModelError(error)
        );
    }

    onModelLoaded(gltf) {
        // Remove previous model
        if (this.model) {
            this.scene.remove(this.model);
        }

        this.model = gltf.scene;
        this.scene.add(this.model);

        // Setup animations
        if (gltf.animations.length > 0) {
            this.mixer = new THREE.AnimationMixer(this.model);
            const clip = gltf.animations[0];
            const action = this.mixer.clipAction(clip);
            action.play();
            this.animationDuration = clip.duration;
            console.log(`Animation Duration: ${this.animationDuration}`);

            // Notify other components about animation duration
            window.dispatchEvent(new CustomEvent('modelLoaded', {
                detail: { 
                    duration: this.animationDuration,
                    model: this.model,
                    animations: gltf.animations 
                }
            }));
        }

        this.updateStatus('Model Loaded');
        console.log('✅ Model loaded successfully');

        // Auto-fit camera to model
        this.fitCameraToModel();
    }

    onModelProgress(progress) {
        const percentage = (progress.loaded / progress.total * 100).toFixed(1);
        this.updateStatus(`Loading... ${percentage}%`);
    }

    onModelError(error) {
        console.error("Error loading the GLTF file:", error);
        this.updateStatus('Load Error');
    }

    fitCameraToModel() {
        if (!this.model) return;

        const box = new THREE.Box3().setFromObject(this.model);
        const size = box.getSize(new THREE.Vector3()).length();
        const center = box.getCenter(new THREE.Vector3());

        this.controls.reset();
        this.camera.position.copy(center);
        this.camera.position.x += size / 2.0;
        this.camera.position.y += size / 5.0;
        this.camera.position.z += size / 2.0;
        this.camera.lookAt(center);
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        if (this.mixer && this.isAnimating) {
            const deltaTime = this.clock.getDelta();
            this.mixer.update(deltaTime);
        }

        this.controls.update();
        this.renderer.render(this.scene, this.camera);
    }

    // Animation control methods
    startAnimation() {
        if (this.mixer) {
            this.isAnimating = true;
            this.clock.start();
            console.log('Animation started');
        }
    }

    stopAnimation() {
        if (this.mixer) {
            this.isAnimating = false;
            this.clock.stop();
            console.log('Animation stopped');
        }
    }

    updateAnimationProgress(progress) {
        if (this.mixer && this.animationDuration > 0) {
            const time = progress * this.animationDuration;
            this.mixer.setTime(time);
        }
    }

    getAnimationProgress() {
        return this.mixer ? this.mixer.time / this.animationDuration : 0;
    }

    getAnimationDuration() {
        return this.animationDuration;
    }

    resetAnimation() {
        if (this.mixer) {
            this.mixer.setTime(0);
        }
    }

    updateStatus(status) {
        const statusElement = document.getElementById('skeletal-status');
        if (statusElement) {
            statusElement.textContent = status;
            statusElement.className = 'section-status';
            
            // Add specific classes based on status
            if (status.includes('Error')) {
                statusElement.classList.add('status-error');
            } else if (status.includes('Loading')) {
                statusElement.classList.add('status-processing');
            } else if (status === 'Model Loaded' || status === 'Ready') {
                statusElement.classList.add('status-ready');
            }
        }
    }

    // Public API methods for external control
    loadNewGLTF(modelPath) {
        this.currentModelPath = modelPath;
        this.loadModel(modelPath);
    }

    getCurrentModel() {
        return this.model;
    }

    getScene() {
        return this.scene;
    }

    getCamera() {
        return this.camera;
    }

    getRenderer() {
        return this.renderer;
    }

    dispose() {
        // Cleanup resources
        if (this.renderer) {
            this.renderer.dispose();
        }
        if (this.controls) {
            this.controls.dispose();
        }
        window.removeEventListener('resize', this.handleResize);
    }
}

// Global functions for backward compatibility with your existing code
window.loadNewGLTF = function(newModelPath) {
    if (window.skeletalViewer) {
        window.skeletalViewer.loadNewGLTF(newModelPath);
    }
};

window.startAnimation = function() {
    if (window.skeletalViewer) {
        window.skeletalViewer.startAnimation();
    }
};

window.stopAnimation = function() {
    if (window.skeletalViewer) {
        window.skeletalViewer.stopAnimation();
    }
};

window.updateAnimationProgress = function(progress) {
    if (window.skeletalViewer) {
        window.skeletalViewer.updateAnimationProgress(progress);
    }
};

window.getAnimationProgress = function() {
    return window.skeletalViewer ? window.skeletalViewer.getAnimationProgress() : 0;
};

window.getAnimationDuration = function() {
    return window.skeletalViewer ? window.skeletalViewer.getAnimationDuration() : 1;
};

window.resetAnimation = function() {
    if (window.skeletalViewer) {
        window.skeletalViewer.resetAnimation();
    }
};

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the skeletal viewer
    window.skeletalViewer = new SkeletalModelViewer('viewer');
    
    // Add status indicator to header
    const statusElement = document.createElement('div');
    statusElement.className = 'section-status';
    statusElement.id = 'skeletal-status';
    statusElement.textContent = 'Initializing...';
    
    const header = document.querySelector('#skeletal-viewer-section .section-header');
    if (header) {
        header.appendChild(statusElement);
    }
    
    console.log('✅ SkeletalModelViewer component loaded');
});