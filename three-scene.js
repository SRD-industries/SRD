/* ==========================================================================
   SRD INDUSTRIES - THREE.JS 3D SCENE MANAGER
   ========================================================================== */

// Global 3D scene state
let scene, camera, renderer, controls;
let coreGroup; // Main container for the active 3D model
let particleSystem; // Orbiting ambient particles
let activeModelName = 'core'; // Current model key: 'core', 'propulsion', 'shield'

// Lighting objects to allow real-time color shifting
let ambientLight, directionalLight, pointLight1, pointLight2;

// Model sub-components (for explosions and transformations)
let modelParts = []; 
let isExploded = false;
let explodeProgress = 0;

// Dashboard configuration variables (controlled by UI sliders)
let config = {
    rotationSpeed: 1.0,
    particleCount: 2000,
    wireframeMode: true,
    themeColor: '#0066ff',
    targetExplode: 0 // Target explode value for interpolation
};

// Initialize the 3D application
function initThree() {
    const canvas = document.getElementById('three-canvas');
    if (!canvas) return;

    // 1. Scene Setup
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07090e, 0.08);

    // 2. Camera Setup
    camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 8);

    // 3. Renderer Setup
    renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    // 4. OrbitControls Setup (Only interacts on the Lab section or when container active)
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = true;
    controls.minDistance = 4;
    controls.maxDistance = 15;
    
    // Default disable pan/zoom unless on the lab section so scroll works smoothly
    controls.enablePan = false;
    controls.enableZoom = false;

    // 5. Lighting Creation
    ambientLight = new THREE.AmbientLight(0xffffff, 0.15);
    scene.add(ambientLight);

    directionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // Neon highlight lights
    pointLight1 = new THREE.PointLight(config.themeColor, 4, 10);
    pointLight1.position.set(-3, 2, 2);
    scene.add(pointLight1);

    pointLight2 = new THREE.PointLight(0x00ffcc, 3, 10);
    pointLight2.position.set(3, -2, 2);
    scene.add(pointLight2);

    // 6. Object Core Groups Setup
    coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Initialize initial core model and particles
    loadModel('core');
    createParticles(config.particleCount);

    // 7. Event Listeners
    window.addEventListener('resize', onWindowResize);
    window.addEventListener('mousemove', onMouseMove);

    // Start rendering loop
    animate();
}

/* --- Model Generation Helpers --- */

// Clears the active geometry inside the core group
function clearCoreGroup() {
    modelParts = [];
    isExploded = false;
    explodeProgress = 0;
    config.targetExplode = 0;
    
    while(coreGroup.children.length > 0){ 
        const obj = coreGroup.children[0];
        coreGroup.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            if (Array.isArray(obj.material)) {
                obj.material.forEach(m => m.dispose());
            } else {
                obj.material.dispose();
            }
        }
    }
}

