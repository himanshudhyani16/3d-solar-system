// --- Configuration & State ---
const config = {
  scale: 1, // Global scale
  orbitSpeedMultiplier: 0.5,
  showOrbits: true,
};

const state = {
  focusedBody: null,
  targetCameraPos: new THREE.Vector3(0, 40, 80),
  cameraOffset: { x: 0, y: 20, z: 40 }, // Offset relative to focused body
};

// Data for celestial bodies
// Note: Sizes and Distances are schematic, not 1:1 scale, for viewability
const celestialData = {
  Sun: {
    radius: 10,
    color: 0xffaa00,
    emissive: 0xffaa00,
    rotationSpeed: 0.002,
    orbitRadius: 0,
    orbitSpeed: 0,
    description:
      "The star at the center of our Solar System. It is a nearly perfect sphere of hot plasma, heated to incandescence by nuclear fusion reactions in its core.",
    stats: {
      Type: "Yellow Dwarf",
      "Surface Temp": "5,500°C",
      Mass: "1.989 × 10^30 kg",
    },
  },
  Mercury: {
    radius: 1.5,
    orbitRadius: 20,
    orbitSpeed: 0.02,
    rotationSpeed: 0.001,
    parent: "Sun",
    description:
      "The smallest planet in the Solar System and the closest to the Sun. It has no atmosphere to retain heat, leading to extreme temperature fluctuations.",
    stats: {
      Type: "Terrestrial",
      "Day Length": "59 Earth days",
      Temp: "-173 to 427°C",
    },
  },
  Venus: {
    radius: 2.4,
    orbitRadius: 30,
    orbitSpeed: 0.015,
    rotationSpeed: -0.002, // Retrograde rotation
    parent: "Sun",
    description:
      "The second planet from the Sun. It has a thick, toxic atmosphere consisting mainly of carbon dioxide, with clouds of sulfuric acid.",
    stats: {
      Type: "Terrestrial",
      "Day Length": "243 Earth days",
      Temp: "462°C (Hottest)",
    },
  },
  Earth: {
    radius: 2.5,
    orbitRadius: 40,
    orbitSpeed: 0.01,
    rotationSpeed: 0.01,
    parent: "Sun",
    description:
      "Our home planet. It has a liquid water surface and a protective atmosphere that shields us from meteoroids and solar radiation.",
    stats: {
      Moons: "1",
      Atmosphere: "Nitrogen/Oxygen",
      "Dist. from Sun": "149.6M km",
    },
  },
  Moon: {
    radius: 0.7,
    orbitRadius: 6,
    orbitSpeed: 0.03,
    rotationSpeed: 0.005,
    parent: "Earth",
    description:
      "Earth's only natural satellite. Its gravitational influence produces the ocean tides and body tides.",
    stats: {
      Gravity: "1.62 m/s²",
      Surface: "Cratered",
      "Orbital Period": "27 days",
    },
  },
  Mars: {
    radius: 1.8,
    orbitRadius: 55,
    orbitSpeed: 0.008,
    rotationSpeed: 0.009,
    parent: "Sun",
    description:
      "The Red Planet. It carries a thin atmosphere and features surface features reminiscent of the impact craters of the Moon and the valleys, deserts and polar ice caps of Earth.",
    stats: { Moons: "2", "Day Length": "24h 37m", Gravity: "3.72 m/s²" },
  },
  Jupiter: {
    radius: 7,
    orbitRadius: 85,
    orbitSpeed: 0.004,
    rotationSpeed: 0.02,
    parent: "Sun",
    description:
      "The largest planet in the Solar System. It is a gas giant with a mass one-thousandth that of the Sun, but two-and-a-half times that of all the other planets combined.",
    stats: { Type: "Gas Giant", Moons: "79+", "Day Length": "9h 55m" },
  },
  Saturn: {
    radius: 6,
    orbitRadius: 115,
    orbitSpeed: 0.003,
    rotationSpeed: 0.018,
    parent: "Sun",
    hasRings: true,
    description:
      "The sixth planet from the Sun and the second-largest. It is famous for its prominent ring system, composed mainly of ice particles, rocky debris and dust.",
    stats: { Type: "Gas Giant", Rings: "Yes", Moons: "82+" },
  },
  Uranus: {
    radius: 4,
    orbitRadius: 145,
    orbitSpeed: 0.002,
    rotationSpeed: 0.015,
    parent: "Sun",
    description:
      "The seventh planet from the Sun. It has the third-largest planetary radius and fourth-largest planetary mass in the Solar System. It rotates on its side.",
    stats: { Type: "Ice Giant", Temp: "-224°C (Coldest)", Moons: "27" },
  },
  Neptune: {
    radius: 3.8,
    orbitRadius: 175,
    orbitSpeed: 0.001,
    rotationSpeed: 0.016,
    parent: "Sun",
    description:
      "The eighth and farthest-known Solar planet from the Sun. It is dark, cold and whipped by supersonic winds.",
    stats: {
      Type: "Ice Giant",
      "Year Length": "165 Earth Years",
      Moons: "14",
    },
  },
};

