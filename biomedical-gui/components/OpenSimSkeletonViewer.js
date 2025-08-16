/**
 * Enhanced Skeletal Model Viewer with OpenSim-style Joint/Bone Visualization
 * Provides real-time skeleton state visualization with timeline synchronization
 */

class OpenSimSkeletonViewer {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = document.getElementById(containerId);
        
        // Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        // Skeleton components
        this.model = null;
        this.skeleton = null;
        this.skeletonHelper = null;
        this.jointSpheres = [];
        this.boneCylinders = [];
        this.jointLabels = [];
        
        // Animation components
        this.mixer = null;
        this.animationClip = null;
        this.animationAction = null;
        this.clock = new THREE.Clock();
        
        // Timeline state
        this.currentTime = 0;
        this.duration = 0;
        this.isPlaying = false;
        this.playbackSpeed = 1.0;
        
        // Visualization options
        this.showJoints = true;
        this.showBones = true;
        this.showMesh = true;
        this.showLabels = true;
        this.showTrajectory = false;
        this.jointSize = 0.02;
        this.boneThickness = 0.01;
        
        // Joint state tracking
        this.jointStates = new Map();
        this.jointHistory = [];
        this.maxHistoryLength = 100;
        
        // Color coding for joint angles
        this.jointColorMap = {
            normal: 0x00ff00,    // Green
            warning: 0xffff00,   // Yellow
            critical: 0xff0000   // Red
        };
        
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
        this.setupGUI();
        this.animate();
        
        // Setup event listeners
        this.setupEventListeners();
        