// Load a specific model key
function loadModel(modelName) {
    clearCoreGroup();
    activeModelName = modelName;

    // Create shared responsive physical material properties
    const materialOptions = {
        color: 0x2b384e,
        metalness: 0.9,
        roughness: 0.25,
        wireframe: config.wireframeMode,
        emissive: new THREE.Color(config.themeColor),
        emissiveIntensity: config.wireframeMode ? 0.6 : 0.15,
        transparent: true,
        opacity: 0.85
    };

    const mainMat = new THREE.MeshPhysicalMaterial(materialOptions);

    // Cyan highlight material
    const accentMat = new THREE.MeshPhysicalMaterial({
        ...materialOptions,
        color: 0x00ffcc,
        emissive: new THREE.Color(0x00ffcc),
        emissiveIntensity: 0.5
    });

    if (modelName === 'core') {
        // --- 1. QUANTUM CORE ASSEMBLY ---
        
        // Inner Core Sphere (Solid/Complex)
        const innerGeo = new THREE.IcosahedronGeometry(0.8, 2);
        const innerMesh = new THREE.Mesh(innerGeo, accentMat);
        innerMesh.userData = { direction: new THREE.Vector3(0, 0, 0), speed: 0 };
        coreGroup.add(innerMesh);
        modelParts.push(innerMesh);

        // Middle floating cage rings
        const cageGeo1 = new THREE.TorusGeometry(1.3, 0.05, 8, 32);
        const cageMesh1 = new THREE.Mesh(cageGeo1, mainMat);
        cageMesh1.rotation.x = Math.PI / 2;
        cageMesh1.userData = { direction: new THREE.Vector3(0, 1, 0), speed: 1.2 };
        coreGroup.add(cageMesh1);
        modelParts.push(cageMesh1);

        const cageGeo2 = new THREE.TorusGeometry(1.6, 0.05, 8, 32);
        const cageMesh2 = new THREE.Mesh(cageGeo2, mainMat);
        cageMesh2.rotation.y = Math.PI / 2;
        cageMesh2.userData = { direction: new THREE.Vector3(1, 0, 0), speed: 1.5 };
        coreGroup.add(cageMesh2);
        modelParts.push(cageMesh2);

        // Outer Octahedral Framework
        const outerGeo = new THREE.OctahedronGeometry(2.2, 1);
        const outerMesh = new THREE.Mesh(outerGeo, mainMat);
        outerMesh.userData = { direction: new THREE.Vector3(0, 0, 1), speed: 2.0 };
        coreGroup.add(outerMesh);
        modelParts.push(outerMesh);

    } else if (modelName === 'propulsion') {
        // --- 2. THRUSTER ARRAY ASSEMBLY ---
        
        // Central engine hub
        const hubGeo = new THREE.CylinderGeometry(0.6, 0.6, 2.0, 16);
        const hubMesh = new THREE.Mesh(hubGeo, mainMat);
        hubMesh.userData = { direction: new THREE.Vector3(0, 0, 0), speed: 0 };
        coreGroup.add(hubMesh);
        modelParts.push(hubMesh);

        // 4 outer thruster tubes
        const tubePositions = [
            { x: 0.9, z: 0 },
            { x: -0.9, z: 0 },
            { x: 0, z: 0.9 },
            { x: 0, z: -0.9 }
        ];

        tubePositions.forEach((pos, idx) => {
            const tubeGeo = new THREE.CylinderGeometry(0.3, 0.2, 1.6, 12);
            const tubeMesh = new THREE.Mesh(tubeGeo, accentMat);
            tubeMesh.position.set(pos.x, 0.1, pos.z);
            // Explosion vectors explode outward radially from the center axis
            tubeMesh.userData = { 
                direction: new THREE.Vector3(pos.x, 0, pos.z).normalize(), 
                speed: 1.5 
            };
            coreGroup.add(tubeMesh);
            modelParts.push(tubeMesh);
        });

        // Top structural cross plate
        const plateGeo = new THREE.BoxGeometry(2.0, 0.15, 2.0);
        const plateMesh = new THREE.Mesh(plateGeo, mainMat);
        plateMesh.position.y = 0.8;
        plateMesh.userData = { direction: new THREE.Vector3(0, 1, 0), speed: 1.8 };
        coreGroup.add(plateMesh);
        modelParts.push(plateMesh);

    } else if (modelName === 'shield') {
        // --- 3. VECTOR SHIELD GENERATOR ---
        
        // Central generator hub
        const baseGeo = new THREE.DodecahedronGeometry(0.7, 0);
        const baseMesh = new THREE.Mesh(baseGeo, mainMat);
        baseMesh.userData = { direction: new THREE.Vector3(0, 0, 0), speed: 0 };
        coreGroup.add(baseMesh);
        modelParts.push(baseMesh);

        // Shield Outer Sphere (Semi-transparent Geodesic Dome)
        const outerShieldGeo = new THREE.IcosahedronGeometry(2.3, 2);
        const shieldMat = new THREE.MeshPhysicalMaterial({
            color: config.themeColor,
            metalness: 0.1,
            roughness: 0.1,
            wireframe: config.wireframeMode,
            emissive: new THREE.Color(config.themeColor),
            emissiveIntensity: 0.8,
            transparent: true,
            opacity: config.wireframeMode ? 0.4 : 0.25,
            side: THREE.DoubleSide
        });
        const shieldMesh = new THREE.Mesh(outerShieldGeo, shieldMat);
        shieldMesh.userData = { direction: new THREE.Vector3(0, 1, 1).normalize(), speed: 2.2 };
        coreGroup.add(shieldMesh);
        modelParts.push(shieldMesh);

        // Inner glowing ring
        const ringGeo = new THREE.RingGeometry(1.1, 1.3, 32);
        const ringMesh = new THREE.Mesh(ringGeo, accentMat);
        ringMesh.rotation.x = Math.PI / 2;
        ringMesh.userData = { direction: new THREE.Vector3(0, -1, 0), speed: 1.3 };
        coreGroup.add(ringMesh);
        modelParts.push(ringMesh);
    }
}

// Particle field generation surrounding the active model
function createParticles(count) {
    if (particleSystem) {
        scene.remove(particleSystem);
        particleSystem.geometry.dispose();
        particleSystem.material.dispose();
    }

    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const color1 = new THREE.Color(config.themeColor);
    const color2 = new THREE.Color(0x00ffcc);

    for (let i = 0; i < count; i++) {
        // Spherical distribution
        const u = Math.random();
        const v = Math.random();
        const theta = u * 2.0 * Math.PI;
        const phi = Math.acos(2.0 * v - 1.0);
        
        // Random distance between 3.5 and 7 units
        const r = 3.5 + Math.random() * 3.5;

        const x = r * Math.sin(phi) * Math.cos(theta);
        const y = r * Math.sin(phi) * Math.sin(theta);
        const z = r * Math.cos(phi);

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        // Mix particle colors based on position
        const mixedColor = color1.clone().lerp(color2, Math.random());
        colors[i * 3] = mixedColor.r;
        colors[i * 3 + 1] = mixedColor.g;
        colors[i * 3 + 2] = mixedColor.b;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    // Custom circle canvas particle texture for smooth render
    const canvas = document.createElement('canvas');
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 16);
    const texture = new THREE.CanvasTexture(canvas);

    const particleMat = new THREE.PointsMaterial({
        size: 0.08,
        map: texture,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });

    particleSystem = new THREE.Points(particleGeo, particleMat);
    scene.add(particleSystem);
}

