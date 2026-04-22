import { useEffect, useRef, useState, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

/* ── Glowing orb that follows scroll progress ── */
const ScrollOrb = ({ progress }: { progress: number }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const targetY = useRef(0);

  useFrame((state) => {
    if (!meshRef.current || !glowRef.current) return;
    // Map progress (0-1) to Y position (top to bottom)
    targetY.current = (0.5 - progress) * 8;
    // Smooth lerp
    meshRef.current.position.y += (targetY.current - meshRef.current.position.y) * 0.12;
    glowRef.current.position.y = meshRef.current.position.y;

    // Pulse
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.08;
    meshRef.current.scale.setScalar(pulse);
    glowRef.current.scale.setScalar(pulse * 2.2);

    // Rotate
    meshRef.current.rotation.y += 0.02;
    meshRef.current.rotation.x += 0.01;
  });

  return (
    <group>
      {/* Outer glow */}
      <mesh ref={glowRef}>
        <sphereGeometry args={[0.35, 32, 32]} />
        <meshBasicMaterial color="#a78bfa" transparent opacity={0.15} />
      </mesh>
      {/* Core orb */}
      <mesh ref={meshRef}>
        <icosahedronGeometry args={[0.3, 1]} />
        <meshStandardMaterial
          color="#8b5cf6"
          emissive="#8b5cf6"
          emissiveIntensity={1.5}
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>
    </group>
  );
};

/* ── Vertical particle trail ── */
const ParticleTrail = ({ progress }: { progress: number }) => {
  const pointsRef = useRef<THREE.Points>(null);
  const count = 80;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.6;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 9;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
    }
    return arr;
  }, []);

  useFrame((state) => {
    if (!pointsRef.current) return;
    const positions = pointsRef.current.geometry.attributes.position
      .array as Float32Array;
    const orbY = (0.5 - progress) * 8;

    for (let i = 0; i < count; i++) {
      // Drift particles toward orb position with sine sway
      positions[i * 3 + 1] += 0.01;
      if (positions[i * 3 + 1] > 4.5) positions[i * 3 + 1] = -4.5;
      positions[i * 3] = Math.sin(state.clock.elapsedTime + i * 0.3) * 0.2;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.1;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
          count={count}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.06}
        color="#c4b5fd"
        transparent
        opacity={0.7}
        sizeAttenuation
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/* ── Track line (glowing column) ── */
const TrackLine = ({ progress }: { progress: number }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!ref.current) return;
    const mat = ref.current.material as THREE.MeshBasicMaterial;
    mat.opacity = 0.2 + progress * 0.3;
  });
  return (
    <mesh ref={ref}>
      <cylinderGeometry args={[0.02, 0.02, 9, 8]} />
      <meshBasicMaterial color="#8b5cf6" transparent opacity={0.2} />
    </mesh>
  );
};

/* ── Main scrollbar component ── */
export const ThreeScrollbar = () => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const hideTimeout = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      setProgress(Math.min(1, Math.max(0, p)));
      setVisible(true);
      clearTimeout(hideTimeout.current);
      hideTimeout.current = setTimeout(() => setVisible(false), 1500);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      clearTimeout(hideTimeout.current);
    };
  }, []);

  // Click-to-jump on track
  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientY - rect.top) / rect.height;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: max * ratio, behavior: "smooth" });
  };

  return (
    <div
      onClick={handleTrackClick}
      className={`fixed right-2 top-1/2 -translate-y-1/2 z-50 w-10 h-[60vh] cursor-pointer transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-30 hover:opacity-100"
      }`}
      style={{ pointerEvents: "auto" }}
      aria-label="Scroll progress"
    >
      <Canvas
        camera={{ position: [0, 0, 5], fov: 50 }}
        gl={{ alpha: true, antialias: true }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.4} />
        <pointLight position={[2, 0, 3]} intensity={1.5} color="#a78bfa" />
        <TrackLine progress={progress} />
        <ParticleTrail progress={progress} />
        <ScrollOrb progress={progress} />
      </Canvas>

      {/* Progress percentage */}
      <div className="absolute -left-12 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-primary/70 tabular-nums select-none">
        {Math.round(progress * 100)}%
      </div>
    </div>
  );
};

export default ThreeScrollbar;