// --- Three.js Setup ---
let scene, camera, renderer, controls;
let bodies = {}; // Store mesh references
let raycaster, mouse;
const labels = {}; // Store HTML labels

function init() {
  const container = document.getElementById("canvas-container");

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050510);

  // Fog for depth
  scene.fog = new THREE.FogExp2(0x050510, 0.0015);

  // Camera
  camera = new THREE.PerspectiveCamera(
    60,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 60, 100);

  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  // Controls
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.minDistance = 5;
  controls.maxDistance = 500;

  // Lights
  const ambientLight = new THREE.AmbientLight(0x333333);
  scene.add(ambientLight);

  // Sun Light (Point Light)
  const sunLight = new THREE.PointLight(0xffffff, 1.5, 300);
  sunLight.position.set(0, 0, 0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  scene.add(sunLight);

  // Stars
  createStars();

  // Create Celestial Bodies
  createBodies();

  // Raycaster for interaction
  raycaster = new THREE.Raycaster();
  mouse = new THREE.Vector2();

  // Event Listeners
  window.addEventListener("resize", onWindowResize, false);
  window.addEventListener("click", onMouseClick, false);
  window.addEventListener("mousemove", onMouseMove, false); // For hover effect

  // Remove loader
  document.getElementById("loader").style.opacity = 0;
  setTimeout(
    () => (document.getElementById("loader").style.display = "none"),
    500
  );

  // Start loop
  animate();
}

