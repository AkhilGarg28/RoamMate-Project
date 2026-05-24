import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';

export default function MapGlobe(props) {
  const globeRef = useRef();
  
  // Rotate the globe slowly and smoothly
  useFrame((state, delta) => {
    if (globeRef.current) {
      globeRef.current.rotation.y += delta * 0.05;
      globeRef.current.rotation.x += delta * 0.02;
    }
  });

  return (
    <group {...props}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1.5} color="#38bdf8" />
      <pointLight position={[-10, -10, -10]} intensity={1} color="#818cf8" />
      
      {/* Outer wireframe - greatly reduced segments for performance */}
      <Sphere ref={globeRef} args={[2.5, 32, 32]}>
        <meshStandardMaterial
          color="#0f172a"
          roughness={0.4}
          metalness={0.8}
          wireframe={true}
          transparent={true}
          opacity={0.6}
        />
      </Sphere>
      
      {/* Inner solid core to hide back wireframes nicely */}
      <Sphere args={[2.45, 24, 24]}>
        <meshStandardMaterial color="#020617" roughness={0.8} metalness={0.2} />
      </Sphere>
    </group>
  );
}
