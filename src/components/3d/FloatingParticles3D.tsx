import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import * as THREE from "three";

const AnimatedSphere = ({ position, color, speed, size }: { position: [number, number, number]; color: string; speed: number; size: number }) => {
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.position.y = position[1] + Math.sin(state.clock.elapsedTime * speed) * 0.5;
      ref.current.position.x = position[0] + Math.cos(state.clock.elapsedTime * speed * 0.7) * 0.3;
      ref.current.rotation.x = state.clock.elapsedTime * 0.2;
      ref.current.rotation.z = state.clock.elapsedTime * 0.1;
    }
  });

  return (
    <Float speed={speed} rotationIntensity={0.5} floatIntensity={0.5}>
      <mesh ref={ref} position={position}>
        <icosahedronGeometry args={[size, 1]} />
        <meshStandardMaterial
          color={color}
          transparent
          opacity={0.6}
          roughness={0.2}
          metalness={0.8}
          wireframe
        />
      </mesh>
      <pointLight position={position} color={color} intensity={0.5} distance={3} />
    </Float>
  );
};

const GlowRing = ({ radius, color, speed }: { radius: number; color: string; speed: number }) => {
  const ref = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = state.clock.elapsedTime * speed * 0.3;
      ref.current.rotation.y = state.clock.elapsedTime * speed * 0.2;
      ref.current.rotation.z = state.clock.elapsedTime * speed * 0.1;
    }
  });

  return (
    <mesh ref={ref}>
      <torusGeometry args={[radius, 0.02, 16, 100]} />
      <meshBasicMaterial color={color} transparent opacity={0.3} />
    </mesh>
  );
};

const FloatingDots = () => {
  const ref = useRef<THREE.Points>(null);
  const count = 500;
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 15;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.02;
      ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.01) * 0.1;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.03} color="#4db8a4" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
};

interface FloatingParticles3DProps {
  variant?: "hero" | "dashboard" | "minimal";
  className?: string;
}

const FloatingParticles3D = ({ variant = "hero", className = "" }: FloatingParticles3DProps) => {
  const spheres = useMemo(() => {
    if (variant === "minimal") {
      return [
        { position: [2, 1, -2] as [number, number, number], color: "#0d9488", speed: 0.8, size: 0.3 },
        { position: [-2, -1, -1] as [number, number, number], color: "#f97316", speed: 0.6, size: 0.2 },
      ];
    }
    return [
      { position: [3, 1.5, -3] as [number, number, number], color: "#0d9488", speed: 0.8, size: 0.4 },
      { position: [-3, -1, -2] as [number, number, number], color: "#f97316", speed: 0.6, size: 0.35 },
      { position: [1, -2, -4] as [number, number, number], color: "#ef4444", speed: 1.0, size: 0.25 },
      { position: [-2, 2, -1] as [number, number, number], color: "#8b5cf6", speed: 0.5, size: 0.3 },
      { position: [0, 0, -5] as [number, number, number], color: "#06b6d4", speed: 0.7, size: 0.5 },
    ];
  }, [variant]);

  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}>
      <Canvas camera={{ position: [0, 0, 6], fov: 60 }} style={{ background: "transparent" }}>
        <ambientLight intensity={0.3} />
        <directionalLight position={[5, 5, 5]} intensity={0.4} />
        
        {variant !== "minimal" && (
          <Stars radius={50} depth={30} count={1500} factor={3} saturation={0.5} fade speed={0.3} />
        )}
        
        {spheres.map((sphere, i) => (
          <AnimatedSphere key={i} {...sphere} />
        ))}
        
        <GlowRing radius={2.5} color="#0d9488" speed={0.3} />
        {variant === "hero" && (
          <>
            <GlowRing radius={3.5} color="#f97316" speed={0.2} />
            <GlowRing radius={4.5} color="#8b5cf6" speed={0.15} />
          </>
        )}
        
        <FloatingDots />
      </Canvas>
    </div>
  );
};

export default FloatingParticles3D;