// --- Procedural Texture Generation ---
function createPlanetTexture(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  if (type === "Earth") {
    // Ocean
    ctx.fillStyle = "#1a3b6e";
    ctx.fillRect(0, 0, w, h);
    // Continents (Random blobs)
    ctx.fillStyle = "#4a8537";
    for (let i = 0; i < 30; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 40 + 10;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const rw = Math.random() * 60 + 20;
      const rh = Math.random() * 10 + 5;
      ctx.fillRect(x, y, rw, rh);
    }
  } else if (type === "Mars") {
    ctx.fillStyle = "#c1440e";
    ctx.fillRect(0, 0, w, h);
    // Darker patches
    ctx.fillStyle = "#8a3008";
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 30 + 5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === "Moon" || type === "Mercury") {
    ctx.fillStyle = type === "Moon" ? "#888888" : "#7a7a7a";
    ctx.fillRect(0, 0, w, h);
    // Craters
    ctx.fillStyle = "#555555";
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 10 + 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === "Venus") {
    ctx.fillStyle = "#e6c288";
    ctx.fillRect(0, 0, w, h);
    // Clouds streaks
    ctx.fillStyle = "#d4af37";
    ctx.globalAlpha = 0.2;
    for (let i = 0; i < h; i += 10) {
      ctx.fillRect(0, i, w, 5);
    }
    ctx.globalAlpha = 1.0;
  } else if (type === "Jupiter") {
    // Bands
    const colors = ["#a59186", "#d9cbb1", "#bf9e85", "#705b4e"];
    for (let i = 0; i < h; i++) {
      ctx.fillStyle = colors[Math.floor((i / 20) % 4)];
      ctx.fillRect(0, i, w, 1);
    }
    // Great Red Spot
    ctx.fillStyle = "#8a4b36";
    ctx.beginPath();
    ctx.ellipse(w / 1.5, h / 1.5, 40, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "Saturn") {
    // Smoother Bands
    const colors = ["#e3dccb", "#ceb886", "#dfd3a8"];
    for (let i = 0; i < h; i++) {
      ctx.fillStyle = colors[Math.floor((i / 30) % 3)];
      ctx.fillRect(0, i, w, 1);
    }
  } else if (type === "Uranus") {
    ctx.fillStyle = "#a8dfff";
    ctx.fillRect(0, 0, w, h);
  } else if (type === "Neptune") {
    ctx.fillStyle = "#4b70dd";
    ctx.fillRect(0, 0, w, h);
    // Dark spots
    ctx.fillStyle = "#2a40a3";
    ctx.beginPath();
    ctx.ellipse(w / 3, h / 3, 30, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (type === "Sun") {
    ctx.fillStyle = "#ffaa00";
    ctx.fillRect(0, 0, w, h);
    // Solar flares/texture
    ctx.fillStyle = "#ffdd44";
    for (let i = 0; i < 100; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = Math.random() * 5 + 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// --- Creator Functions ---
function createStars() {
  const starGeometry = new THREE.BufferGeometry();
  const starMaterial = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.5,
    transparent: true,
    opacity: 0.8,
  });
  const starVertices = [];
  for (let i = 0; i < 5000; i++) {
    const x = (Math.random() - 0.5) * 2000;
    const y = (Math.random() - 0.5) * 2000;
    const z = (Math.random() - 0.5) * 2000;
    starVertices.push(x, y, z);
  }
  starGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(starVertices, 3)
  );
  const stars = new THREE.Points(starGeometry, starMaterial);
  scene.add(stars);
}

function createOrbitLine(radius, parentPosition) {
  const curve = new THREE.EllipseCurve(
    0,
    0, // ax, aY
    radius,
    radius, // xRadius, yRadius
    0,
    2 * Math.PI, // aStartAngle, aEndAngle
    false, // aClockwise
    0 // aRotation
  );

  const points = curve.getPoints(64);
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = new THREE.LineBasicMaterial({
    color: 0x444444,
    transparent: true,
    opacity: 0.5,
  });
  const ellipse = new THREE.Line(geometry, material);

  // Orbits are on XZ plane, so rotate 90 deg on X
  ellipse.rotation.x = -Math.PI / 2;
  return ellipse;
}

function createBodies() {
  Object.keys(celestialData).forEach((name) => {
    const data = celestialData[name];

    // Geometry & Material
    const geometry = new THREE.SphereGeometry(data.radius, 32, 32);
    let material;

    if (name === "Sun") {
      material = new THREE.MeshBasicMaterial({
        map: createPlanetTexture("Sun"),
      });
      // Glow effect mesh (slightly larger, transparent)
      const glowGeo = new THREE.SphereGeometry(data.radius * 1.2, 32, 32);
      const glowMat = new THREE.MeshBasicMaterial({
        color: 0xffaa00,
        transparent: true,
        opacity: 0.3,
        side: THREE.BackSide,
      });
      const glow = new THREE.Mesh(glowGeo, glowMat);
      scene.add(glow);
    } else {
      material = new THREE.MeshStandardMaterial({
        map: createPlanetTexture(name),
        roughness: 0.8,
        metalness: 0.1,
      });
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.userData = { name: name, type: "body" };
    mesh.castShadow = name !== "Sun";
    mesh.receiveShadow = name !== "Sun";

    // Wrapper Group to handle orbit center easily
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    // Add Rings for Saturn
    if (data.hasRings) {
      const ringGeo = new THREE.RingGeometry(
        data.radius * 1.4,
        data.radius * 2.2,
        64
      );
      // Align texture mapping for rings
      const pos = ringGeo.attributes.position;
      const uv = ringGeo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        // Simple UV mapping for ring
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = Math.sqrt(x * x + y * y) / (data.radius * 2.2);
        uv.setXY(i, u, 0);
      }

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0xc2a278,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.8,
        roughness: 0.8,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.receiveShadow = true;
      ring.castShadow = true;
      mesh.add(ring);
    }

    // Add Orbit Line Visualization
    if (data.orbitRadius > 0) {
      const orbitLine = createOrbitLine(data.orbitRadius);
      // If parent is not scene origin, logic would need to be more complex.
      // For this simple model:
      // Sun is at 0,0,0. Earth orbits Sun. Moon orbits Earth.
      if (data.parent === "Sun") {
        scene.add(orbitLine);
      } else if (data.parent) {
        // For moon, we need a dynamic orbit line attached to Earth
        // For simplicity in v1, we add it to the Earth's parent group or handle in animate
        // We'll attach it to the parent mesh later
      }
      mesh.userData.orbitLine = orbitLine;
    }

    bodies[name] = {
      mesh: mesh,
      group: orbitGroup,
      data: data,
      angle: Math.random() * Math.PI * 2,
    };

    // Add Labels
    const labelDiv = document.createElement("div");
    labelDiv.className = "planet-label";
    labelDiv.textContent = name;
    document.getElementById("ui-layer").appendChild(labelDiv);
    labels[name] = labelDiv;

    // Parenting logic
    if (data.parent && bodies[data.parent]) {
      // This logic is handled in animate() to allow flexible world positions
      // But we add mesh to scene initially to prevent matrix issues
      scene.add(mesh);
    } else {
      scene.add(mesh);
    }
  });
}

// --- Animation Loop ---
function animate() {
  requestAnimationFrame(animate);

  // Update Physics/Positions
  Object.keys(bodies).forEach((name) => {
    const body = bodies[name];
    const data = body.data;

    // Rotation (Day/Night cycle)
    body.mesh.rotation.y += data.rotationSpeed;

    // Orbit
    if (data.orbitRadius > 0 && data.parent) {
      body.angle += data.orbitSpeed * config.orbitSpeedMultiplier;

      const parentBody = bodies[data.parent];
      const parentPos = parentBody.mesh.position;

      // Calculate position relative to parent
      const x = parentPos.x + Math.cos(body.angle) * data.orbitRadius;
      const z = parentPos.z + Math.sin(body.angle) * data.orbitRadius;

      body.mesh.position.set(x, 0, z);

      // Update Orbit Line position if it's a moon (moves with parent)
      if (body.mesh.userData.orbitLine && data.parent !== "Sun") {
        // For Moon, we can just position the orbit ring at Earth's position
        body.mesh.userData.orbitLine.position.copy(parentPos);
        if (!scene.children.includes(body.mesh.userData.orbitLine)) {
          scene.add(body.mesh.userData.orbitLine);
        }
      }
    }
  });

  // Update Labels
  Object.keys(bodies).forEach((name) => {
    const mesh = bodies[name].mesh;
    const label = labels[name];

    // Project 3D position to 2D screen
    const tempV = new THREE.Vector3();
    mesh.updateWorldMatrix(true, false);
    mesh.getWorldPosition(tempV);

    // Hide label if planet is behind camera
    tempV.project(camera);

    const x = (tempV.x * 0.5 + 0.5) * window.innerWidth;
    const y = (tempV.y * -0.5 + 0.5) * window.innerHeight;

    // Check visibility (dot product with camera direction)
    // Simple hack: if z > 1, it's behind the clipping plane
    if (tempV.z > 1) {
      label.style.display = "none";
    } else {
      label.style.display = "block";
      label.style.left = `${x}px`;
      label.style.top = `${y}px`;
    }
  });

  // Camera Smoothing (Travel)
  if (state.focusedBody) {
    const targetMesh = bodies[state.focusedBody].mesh;
    const targetPos = targetMesh.position;

    // Desired camera position: relative to planet
    const offset = new THREE.Vector3(
      state.cameraOffset.x,
      state.cameraOffset.y,
      state.cameraOffset.z
    );

    // If following the Moon, keep offset smaller
    if (state.focusedBody === "Moon") offset.multiplyScalar(0.5);

    const desiredPos = targetPos.clone().add(offset);

    // Smoothly interpolate camera position
    camera.position.lerp(desiredPos, 0.05);
    controls.target.lerp(targetPos, 0.05);
  }

  controls.update();
  renderer.render(scene, camera);
}

// --- Interaction ---
function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onMouseMove(event) {
  // Calculate mouse position in normalized device coordinates
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  // Get meshes
  const meshes = Object.values(bodies).map((b) => b.mesh);
  const intersects = raycaster.intersectObjects(meshes);

  if (intersects.length > 0) {
    document.body.style.cursor = "pointer";
  } else {
    document.body.style.cursor = "default";
  }
}

function onMouseClick(event) {
  // Don't trigger if clicking UI
  if (event.target.closest(".nav-btn") || event.target.closest("#info-panel"))
    return;

  raycaster.setFromCamera(mouse, camera);
  const meshes = Object.values(bodies).map((b) => b.mesh);
  const intersects = raycaster.intersectObjects(meshes);

  if (intersects.length > 0) {
    const object = intersects[0].object;
    const name = object.userData.name;
    focusCamera(name);
  } else {
    // Clicking empty space releases focus (optional, keeps last focus for now)
  }
}

// --- UI Logic ---
function focusCamera(name) {
  state.focusedBody = name;

  // Highlight button
  document
    .querySelectorAll(".nav-btn")
    .forEach((btn) => btn.classList.remove("active"));
  // Find button with text
  const btns = Array.from(document.querySelectorAll(".nav-btn"));
  const btn = btns.find((b) => b.textContent === name);
  if (btn) btn.classList.add("active");

  updateInfoPanel(name);
}

function setTopView() {
  state.focusedBody = null;

  // Set camera to top-down view
  camera.position.set(0, 180, 0);
  camera.lookAt(0, 0, 0);
  controls.target.set(0, 0, 0);

  // Update UI buttons
  document
    .querySelectorAll(".nav-btn")
    .forEach((btn) => btn.classList.remove("active"));
  const btns = Array.from(document.querySelectorAll(".nav-btn"));
  const btn = btns.find((b) => b.textContent === "Top View");
  if (btn) btn.classList.add("active");

  // Hide info panel as we are not focused on a specific body
  document.getElementById("info-panel").classList.remove("visible");
}

function updateInfoPanel(name) {
  const data = celestialData[name];
  const panel = document.getElementById("info-panel");
  const title = document.getElementById("panel-title");
  const content = document.getElementById("panel-content");

  title.textContent = name;

  let statsHtml = "";
  for (const [key, value] of Object.entries(data.stats)) {
    statsHtml += `<div class="stat-row"><span class="stat-label">${key}</span><span class="stat-value">${value}</span></div>`;
  }

  content.innerHTML = `
                <p>${data.description}</p>
                <div style="margin-top: 15px; border-top: 1px solid #333; padding-top: 10px;">
                    ${statsHtml}
                </div>
            `;

  panel.classList.add("visible");
}

function toggleOrbits() {
  config.showOrbits = !config.showOrbits;
  Object.values(bodies).forEach((b) => {
    if (b.mesh.userData.orbitLine) {
      b.mesh.userData.orbitLine.visible = config.showOrbits;
    }
  });
}

// Initialize
init();

// Initial Focus
focusCamera("Earth");
