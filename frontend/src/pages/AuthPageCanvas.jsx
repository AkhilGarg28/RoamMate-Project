import { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, Float, Line } from '@react-three/drei';
import * as THREE from 'three';
import gsap from 'gsap';

// Conversions from Lat/Long to 3D Cartesian coordinates on sphere
const latLongToVector3 = (lat, lon, radius) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.sin(theta),
    radius * Math.cos(phi),
    -radius * Math.sin(phi) * Math.cos(theta)
  );
};

// Procedural World Map Drawer
const drawWorldMap = (ctx, w, h) => {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, w, h);

  // Draw cyber grid
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, h);
    ctx.stroke();
  }
  for (let j = 0; j < h; j += 32) {
    ctx.beginPath();
    ctx.moveTo(0, j);
    ctx.lineTo(w, j);
    ctx.stroke();
  }

  // Continent outlines (normalized coordinate system)
  const continents = [
    // North America
    [
      [0.08, 0.20], [0.15, 0.15], [0.22, 0.12], [0.28, 0.12], [0.35, 0.22],
      [0.28, 0.38], [0.24, 0.42], [0.25, 0.48], [0.18, 0.46], [0.18, 0.38],
      [0.10, 0.32]
    ],
    // Greenland
    [
      [0.32, 0.10], [0.38, 0.08], [0.42, 0.12], [0.38, 0.18], [0.34, 0.16]
    ],
    // South America
    [
      [0.24, 0.49], [0.28, 0.52], [0.32, 0.58], [0.34, 0.65], [0.30, 0.78],
      [0.27, 0.88], [0.25, 0.88], [0.24, 0.70], [0.21, 0.58], [0.22, 0.52]
    ],
    // Africa
    [
      [0.44, 0.45], [0.49, 0.40], [0.55, 0.42], [0.60, 0.48], [0.62, 0.54],
      [0.60, 0.62], [0.56, 0.76], [0.54, 0.82], [0.52, 0.82], [0.51, 0.72],
      [0.48, 0.60], [0.43, 0.55]
    ],
    // Eurasia (Europe + Asia)
    [
      [0.40, 0.28], [0.48, 0.22], [0.54, 0.15], [0.62, 0.12], [0.72, 0.12],
      [0.82, 0.10], [0.90, 0.14], [0.94, 0.18], [0.95, 0.26], [0.90, 0.35],
      [0.86, 0.42], [0.80, 0.45], [0.76, 0.38], [0.70, 0.40], [0.66, 0.42],
      [0.60, 0.36], [0.54, 0.38], [0.46, 0.36]
    ],
    // Australia
    [
      [0.78, 0.65], [0.84, 0.62], [0.88, 0.66], [0.88, 0.72], [0.82, 0.78],
      [0.76, 0.72]
    ],
    // Japan/Islands
    [
      [0.85, 0.28], [0.87, 0.32], [0.85, 0.35], [0.83, 0.31]
    ]
  ];

  // Draw fill
  ctx.fillStyle = '#0a1020';
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 3;

  continents.forEach(poly => {
    ctx.beginPath();
    poly.forEach((pt, idx) => {
      const x = pt[0] * w;
      const y = pt[1] * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Add neon lights on borders
  ctx.shadowBlur = 10;
  ctx.shadowColor = '#00f0ff';
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 1.5;
  continents.forEach(poly => {
    ctx.beginPath();
    poly.forEach((pt, idx) => {
      const x = pt[0] * w;
      const y = pt[1] * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  });
  ctx.shadowBlur = 0; // reset

  // Draw glowing travel nodes (major hubs)
  const cities = [
    [0.22, 0.32], // New York
    [0.12, 0.36], // Los Angeles
    [0.26, 0.58], // Rio de Janeiro
    [0.48, 0.28], // London
    [0.50, 0.30], // Paris
    [0.55, 0.32], // Cairo
    [0.56, 0.68], // Cape Town
    [0.62, 0.26], // Moscow
    [0.70, 0.42], // Mumbai
    [0.78, 0.34], // Beijing
    [0.84, 0.35], // Tokyo
    [0.82, 0.70], // Sydney
  ];

  cities.forEach(([cx, cy]) => {
    const x = cx * w;
    const y = cy * h;

    // Glowing dot aura
    const grad = ctx.createRadialGradient(x, y, 1, x, y, 8);
    grad.addColorStop(0, 'rgba(56, 189, 248, 1)');
    grad.addColorStop(0.4, 'rgba(99, 102, 241, 0.5)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();

    // White core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  // Oceans Dot grid
  ctx.fillStyle = 'rgba(56, 189, 248, 0.15)';
  for (let x = 8; x < w; x += 16) {
    for (let y = 8; y < h; y += 16) {
      // Basic check: we don't draw dots inside land to keep oceans distinct
      const pixel = ctx.getImageData(x, y, 1, 1).data;
      const isLand = pixel[0] === 10 && pixel[1] === 16 && pixel[2] === 32;
      if (!isLand && Math.random() > 0.6) {
        ctx.beginPath();
        ctx.arc(x, y, 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
};

// 3D Earth Component
function Earth({ radius = 2.5 }) {
  const earthRef = useRef();

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    drawWorldMap(ctx, 1024, 512);
    return new THREE.CanvasTexture(canvas);
  }, []);

  useFrame((state) => {
    if (earthRef.current) {
      // Continuous slow rotation
      earthRef.current.rotation.y = state.clock.getElapsedTime() * 0.05;
    }
  });

  return (
    <group ref={earthRef}>
      {/* Glow Backing */}
      <mesh>
        <sphereGeometry args={[radius * 0.99, 32, 32]} />
        <meshBasicMaterial color="#02040a" />
      </mesh>
      
      {/* Textured Continents Earth */}
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshStandardMaterial 
          map={texture} 
          roughness={0.8} 
          metalness={0.6}
          bumpScale={0.05}
        />
      </mesh>

      {/* Cyber Grid Layer */}
      <mesh>
        <sphereGeometry args={[radius + 0.02, 32, 32]} />
        <meshBasicMaterial 
          color="#38bdf8" 
          wireframe 
          transparent 
          opacity={0.07} 
        />
      </mesh>
      
      {/* Outer Atmosphere Glow */}
      <mesh>
        <sphereGeometry args={[radius + 0.15, 32, 32]} />
        <meshBasicMaterial 
          color="#60a5fa" 
          transparent 
          opacity={0.05} 
          side={THREE.BackSide} 
        />
      </mesh>
    </group>
  );
}

// Neon Flight Paths
function FlightArc({ startLat, startLon, endLat, endLon, radius }) {
  const lineRef = useRef();
  const pointRef = useRef();

  const points = useMemo(() => {
    const start = latLongToVector3(startLat, startLon, radius);
    const end = latLongToVector3(endLat, endLon, radius);
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const dist = start.distanceTo(end);
    const height = radius + dist * 0.35; // height of arc based on distance
    mid.normalize().multiplyScalar(height);

    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    return curve.getPoints(40);
  }, [startLat, startLon, endLat, endLon, radius]);

  useFrame((state) => {
    if (pointRef.current) {
      // Loop moving light dot along path
      const t = (state.clock.getElapsedTime() * 0.3) % 1.0;
      const index = Math.floor(t * (points.length - 1));
      const nextIndex = Math.min(index + 1, points.length - 1);
      const subT = (t * (points.length - 1)) % 1.0;
      
      pointRef.current.position.lerpVectors(points[index], points[nextIndex], subT);
    }
  });

  return (
    <group>
      {/* Arc Line */}
      <Line
        points={points}
        color="#38bdf8"
        lineWidth={1.2}
        transparent
        opacity={0.4}
      />
      {/* Neon glowing dash */}
      <mesh ref={pointRef}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#00ffff" toneMapped={false} />
      </mesh>
    </group>
  );
}

function FlightPaths({ radius = 2.5 }) {
  const paths = [
    { startLat: 40.71, startLon: -74.00, endLat: 48.85, endLon: 2.35 },    // NY -> Paris
    { startLat: 34.05, startLon: -118.24, endLat: 35.67, endLon: 139.65 }, // LA -> Tokyo
    { startLat: 51.50, startLon: -0.12, endLat: -33.92, endLon: 18.42 },   // London -> Cape Town
    { startLat: 48.85, startLon: 2.35, endLat: 19.07, endLon: 72.87 },     // Paris -> Mumbai
    { startLat: 19.07, startLon: 72.87, endLat: -33.86, endLon: 151.20 },  // Mumbai -> Sydney
    { startLat: -33.86, startLon: 151.20, endLat: 34.05, endLon: -118.24 } // Sydney -> LA
  ];

  return (
    <group>
      {paths.map((p, idx) => (
        <FlightArc key={idx} {...p} radius={radius} />
      ))}
    </group>
  );
}

// 3D Traveler Avatar Component
function TravelerAvatar({ sceneState, focusField, mousePos }) {
  const groupRef = useRef();
  const headRef = useRef();
  const visorRef = useRef();
  const rightArmRef = useRef();
  const leftArmRef = useRef();
  const hologramMapRef = useRef();
  const platformRef1 = useRef();
  const platformRef2 = useRef();

  // Handle visor color state
  const visorColor = useMemo(() => {
    if (sceneState === 4) return new THREE.Color('#fbbf24'); // Gold success
    if (focusField === 'email') return new THREE.Color('#10b981'); // Emerald focus
    if (focusField === 'password') return new THREE.Color('#d946ef'); // Purple password
    return new THREE.Color('#00ffff'); // Cyan default
  }, [sceneState, focusField]);

  // Handle scene-based entry and landing animations
  useEffect(() => {
    if (sceneState === 0) {
      // Out of view above
      groupRef.current.position.set(-0.8, 6, 1.2);
      hologramMapRef.current.scale.set(0, 0, 0);
    } else if (sceneState === 1) {
      // Descends from above
      gsap.to(groupRef.current.position, {
        y: -0.2,
        duration: 2.5,
        ease: 'power2.out',
      });
      // Look around animation sequence
      gsap.timeline()
        .delay(1.5)
        .to(headRef.current.rotation, { y: -0.6, x: 0.1, duration: 0.8 })
        .to(headRef.current.rotation, { y: 0.6, duration: 1.0 })
        .to(headRef.current.rotation, { y: 0, x: 0, duration: 0.6 })
        .call(() => {
          // Open map
          gsap.to(hologramMapRef.current.scale, {
            x: 1, y: 1, z: 1,
            duration: 1.0,
            ease: 'back.out(1.5)'
          });
        });
    } else if (sceneState === 2) {
      // Tap hologram map animation
      gsap.timeline()
        .to(rightArmRef.current.rotation, { x: -1.2, z: -0.5, duration: 0.4 })
        .to(rightArmRef.current.position, { z: 0.35, y: 0.3, duration: 0.3 })
        .to(rightArmRef.current.position, { z: 0.2, y: 0.2, duration: 0.3 }) // Taps it
        .to(rightArmRef.current.rotation, { x: 0, z: 0, duration: 0.5 });
    } else if (sceneState === 4) {
      // Success point forward animation
      gsap.to(rightArmRef.current.rotation, {
        x: -1.6,
        y: 0,
        z: 0.4,
        duration: 0.8,
        ease: 'power3.out'
      });
      gsap.to(hologramMapRef.current.scale, {
        x: 0, y: 0, z: 0,
        duration: 0.5
      });
    }
  }, [sceneState]);

  useFrame((state) => {
    const elapsed = state.clock.getElapsedTime();

    // Concentric rings platform rotation
    if (platformRef1.current) platformRef1.current.rotation.y = elapsed * 0.5;
    if (platformRef2.current) platformRef2.current.rotation.y = -elapsed * 0.8;

    // Idle breathing (gentle scale/bobbing)
    if (groupRef.current && sceneState >= 1 && sceneState !== 4) {
      groupRef.current.position.y = -0.2 + Math.sin(elapsed * 1.8) * 0.03;
      groupRef.current.rotation.y = -0.3 + Math.sin(elapsed * 0.5) * 0.02;
    }

    // Dynamic visor color update
    if (visorRef.current) {
      visorRef.current.material.color.lerp(visorColor, 0.1);
      visorRef.current.material.emissive.lerp(visorColor, 0.1);
    }

    // Interactive targeting: point and track mouse / fields
    if (sceneState >= 3 && sceneState !== 4) {
      // 1. Head tracking
      let targetHeadRotY = 0;
      let targetHeadRotX = 0;
      let targetRightArmRotX = 0;
      let targetRightArmRotY = 0;
      let targetRightArmRotZ = 0;

      if (focusField === 'email') {
        // Look towards input (right-hand side of screen)
        targetHeadRotY = 0.6;
        targetHeadRotX = 0.05;
        
        // Point right arm towards email input
        targetRightArmRotX = -1.1;
        targetRightArmRotY = 0.5;
        targetRightArmRotZ = 0.4;
      } else if (focusField === 'password') {
        // Look towards input
        targetHeadRotY = 0.6;
        targetHeadRotX = 0.15;
        
        // Shifty posture / cover eyes/face slightly
        targetRightArmRotX = -2.2;
        targetRightArmRotY = 0.8;
        targetRightArmRotZ = 0.8;
      } else {
        // Default: Track mouse
        targetHeadRotY = mousePos.x * 0.5;
        targetHeadRotX = -mousePos.y * 0.3;
        
        // Arm relaxed side sway
        targetRightArmRotX = Math.sin(elapsed * 2.0) * 0.08;
      }

      // Smoothly lerp angles
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, targetHeadRotY, 0.1);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, targetHeadRotX, 0.1);
      
      rightArmRef.current.rotation.x = THREE.MathUtils.lerp(rightArmRef.current.rotation.x, targetRightArmRotX, 0.15);
      rightArmRef.current.rotation.y = THREE.MathUtils.lerp(rightArmRef.current.rotation.y, targetRightArmRotY, 0.15);
      rightArmRef.current.rotation.z = THREE.MathUtils.lerp(rightArmRef.current.rotation.z, targetRightArmRotZ, 0.15);
    }
  });

  return (
    <group ref={groupRef} position={[-0.8, -0.2, 1.2]} rotation={[0, -0.3, 0]}>
      {/* Floating Platform */}
      <group position={[0, -0.7, 0]}>
        {/* Outer Ring */}
        <mesh ref={platformRef1} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.7, 0.8, 32]} />
          <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.4} wireframe />
        </mesh>
        {/* Inner Ring */}
        <mesh ref={platformRef2} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[0.5, 0.55, 32]} />
          <meshBasicMaterial color="#00ffff" side={THREE.DoubleSide} transparent opacity={0.6} />
        </mesh>
        {/* Center glowing platform core */}
        <mesh position={[0, -0.05, 0]}>
          <cylinderGeometry args={[0.48, 0.48, 0.1, 32]} />
          <meshStandardMaterial color="#0c1122" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Neon Core Border */}
        <mesh position={[0, 0.01, 0]}>
          <ringGeometry args={[0.45, 0.48, 32]} />
          <meshBasicMaterial color="#60a5fa" side={THREE.DoubleSide} transparent opacity={0.8} />
        </mesh>
      </group>

      {/* Torso (Futuristic space vest) */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.45, 0.6, 0.28]} />
        <meshPhysicalMaterial 
          color="#0f172a" 
          roughness={0.1} 
          metalness={0.8} 
          transmission={0.4} 
          thickness={0.5}
        />
      </mesh>
      
      {/* Backpack (Jetpack / Travel pod) */}
      <mesh position={[0, 0.05, -0.2]}>
        <boxGeometry args={[0.3, 0.45, 0.15]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.9} />
      </mesh>
      
      {/* Head */}
      <group position={[0, 0.46, 0]}>
        <mesh ref={headRef}>
          <sphereGeometry args={[0.18, 16, 16]} />
          <meshPhysicalMaterial 
            color="#1e293b" 
            roughness={0.2} 
            metalness={0.9} 
          />
          {/* Glowing Visor (Emissive visor strip) */}
          <mesh ref={visorRef} position={[0, 0.05, 0.12]}>
            <boxGeometry args={[0.24, 0.06, 0.08]} />
            <meshStandardMaterial 
              color="#00ffff" 
              emissive="#00ffff" 
              emissiveIntensity={1.8} 
              roughness={0.1}
            />
          </mesh>
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.28, 0.22, 0]}>
        {/* Shoulder */}
        <mesh>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#475569" roughness={0.3} metalness={0.7} />
        </mesh>
        {/* Arm Segment */}
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.045, 0.04, 0.38, 8]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.8} />
        </mesh>
        {/* Glove hand */}
        <mesh position={[0, -0.42, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
      </group>

      {/* Left Arm (Holding hologram map) */}
      <group ref={leftArmRef} position={[-0.28, 0.22, 0]} rotation={[-0.4, 0.3, 0.2]}>
        {/* Shoulder */}
        <mesh>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#475569" />
        </mesh>
        {/* Arm Segment */}
        <mesh position={[0, -0.18, 0.05]} rotation={[0.4, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.04, 0.38, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        {/* Hand */}
        <mesh position={[0, -0.32, 0.12]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>

        {/* Holographic Projection Map */}
        <group ref={hologramMapRef} position={[0, -0.32, 0.45]} scale={[0,0,0]}>
          {/* Projection Cone */}
          <mesh position={[0, -0.15, -0.15]} rotation={[Math.PI / 6, 0, 0]}>
            <coneGeometry args={[0.25, 0.35, 16, 1, true]} />
            <meshBasicMaterial color="#38bdf8" side={THREE.DoubleSide} transparent opacity={0.15} wireframe />
          </mesh>
          {/* Hologram Floating Interface */}
          <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.15, 0.35, 32]} />
              <meshBasicMaterial color="#00f0ff" side={THREE.DoubleSide} transparent opacity={0.65} wireframe />
            </mesh>
            {/* Center glowing compass grid */}
            <mesh position={[0, 0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.15, 16]} />
              <meshBasicMaterial color="#00ffff" transparent opacity={0.3} />
            </mesh>
          </Float>
        </group>
      </group>

      {/* Legs (Jointed boots) */}
      <group position={[-0.14, -0.35, 0]}>
        <mesh>
          <cylinderGeometry args={[0.06, 0.055, 0.5, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, -0.28, 0.05]}>
          <boxGeometry args={[0.1, 0.08, 0.16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
      <group position={[0.14, -0.35, 0]}>
        <mesh>
          <cylinderGeometry args={[0.06, 0.055, 0.5, 8]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
        <mesh position={[0, -0.28, 0.05]}>
          <boxGeometry args={[0.1, 0.08, 0.16]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
    </group>
  );
}

// Giant Portal Component
function Portal({ sceneState }) {
  const portalRef = useRef();

  useEffect(() => {
    if (portalRef.current) {
      if (sceneState === 4) {
        // Open/expand portal
        gsap.to(portalRef.current.scale, {
          x: 10, y: 10, z: 10,
          duration: 2.0,
          ease: 'power3.out'
        });
      } else {
        portalRef.current.scale.set(0, 0, 0);
      }
    }
  }, [sceneState]);

  useFrame((state) => {
    if (portalRef.current && sceneState === 4) {
      portalRef.current.rotation.z = state.clock.getElapsedTime() * 1.5;
    }
  });

  return (
    <group ref={portalRef} position={[0, 0, -2]} scale={[0,0,0]}>
      {/* Outer portal ring */}
      <mesh>
        <torusGeometry args={[0.8, 0.08, 16, 64]} />
        <meshStandardMaterial color="#38bdf8" emissive="#00ffff" emissiveIntensity={2.5} />
      </mesh>
      {/* Swirling energy disk */}
      <mesh position={[0, 0, -0.05]}>
        <circleGeometry args={[0.78, 32]} />
        <meshBasicMaterial 
          color="#1d4ed8" 
          transparent 
          opacity={0.4} 
          wireframe 
        />
      </mesh>
      {/* Glow aura backplane */}
      <mesh position={[0, 0, -0.1]}>
        <circleGeometry args={[1.2, 32]} />
        <meshBasicMaterial 
          color="#38bdf8" 
          transparent 
          opacity={0.12} 
        />
      </mesh>
    </group>
  );
}

// Camera Rig to manage smooth panning/zooming between scenes
function CameraRig({ sceneState }) {
  const { camera } = useThree();

  useEffect(() => {
    // Control camera presets for each scene state using GSAP
    if (sceneState === 0) {
      // Scene 1: Distant orbit start
      camera.position.set(0, 0.5, 6.5);
    } else if (sceneState === 1 || sceneState === 2) {
      // Scene 2/3: Zoom in on traveler arrival
      gsap.to(camera.position, {
        x: -0.6,
        y: 0.1,
        z: 3.8,
        duration: 2.5,
        ease: 'power2.inOut',
      });
    } else if (sceneState === 3) {
      // Scene 4/5/6: Form Reveal, adjust to layout offset (traveler left, form right)
      const isMobile = window.innerWidth < 900;
      gsap.to(camera.position, {
        x: isMobile ? 0 : -0.7,
        y: isMobile ? -0.3 : 0.05,
        z: isMobile ? 4.2 : 3.0,
        duration: 2.0,
        ease: 'power2.out',
      });
    } else if (sceneState === 4) {
      // Scene 7: Success portal zoom - fly straight through
      gsap.timeline()
        .to(camera.position, {
          x: 0,
          y: 0,
          z: 0.5,
          duration: 1.5,
          ease: 'power3.in',
        })
        .to(camera.position, {
          z: -3.5,
          duration: 1.2,
          ease: 'power2.in'
        });
    }
  }, [sceneState, camera]);

  useFrame(() => {
    // Subtle float lag to make scene feel alive
    if (sceneState === 3) {
      camera.position.y += Math.sin(Date.now() * 0.001) * 0.0003;
    }
  });

  return null;
}

export default function AuthPageCanvas({ sceneState, focusField, mousePos }) {
  return (
    <div className="canvas-wrapper">
      <Canvas
        gl={{ antialias: true, alpha: false }}
        camera={{ position: [0, 0.5, 6.5], fov: 60 }}
      >
        <color attach="background" args={['#02040a']} />
        
        {/* Cinematic Lights */}
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 3, 5]} intensity={1.5} color="#60a5fa" />
        <directionalLight position={[-5, 2, -2]} intensity={0.6} color="#3b82f6" />
        <pointLight position={[0, -1, 3]} intensity={1.2} color="#00ffff" />
        <pointLight position={[-0.8, -0.6, 1.2]} intensity={1.8} color="#38bdf8" />

        {/* Space Starfield */}
        <Stars radius={100} depth={40} count={2000} factor={4} saturation={0.5} fade speed={1.2} />

        {/* Earth in the background */}
        <group position={[0.6, 0.2, -1]} scale={[1.1, 1.1, 1.1]}>
          <Earth radius={2.3} />
          <FlightPaths radius={2.3} />
        </group>

        {/* 3D Traveler Character */}
        <TravelerAvatar 
          sceneState={sceneState} 
          focusField={focusField} 
          mousePos={mousePos} 
        />

        {/* Success Portal */}
        <Portal sceneState={sceneState} />

        {/* Cinematic Camera Control */}
        <CameraRig sceneState={sceneState} />
      </Canvas>
    </div>
  );
}
