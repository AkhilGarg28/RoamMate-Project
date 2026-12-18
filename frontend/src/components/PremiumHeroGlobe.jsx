import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere, Line, Html } from '@react-three/drei';
import * as THREE from 'three';

// Convert Lat/Lng to 3D Sphere Vector
const convertLatLngToVector3 = (lat, lng, radius) => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  const x = -(radius * Math.sin(phi) * Math.sin(theta));
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.cos(theta);

  return new THREE.Vector3(x, y, z);
};

// Major travel hubs to display
const DESTINATIONS = [
  { name: 'New York', lat: 40.7128, lng: -74.0060, code: 'JFK' },
  { name: 'Paris', lat: 48.8566, lng: 2.3522, code: 'CDG' },
  { name: 'Dubai', lat: 25.2048, lng: 55.2708, code: 'DXB' },
  { name: 'Bali', lat: -8.4095, lng: 115.1889, code: 'DPS' },
  { name: 'Tokyo', lat: 35.6762, lng: 139.6503, code: 'NRT' }
];

export default function PremiumHeroGlobe() {
  const globeGroupRef = useRef();
  const radius = 2.0;

  // Slowly rotate the entire globe scene
  useFrame((state, delta) => {
    if (globeGroupRef.current) {
      globeGroupRef.current.rotation.y += delta * 0.03;
      globeGroupRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.05) * 0.1;
    }
  });

  // Calculate 3D points for each destination
  const cityNodes = useMemo(() => {
    return DESTINATIONS.map(city => ({
      ...city,
      pos: convertLatLngToVector3(city.lat, city.lng, radius)
    }));
  }, [radius]);

  // Create Bezier network arcs between cities
  const networkArcs = useMemo(() => {
    const arcs = [];
    const connections = [
      [0, 1], // NY -> Paris
      [1, 2], // Paris -> Dubai
      [2, 3], // Dubai -> Bali
      [3, 4], // Bali -> Tokyo
      [4, 0]  // Tokyo -> NY
    ];

    connections.forEach(([startIdx, endIdx]) => {
      const startNode = cityNodes[startIdx].pos;
      const endNode = cityNodes[endIdx].pos;

      // Determine an arc midpoint lifted off the surface
      const midPoint = new THREE.Vector3()
        .addVectors(startNode, endNode)
        .multiplyScalar(0.5);
      
      const distance = startNode.distanceTo(endNode);
      const lift = Math.max(0.4, distance * 0.25);
      midPoint.normalize().multiplyScalar(radius + lift);

      const curve = new THREE.CatmullRomCurve3([
        startNode,
        midPoint,
        endNode
      ]);

      const points = curve.getPoints(30);
      arcs.push({ points, curve });
    });

    return arcs;
  }, [cityNodes, radius]);

  return (
    <group ref={globeGroupRef} scale={1.2}>
      {/* Dynamic Lighting System */}
      <ambientLight intensity={0.4} />
      <directionalLight position={[5, 3, 5]} intensity={1.5} color="#38bdf8" />
      <pointLight position={[-5, -5, -3]} intensity={0.8} color="#ec4899" />
      
      {/* Core Glass Sphere */}
      <mesh>
        <sphereGeometry args={[radius, 64, 64]} />
        <meshPhysicalMaterial
          color="#0f172a"
          roughness={0.1}
          metalness={0.2}
          transmission={0.7}
          thickness={1.5}
          ior={1.2}
          transparent={true}
          opacity={0.3}
          roughnessMap={null}
        />
      </mesh>

      {/* Longitude / Latitude Glowing Lines (Thin wireframe overlay) */}
      <Sphere args={[radius + 0.01, 30, 30]}>
        <meshStandardMaterial
          color="#38bdf8"
          roughness={0.5}
          metalness={0.8}
          wireframe={true}
          transparent={true}
          opacity={0.06}
        />
      </Sphere>

      {/* Atmospheric Soft Rim Glow */}
      <Sphere args={[radius + 0.05, 32, 32]}>
        <meshBasicMaterial
          color="#818cf8"
          transparent={true}
          opacity={0.02}
          side={THREE.BackSide}
        />
      </Sphere>

      {/* City Nodes */}
      {cityNodes.map((city, idx) => (
        <group key={idx} position={city.pos}>
          {/* Glowing dot */}
          <mesh>
            <sphereGeometry args={[0.04, 16, 16]} />
            <meshBasicMaterial color="#38bdf8" />
          </mesh>

          {/* Pulse aura */}
          <mesh scale={1.5}>
            <sphereGeometry args={[0.05, 16, 16]} />
            <meshBasicMaterial color="#38bdf8" transparent={true} opacity={0.35} />
          </mesh>

          {/* Floating UI Labels using Drei Html */}
          <Html distanceFactor={6} center zIndexRange={[10, 50]}>
            <div style={{
              background: 'rgba(15, 23, 42, 0.75)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.08)',
              padding: '2px 6px',
              borderRadius: '4px',
              color: '#38bdf8',
              fontSize: '8px',
              fontWeight: 800,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
              boxShadow: '0 4px 10px rgba(0,0,0,0.3)'
            }}>
              <span>📍</span>
              <span>{city.code}</span>
            </div>
          </Html>
        </group>
      ))}

      {/* Network Flight Arcs */}
      {networkArcs.map((arc, idx) => (
        <React.Fragment key={idx}>
          {/* Glowing thin path line */}
          <Line
            points={arc.points}
            color="#818cf8"
            lineWidth={0.7}
            transparent={true}
            opacity={0.25}
          />
          <TravelerDot curve={arc.curve} />
        </React.Fragment>
      ))}
    </group>
  );
}

// Glowing dot moving along bezier curve paths
function TravelerDot({ curve }) {
  const dotRef = useRef();

  useFrame((state) => {
    if (dotRef.current) {
      // Loop point progress based on clock time
      const time = state.clock.getElapsedTime();
      const progress = (time * 0.1) % 1.0;
      
      const newPos = curve.getPointAt(progress);
      dotRef.current.position.copy(newPos);
    }
  });

  return (
    <mesh ref={dotRef}>
      <sphereGeometry args={[0.025, 8, 8]} />
      <meshBasicMaterial color="#ec4899" />
    </mesh>
  );
}