        console.log('✅ OpenSim-style Skeleton Viewer initialized');
    }
    
    setupScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xf0f0f0);
        this.scene.fog = new THREE.Fog(0xf0f0f0, 10, 50);
    }
    
    setupCamera() {
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(45, aspect, 0.01, 100);
        this.camera.position.set(2, 2, 3);
        this.camera.lookAt(0, 1, 0);
    }
    
    setupRenderer() {
        this.renderer = new THREE.WebGLRenderer({ 
            antialias: true,
            preserveDrawingBuffer: true 
        });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.container.appendChild(this.renderer.domElement);
    }
    
    setupLights() {
        // Ambient light
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        // Directional light
        const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
        dirLight.position.set(5, 10, 5);
        dirLight.castShadow = true;
        dirLight.shadow.camera.top = 10;
        dirLight.shadow.camera.bottom = -10;
        dirLight.shadow.camera.left = -10;
        dirLight.shadow.camera.right = 10;
        dirLight.shadow.camera.near = 0.1;
        dirLight.shadow.camera.far = 40;
        this.scene.add(dirLight);
    }
    
    setupFloor() {
        // Grid floor like OpenSim
        const gridHelper = new THREE.GridHelper(10, 20, 0x888888, 0xcccccc);
        this.scene.add(gridHelper);
        
        // Reference axes
        const axesHelper = new THREE.AxesHelper(1);
        axesHelper.position.set(0, 0.01, 0);
        this.scene.add(axesHelper);
    }
    
    setupControls() {
        this.controls = new THREE.OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.minDistance = 0.5;
        this.controls.maxDistance = 10;
        this.controls.target.set(0, 1, 0);
        this.controls.update();
    }
    
    setupGUI() {
        // Create control panel
        const panel = document.createElement('div');
        panel.className = 'skeleton-control-panel';
        panel.innerHTML = `
            <div class="skeleton-controls">
                <h4>Skeleton Display Options</h4>
                <label><input type="checkbox" id="show-joints" checked> Show Joints</label>
                <label><input type="checkbox" id="show-bones" checked> Show Bones</label>
                <label><input type="checkbox" id="show-mesh" checked> Show Mesh</label>
                <label><input type="checkbox" id="show-labels" checked> Show Labels</label>
                <label><input type="checkbox" id="show-trajectory"> Show Trajectory</label>
                
                <h4>Joint Visualization</h4>
                <label>Joint Size: <input type="range" id="joint-size" min="0.01" max="0.1" step="0.01" value="0.02"></label>
                <label>Bone Thickness: <input type="range" id="bone-thickness" min="0.005" max="0.05" step="0.005" value="0.01"></label>
                
                <h4>Camera Views</h4>
                <button id="view-front">Front</button>
                <button id="view-side">Side</button>
                <button id="view-top">Top</button>
                <button id="view-perspective">Perspective</button>
            </div>
        `;
        this.container.appendChild(panel);
        
        // Setup GUI event handlers
        this.setupGUIHandlers();
    }
    
    setupGUIHandlers() {
        document.getElementById('show-joints')?.addEventListener('change', (e) => {
            this.showJoints = e.target.checked;
            this.updateJointVisibility();
        });
        
        document.getElementById('show-bones')?.addEventListener('change', (e) => {
            this.showBones = e.target.checked;
            this.updateBoneVisibility();
        });
        
        document.getElementById('show-mesh')?.addEventListener('change', (e) => {
            this.showMesh = e.target.checked;
            this.updateMeshVisibility();
        });
        
        document.getElementById('show-labels')?.addEventListener('change', (e) => {
            this.showLabels = e.target.checked;
            this.updateLabelVisibility();
        });
        
        document.getElementById('show-trajectory')?.addEventListener('change', (e) => {
            this.showTrajectory = e.target.checked;
            this.updateTrajectoryVisibility();
        });
        
        document.getElementById('joint-size')?.addEventListener('input', (e) => {
            this.jointSize = parseFloat(e.target.value);
            this.updateJointSizes();
        });
        
        document.getElementById('bone-thickness')?.addEventListener('input', (e) => {
            this.boneThickness = parseFloat(e.target.value);
            this.updateBoneThickness();
        });
        
        // Camera view buttons
        document.getElementById('view-front')?.addEventListener('click', () => this.setCameraView('front'));
        document.getElementById('view-side')?.addEventListener('click', () => this.setCameraView('side'));
        document.getElementById('view-top')?.addEventListener('click', () => this.setCameraView('top'));
        document.getElementById('view-perspective')?.addEventListener('click', () => this.setCameraView('perspective'));
    }
    
    loadModel(modelPath) {
        const loader = new THREE.GLTFLoader();
        
        loader.load(
            modelPath,
            (gltf) => {
                // Remove previous model
                if (this.model) {
                    this.scene.remove(this.model);
                    this.clearSkeletonVisualization();
                }
                
                this.model = gltf.scene;
                this.scene.add(this.model);
                
                // Extract skeleton
                this.extractSkeleton();
                
                // Setup animations
                if (gltf.animations && gltf.animations.length > 0) {
                    this.setupAnimation(gltf.animations[0]);
                }
                
                // Create skeleton visualization
                this.createSkeletonVisualization();
                
                // Fit camera to model
                this.fitCameraToModel();
                
                console.log('✅ Model loaded with skeleton extraction');
            },
            (progress) => {
                const percent = (progress.loaded / progress.total * 100).toFixed(1);
                console.log(`Loading: ${percent}%`);
            },
            (error) => {
                console.error('Error loading model:', error);
            }
        );
    }
    
    extractSkeleton() {
        if (!this.model) return;
        
        // Find skeleton in the model
        this.model.traverse((child) => {
            if (child.isSkinnedMesh && child.skeleton) {
                this.skeleton = child.skeleton;
                
                // Create skeleton helper
                this.skeletonHelper = new THREE.SkeletonHelper(child);
                this.skeletonHelper.visible = false;
                this.scene.add(this.skeletonHelper);
                
                console.log(`Found skeleton with ${this.skeleton.bones.length} bones`);
                return;
            }
        });
    }
    
    createSkeletonVisualization() {
        if (!this.skeleton) return;
        
        // Clear previous visualization
        this.clearSkeletonVisualization();
        
        // Create joint spheres
        this.skeleton.bones.forEach((bone, index) => {
            // Joint sphere
            const jointGeometry = new THREE.SphereGeometry(this.jointSize, 16, 16);
            const jointMaterial = new THREE.MeshPhongMaterial({
                color: this.jointColorMap.normal,
                emissive: 0x111111,
                shininess: 100
            });
            const jointSphere = new THREE.Mesh(jointGeometry, jointMaterial);
            jointSphere.name = `joint_${bone.name}`;
            
            // Add to bone for automatic position updates
            bone.add(jointSphere);
            this.jointSpheres.push(jointSphere);
            
            // Create label
            if (this.showLabels) {
                const label = this.createLabel(bone.name);
                bone.add(label);
                this.jointLabels.push(label);
            }
            
            // Initialize joint state
            this.jointStates.set(bone.name, {
                rotation: new THREE.Euler(),
                position: new THREE.Vector3(),
                velocity: new THREE.Vector3(),
                acceleration: new THREE.Vector3(),
                angle: 0,
                angleVelocity: 0
            });
        });
        
        // Create bone cylinders
        this.createBoneConnections();
    }
    
    createBoneConnections() {
        if (!this.skeleton) return;
        
        this.skeleton.bones.forEach((bone) => {
            if (bone.parent && bone.parent.isBone) {
                const boneGeometry = new THREE.CylinderGeometry(
                    this.boneThickness, 
                    this.boneThickness, 
                    1
                );
                const boneMaterial = new THREE.MeshPhongMaterial({
                    color: 0x4444ff,
                    emissive: 0x111144,
                    shininess: 50
                });
                const boneCylinder = new THREE.Mesh(boneGeometry, boneMaterial);
                boneCylinder.name = `bone_${bone.name}`;
                
                // Position will be updated in animation loop
                this.scene.add(boneCylinder);
                this.boneCylinders.push({
                    mesh: boneCylinder,
                    startBone: bone.parent,
                    endBone: bone
                });
            }
        });
    }
    
    createLabel(text) {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.width = 256;
        canvas.height = 64;
        
        context.fillStyle = 'rgba(255, 255, 255, 0.9)';
        context.fillRect(0, 0, canvas.width, canvas.height);
        
        context.font = '24px Arial';
        context.fillStyle = 'black';
        context.textAlign = 'center';
        context.fillText(text, canvas.width / 2, canvas.height / 2);
        
        const texture = new THREE.CanvasTexture(canvas);
        const spriteMaterial = new THREE.SpriteMaterial({ map: texture });
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.scale.set(0.2, 0.05, 1);
        sprite.position.y = 0.1;
        
        return sprite;
    }
    
    setupAnimation(animationClip) {
        this.animationClip = animationClip;
        this.duration = animationClip.duration;
        
        // Create mixer
        this.mixer = new THREE.AnimationMixer(this.model);
        this.animationAction = this.mixer.clipAction(animationClip);
        this.animationAction.play();
        this.animationAction.paused = true;
        
        // Notify system of duration
        window.dispatchEvent(new CustomEvent('skeletonAnimationLoaded', {
            detail: {
                duration: this.duration,
                frameCount: Math.floor(this.duration * 60) // Assuming 60 fps
            }
        }));
    }
    
    updateTime(time) {
        if (!this.mixer || !this.animationAction) return;
        
        this.currentTime = Math.max(0, Math.min(time, this.duration));
        
        // Update animation
        this.mixer.setTime(this.currentTime);
        
        // Update skeleton visualization
        this.updateSkeletonVisualization();
        
        // Track joint states
        this.trackJointStates();
    }
    
    updateSkeletonVisualization() {
        if (!this.skeleton) return;
        
        // Update bone connections
        this.boneCylinders.forEach(({ mesh, startBone, endBone }) => {
            const start = new THREE.Vector3();
            const end = new THREE.Vector3();
            
            startBone.getWorldPosition(start);
            endBone.getWorldPosition(end);
            
            // Position cylinder between bones
            mesh.position.copy(start).add(end).multiplyScalar(0.5);
            
            // Orient cylinder
            const direction = new THREE.Vector3().subVectors(end, start);
            const length = direction.length();
            mesh.scale.y = length;
            mesh.lookAt(end);
            mesh.rotateX(Math.PI / 2);
        });
        
        // Update joint colors based on angle
        this.jointSpheres.forEach((sphere, index) => {
            const bone = this.skeleton.bones[index];
            const state = this.jointStates.get(bone.name);
            
            if (state) {
                // Calculate joint angle
                const angle = bone.rotation.toVector3().length();
                state.angle = angle;
                
                // Color code based on angle
                let color = this.jointColorMap.normal;
                if (angle > Math.PI / 3) color = this.jointColorMap.warning;
                if (angle > Math.PI / 2) color = this.jointColorMap.critical;
                
                sphere.material.color.setHex(color);
            }
        });
    }
    
    trackJointStates() {
        if (!this.skeleton) return;
        
        const currentState = {};
        
        this.skeleton.bones.forEach((bone) => {
            const state = this.jointStates.get(bone.name);
            if (state) {
                // Store current state
                state.rotation.copy(bone.rotation);
                bone.getWorldPosition(state.position);
                
                currentState[bone.name] = {
                    time: this.currentTime,
                    rotation: state.rotation.clone(),
                    position: state.position.clone(),
                    angle: state.angle
                };
            }
        });
        
        // Add to history
        this.jointHistory.push(currentState);
        
        // Limit history length
        if (this.jointHistory.length > this.maxHistoryLength) {
            this.jointHistory.shift();
        }
    }
    
    updateJointVisibility() {
        this.jointSpheres.forEach(sphere => {
            sphere.visible = this.showJoints;
        });
    }
    
    updateBoneVisibility() {
        this.boneCylinders.forEach(({ mesh }) => {
            mesh.visible = this.showBones;
        });
        
        if (this.skeletonHelper) {
            this.skeletonHelper.visible = this.showBones && !this.boneCylinders.length;
        }
    }
    
    updateMeshVisibility() {
        if (!this.model) return;
        
        this.model.traverse((child) => {
            if (child.isMesh && !child.name.startsWith('joint_') && !child.name.startsWith('bone_')) {
                child.visible = this.showMesh;
            }
        });
    }
    
    updateLabelVisibility() {
        this.jointLabels.forEach(label => {
            label.visible = this.showLabels;
        });
    }
    
    updateTrajectoryVisibility() {
        // Implementation for trajectory visualization
        if (this.showTrajectory && this.jointHistory.length > 1) {
            // Create trajectory lines for selected joints
            // This would show the path of joint movement over time
        }
    }
    
    updateJointSizes() {
        this.jointSpheres.forEach(sphere => {
            sphere.geometry.dispose();
            sphere.geometry = new THREE.SphereGeometry(this.jointSize, 16, 16);
        });
    }
    
    updateBoneThickness() {
        this.boneCylinders.forEach(({ mesh }) => {
            mesh.geometry.dispose();
            mesh.geometry = new THREE.CylinderGeometry(
                this.boneThickness,
                this.boneThickness,
                1
            );
        });
    }
    
    setCameraView(view) {
        const distance = 3;
        const target = new THREE.Vector3(0, 1, 0);
        
        switch(view) {
            case 'front':
                this.camera.position.set(0, 1, distance);
                break;
            case 'side':
                this.camera.position.set(distance, 1, 0);
                break;
            case 'top':
                this.camera.position.set(0, distance, 0);
                target.set(0, 0, 0);
                break;
            case 'perspective':
                this.camera.position.set(2, 2, 3);
                break;
        }
        
        this.camera.lookAt(target);
        this.controls.target.copy(target);
        this.controls.update();
    }
    
    fitCameraToModel() {
        if (!this.model) return;
        
        const box = new THREE.Box3().setFromObject(this.model);
        const size = box.getSize(new THREE.Vector3()).length();
        const center = box.getCenter(new THREE.Vector3());
        
        this.camera.position.copy(center);
        this.camera.position.x += size / 2;
        this.camera.position.y += size / 3;
        this.camera.position.z += size / 2;
        this.camera.lookAt(center);
        
        this.controls.target.copy(center);
        this.controls.update();
    }
    
    clearSkeletonVisualization() {
        // Clear joint spheres
        this.jointSpheres.forEach(sphere => {
            sphere.parent?.remove(sphere);
            sphere.geometry.dispose();
            sphere.material.dispose();
        });
        this.jointSpheres = [];
        
        // Clear bone cylinders
        this.boneCylinders.forEach(({ mesh }) => {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        });
        this.boneCylinders = [];
        
        // Clear labels
        this.jointLabels.forEach(label => {
            label.parent?.remove(label);
            label.material.map?.dispose();
            label.material.dispose();
        });
        this.jointLabels = [];
        
        // Clear skeleton helper
        if (this.skeletonHelper) {
            this.scene.remove(this.skeletonHelper);
            this.skeletonHelper = null;
        }
    }
    
    setupEventListeners() {
        // Window resize
        window.addEventListener('resize', () => this.handleResize());
        
        // Timeline synchronization
        window.addEventListener('timeUpdate', (event) => {
            this.updateTime(event.detail.time);
        });
        
        window.addEventListener('playbackStateChanged', (event) => {
            this.isPlaying = event.detail.isPlaying;
            this.playbackSpeed = event.detail.speed || 1.0;
        });
    }
    
    handleResize() {
        if (!this.camera || !this.renderer || !this.container) return;
        
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(width, height);
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Update controls
        if (this.controls) {
            this.controls.update();
        }
        
        // Update animation if playing
        if (this.isPlaying && this.mixer) {
            const delta = this.clock.getDelta() * this.playbackSpeed;
            this.mixer.update(delta);
            this.currentTime = this.mixer.time % this.duration;
            
            // Update visualization
            this.updateSkeletonVisualization();
            this.trackJointStates();
            
            // Broadcast current time
            window.dispatchEvent(new CustomEvent('skeletonTimeUpdate', {
                detail: { time: this.currentTime }
            }));
        }
        
        // Render scene
        if (this.renderer && this.scene && this.camera) {
            this.renderer.render(this.scene, this.camera);
        }
    }
    
    // Export joint data for analysis
    exportJointData() {
        const data = {
            timestamp: Date.now(),
            currentTime: this.currentTime,
            duration: this.duration,
            joints: {}
        };
        
        this.jointStates.forEach((state, name) => {
            data.joints[name] = {
                rotation: {
                    x: state.rotation.x,
                    y: state.rotation.y,
                    z: state.rotation.z
                },
                position: {
                    x: state.position.x,
                    y: state.position.y,
                    z: state.position.z
                },
                angle: state.angle,
                angleVelocity: state.angleVelocity
            };
        });
        
        return data;
    }
    
    // Get specific joint angle
    getJointAngle(jointName) {
        const state = this.jointStates.get(jointName);
        return state ? state.angle : 0;
    }
    
    // Get all joint angles
    getAllJointAngles() {
        const angles = {};
        this.jointStates.forEach((state, name) => {
            angles[name] = state.angle;
        });
        return angles;
    }
    
    dispose() {
        this.clearSkeletonVisualization();
        
        if (this.renderer) {
            this.renderer.dispose();
        }
        
        if (this.controls) {
            this.controls.dispose();
        }
        
        window.removeEventListener('resize', this.handleResize);
        window.removeEventListener('timeUpdate', this.updateTime);
        window.removeEventListener('playbackStateChanged', this.handlePlaybackState);
    }
}

// Export for use
window.OpenSimSkeletonViewer = OpenSimSkeletonViewer;