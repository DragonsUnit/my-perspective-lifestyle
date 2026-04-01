import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, OrbitControls, Stars } from "@react-three/drei";
import * as THREE from "three";

const Globe = () => {
  const globeRef = useRef<THREE.Mesh>(null);
  const wireRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (globeRef.current) globeRef.current.rotation.y = t * 0.08;
    if (wireRef.current) wireRef.current.rotation.y = t * 0.08;
    if (glowRef.current) {
      glowRef.current.rotation.y = t * 0.05;
      glowRef.current.scale.setScalar(1 + Math.sin(t * 0.5) * 0.02);
    }
  });

  return (
    <group>
      <mesh ref={globeRef}>
        <sphereGeometry args={[1.8, 64, 64]} />
        <meshStandardMaterial color="#134e4a" roughness={0.7} metalness={0.3} />
      </mesh>
      <mesh ref={wireRef}>
        <sphereGeometry args={[1.82, 24, 24]} />
        <meshBasicMaterial color="#0d9488" wireframe transparent opacity={0.2} />
      </mesh>
      <mesh ref={glowRef} scale={1.15}>
        <sphereGeometry args={[1.8, 64, 64]} />
        <meshBasicMaterial color="#14b8a6" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>
    </group>
  );
};

const OrbitRing = ({ radius, color, speed, tilt }: { radius: number; color: string; speed: number; tilt: number }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.z = state.clock.elapsedTime * speed;
  });
  return (
    <mesh ref={ref} rotation={[tilt, 0, 0]}>
      <torusGeometry args={[radius, 0.008, 16, 100]} />
      <meshBasicMaterial color={color} transparent opacity={0.25} />
    </mesh>
  );
};

const TravelPin = ({ lat, lng, label }: { lat: number; lng: number; label: string }) => {
  const ref = useRef<THREE.Mesh>(null);
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const r = 1.85;
  const x = -(r * Math.sin(phi) * Math.cos(theta));
  const z = r * Math.sin(phi) * Math.sin(theta);
  const y = r * Math.cos(phi);

  useFrame((state) => {
    if (ref.current) {
      ref.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 2) * 0.3);
    }
  });

  return (
    <group>
      <mesh ref={ref} position={[x, y, z]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color="#f97316" />
      </mesh>
      <pointLight position={[x, y, z]} color="#f97316" intensity={0.8} distance={0.5} />
    </group>
  );
};

const destinations = [
  { lat: 48.86, lng: 2.35 }, { lat: 35.68, lng: 139.65 }, { lat: -8.34, lng: 115.09 },
  { lat: 36.39, lng: 25.46 }, { lat: 40.71, lng: -74.01 }, { lat: 25.20, lng: 55.27 },
  { lat: -33.87, lng: 151.21 }, { lat: 1.35, lng: 103.82 },
];

const AnimatedGlobe3D = ({ className = "" }: { className?: string }) => {
  const [ready, setReady] = useState(false);
  useEffect(() => { setReady(true); }, []);
  if (!ready) return null;

  return (
    <div className={`w-full h-full ${className}`}>
      <Canvas camera={{ position: [0, 1.5, 5], fov: 40 }} style={{ background: "transparent" }}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[5, 3, 5]} intensity={0.5} />
        <pointLight position={[-5, -3, -5]} intensity={0.2} color="#f97316" />
        
        <Stars radius={80} depth={40} count={2000} factor={3} saturation={0.3} fade speed={0.3} />
        
        <Float speed={0.5} rotationIntensity={0.1} floatIntensity={0.3}>
          <Globe />
          {destinations.map((d, i) => (
            <TravelPin key={i} lat={d.lat} lng={d.lng} label="" />
          ))}
        </Float>
        
        <OrbitRing radius={2.8} color="#0d9488" speed={0.15} tilt={0.3} />
        <OrbitRing radius={3.3} color="#f97316" speed={-0.1} tilt={-0.5} />
        
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.3} />
      </Canvas>
    </div>
  );
};

export default AnimatedGlobe3D;