/* --- Animation Loop & Controls --- */

// Mouse Parallax values
let targetMouseX = 0;
let targetMouseY = 0;
let mouseX = 0;
let mouseY = 0;

function onMouseMove(event) {
    // Normalize coordinates from -1 to 1
    targetMouseX = (event.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = -(event.clientY / window.innerHeight) * 2 + 1;
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);

    // 1. Slow, ambient rotation of the core group base
    const baseSpeed = 0.003 * config.rotationSpeed;
    coreGroup.rotation.y += baseSpeed;
    coreGroup.rotation.x += baseSpeed * 0.5;

    // 2. Slow particle cloud rotation
    if (particleSystem) {
        particleSystem.rotation.y -= baseSpeed * 0.3;
        particleSystem.rotation.z += baseSpeed * 0.15;
    }

    // 3. Smooth Mouse Parallax interpolation
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;

    // Apply parallax offset to the core group and particle field
    coreGroup.position.x = mouseX * 0.5;
    coreGroup.position.y = mouseY * 0.3;
    if (particleSystem) {
        particleSystem.position.x = mouseX * 0.2;
        particleSystem.position.y = mouseY * 0.1;
    }

    // 4. Handle Explode logic (interpolation for smooth explosion transitions)
    explodeProgress += (config.targetExplode - explodeProgress) * 0.08;
    
    modelParts.forEach(part => {
        if (part.userData && part.userData.direction) {
            const dir = part.userData.direction;
            const speed = part.userData.speed;
            
            // Offset position dynamically based on direction vector, speed factor, and explode progress
            part.position.copy(dir).multiplyScalar(explodeProgress * speed);
        }
    });

    // Update controls (for Orbit damping)
    if (controls.enabled) {
        controls.update();
        
        // Update UI coord telemetry if on lab section
        const rotXEl = document.getElementById('meta-rot-x');
        const rotYEl = document.getElementById('meta-rot-y');
        if (rotXEl && rotYEl) {
            rotXEl.innerText = coreGroup.rotation.x.toFixed(2);
            rotYEl.innerText = coreGroup.rotation.y.toFixed(2);
        }
    }

    renderer.render(scene, camera);
}

/* --- UI Controls API Interfaces --- */

// Toggle wireframe mode of active meshes
function setWireframe(val) {
    config.wireframeMode = val;
    coreGroup.children.forEach(mesh => {
        if (mesh.material) {
            mesh.material.wireframe = val;
            mesh.material.emissiveIntensity = val ? 0.6 : 0.15;
            if (activeModelName === 'shield' && mesh !== coreGroup.children[0]) {
                // Keep outer shield material slightly transparent/opaque
                mesh.material.opacity = val ? 0.4 : 0.25;
            }
        }
    });
}

// Adjust rotation speed multiplier
function setRotationSpeed(speed) {
    config.rotationSpeed = parseFloat(speed);
}

// Adjust particle density dynamically
function setParticleDensity(count) {
    config.particleCount = parseInt(count);
    createParticles(config.particleCount);
}

// Update lights and material emission to match theme selector
function setThemeColor(hex) {
    config.themeColor = hex;
    const colorObj = new THREE.Color(hex);
    
    // Animating color transition using GSAP for smooth shift
    gsap.to(pointLight1.color, { r: colorObj.r, g: colorObj.g, b: colorObj.b, duration: 0.8 });

    coreGroup.children.forEach((mesh, idx) => {
        // Exclude the inner accent sphere/details from theme shift to keep cyan contrast
        if (mesh.material && idx > 0) {
            gsap.to(mesh.material.emissive, { r: colorObj.r, g: colorObj.g, b: colorObj.b, duration: 0.8 });
            if (mesh.material.color) {
                // Shift general mesh color slightly
                const darkColor = colorObj.clone().multiplyScalar(0.2);
                gsap.to(mesh.material.color, { r: darkColor.r, g: darkColor.g, b: darkColor.b, duration: 0.8 });
            }
        }
    });

    // Recreate particles to reflect new color mix
    createParticles(config.particleCount);
}

// Triggers or resets the model explosion state
function toggleExplode() {
    isExploded = !isExploded;
    config.targetExplode = isExploded ? 1.0 : 0.0;
    
    // Change button text in DOM if it exists
    const btn = document.getElementById('btn-explode');
    if (btn) {
        if (isExploded) {
            btn.classList.add('active');
            btn.querySelector('span').innerText = 'Reset Matrix Assembly';
        } else {
            btn.classList.remove('active');
            btn.querySelector('span').innerText = 'Trigger Explosion Matrix';
        }
    }
}

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    initThree();
});
