import { useRef, useMemo, useState, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Stars, Html, Line, Sphere } from "@react-three/drei";
import * as THREE from "three";

// Convert lat/lng to 3D position on sphere
const latLngToVector3 = (lat: number, lng: number, radius: number): THREE.Vector3 => {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
};

// City coordinates database
const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  "tokyo": { lat: 35.6762, lng: 139.6503 },
  "paris": { lat: 48.8566, lng: 2.3522 },
  "new york": { lat: 40.7128, lng: -74.0060 },
  "london": { lat: 51.5074, lng: -0.1278 },
  "dubai": { lat: 25.2048, lng: 55.2708 },
  "sydney": { lat: -33.8688, lng: 151.2093 },
  "singapore": { lat: 1.3521, lng: 103.8198 },
  "hong kong": { lat: 22.3193, lng: 114.1694 },
  "rome": { lat: 41.9028, lng: 12.4964 },
  "barcelona": { lat: 41.3851, lng: 2.1734 },
  "bali": { lat: -8.3405, lng: 115.0920 },
  "maldives": { lat: 3.2028, lng: 73.2207 },
  "iceland": { lat: 64.9631, lng: -19.0208 },
  "cairo": { lat: 30.0444, lng: 31.2357 },
  "cape town": { lat: -33.9249, lng: 18.4241 },
  "rio de janeiro": { lat: -22.9068, lng: -43.1729 },
  "los angeles": { lat: 34.0522, lng: -118.2437 },
  "san francisco": { lat: 37.7749, lng: -122.4194 },
  "bangkok": { lat: 13.7563, lng: 100.5018 },
  "istanbul": { lat: 41.0082, lng: 28.9784 },
  "amsterdam": { lat: 52.3676, lng: 4.9041 },
  "berlin": { lat: 52.5200, lng: 13.4050 },
  "vienna": { lat: 48.2082, lng: 16.3738 },
  "prague": { lat: 50.0755, lng: 14.4378 },
  "kyoto": { lat: 35.0116, lng: 135.7681 },
  "seoul": { lat: 37.5665, lng: 126.9780 },
  "mumbai": { lat: 19.0760, lng: 72.8777 },
  "marrakech": { lat: 31.6295, lng: -7.9811 },
  "santorini": { lat: 36.3932, lng: 25.4615 },
  "machu picchu": { lat: -13.1631, lng: -72.5450 },
};

// Find coordinates for a destination
const findCoordinates = (destination: string): { lat: number; lng: number } | null => {
  const normalized = destination.toLowerCase();
  for (const [city, coords] of Object.entries(cityCoordinates)) {
    if (normalized.includes(city) || city.includes(normalized)) {
      return coords;
    }
  }
  // Default to a random interesting location if not found
  const cities = Object.values(cityCoordinates);
  return cities[Math.floor(Math.random() * cities.length)];
};

// Glowing destination marker
const GlowingMarker = ({ 
  position, 
  label, 
  day, 
  isActive,
  onClick 
}: { 
  position: THREE.Vector3; 
  label: string; 
  day: number;
  isActive: boolean;
  onClick: () => void;
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.scale.setScalar(
        1 + Math.sin(state.clock.elapsedTime * 2 + day) * 0.15
      );
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.5;
      ringRef.current.scale.setScalar(
        1.5 + Math.sin(state.clock.elapsedTime * 1.5) * 0.2
      );
    }
  });

  return (
    <group position={position}>
      {/* Outer ring */}
      <mesh 
        ref={ringRef}
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <ringGeometry args={[0.08, 0.1, 32]} />
        <meshBasicMaterial 
          color={isActive ? "#f472b6" : "#8b5cf6"} 
          transparent 
          opacity={0.8}
          side={THREE.DoubleSide}
        />
      </mesh>
      
      {/* Inner glowing sphere */}
      <mesh ref={meshRef}>
        <sphereGeometry args={[0.05, 16, 16]} />
        <meshBasicMaterial color={isActive ? "#ec4899" : "#a78bfa"} />
      </mesh>
      
      {/* Point light for glow effect */}
      <pointLight 
        color={isActive ? "#ec4899" : "#8b5cf6"} 
        intensity={isActive ? 2 : 1} 
        distance={0.5} 
      />
      
      {/* Label */}
      {(hovered || isActive) && (
        <Html
          position={[0, 0.15, 0]}
          center
          style={{
            pointerEvents: 'none',
            transition: 'opacity 0.3s',
          }}
        >
          <div className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-semibold whitespace-nowrap shadow-lg shadow-violet-500/50">
            Day {day}: {label}
          </div>
        </Html>
      )}
    </group>
  );
};

// Animated flight path between points
const FlightPath = ({ 
  start, 
  end, 
  progress,
  delay = 0 
}: { 
  start: THREE.Vector3; 
  end: THREE.Vector3;
  progress: number;
  delay?: number;
}) => {
  const curvePoints = useMemo(() => {
    const midPoint = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5)
      .normalize()
      .multiplyScalar(2.3); // Arc height
    
    const curve = new THREE.QuadraticBezierCurve3(start, midPoint, end);
    return curve.getPoints(50);
  }, [start, end]);

  const animatedPoints = useMemo(() => {
    const effectiveProgress = Math.max(0, Math.min(1, (progress - delay) / (1 - delay)));
    const numPoints = Math.floor(curvePoints.length * effectiveProgress);
    return curvePoints.slice(0, Math.max(2, numPoints));
  }, [curvePoints, progress, delay]);

  if (animatedPoints.length < 2) return null;

  return (
    <>
      {/* Main path */}
      <Line
        points={animatedPoints}
        color="#a78bfa"
        lineWidth={2}
        transparent
        opacity={0.8}
      />
      {/* Glow effect */}
      <Line
        points={animatedPoints}
        color="#8b5cf6"
        lineWidth={4}
        transparent
        opacity={0.3}
      />
    </>
  );
};

// Animated airplane along path
const AnimatedPlane = ({ 
  start, 
  end, 
  progress 
}: { 
  start: THREE.Vector3; 
  end: THREE.Vector3;
  progress: number;
}) => {
  const planeRef = useRef<THREE.Mesh>(null);
  
  const { position, rotation } = useMemo(() => {
    const midPoint = new THREE.Vector3()
      .addVectors(start, end)
      .multiplyScalar(0.5)
      .normalize()
      .multiplyScalar(2.3);
    
    const curve = new THREE.QuadraticBezierCurve3(start, midPoint, end);
    const pos = curve.getPoint(progress);
    const tangent = curve.getTangent(progress);
    
    return { 
      position: pos, 
      rotation: Math.atan2(tangent.x, tangent.z)
    };
  }, [start, end, progress]);

  useFrame(() => {
    if (planeRef.current) {
      planeRef.current.position.copy(position);
      planeRef.current.rotation.y = rotation;
    }
  });

  return (
    <mesh ref={planeRef} scale={0.03}>
      <coneGeometry args={[1, 2, 4]} />
      <meshBasicMaterial color="#f472b6" />
    </mesh>
  );
};

// Particle field around globe
const ParticleField = () => {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 200;
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const radius = 2.5 + Math.random() * 0.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      pos[i * 3 + 2] = radius * Math.cos(phi);
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.015}
        color="#a78bfa"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
};

// Main Earth globe
const Earth = ({ 
  destinations,
  activeDay,
  onMarkerClick
}: { 
  destinations: Array<{ day: number; location: string }>;
  activeDay: number | null;
  onMarkerClick: (day: number) => void;
}) => {
  const earthRef = useRef<THREE.Mesh>(null);
  const atmosphereRef = useRef<THREE.Mesh>(null);
  const [pathProgress, setPathProgress] = useState(0);

  useFrame((state) => {
    if (earthRef.current) {
      earthRef.current.rotation.y = state.clock.elapsedTime * 0.05;
    }
    if (atmosphereRef.current) {
      atmosphereRef.current.rotation.y = state.clock.elapsedTime * 0.03;
    }
  });

  // Animate path progress
  useEffect(() => {
    setPathProgress(0);
    const interval = setInterval(() => {
      setPathProgress(prev => {
        if (prev >= 1) {
          clearInterval(interval);
          return 1;
        }
        return prev + 0.02;
      });
    }, 50);
    return () => clearInterval(interval);
  }, [destinations]);

  // Calculate marker positions
  const markers = useMemo(() => {
    return destinations.map(dest => {
      const coords = findCoordinates(dest.location);
      if (!coords) return null;
      return {
        position: latLngToVector3(coords.lat, coords.lng, 2),
        label: dest.location,
        day: dest.day,
      };
    }).filter(Boolean) as Array<{ position: THREE.Vector3; label: string; day: number }>;
  }, [destinations]);

  return (
    <group>
      {/* Earth sphere with gradient effect */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshStandardMaterial
          color="#1e1b4b"
          roughness={0.8}
          metalness={0.2}
        />
      </mesh>

      {/* Grid lines on earth */}
      <mesh>
        <sphereGeometry args={[2.01, 32, 32]} />
        <meshBasicMaterial
          color="#4c1d95"
          wireframe
          transparent
          opacity={0.15}
        />
      </mesh>

      {/* Atmosphere glow */}
      <mesh ref={atmosphereRef} scale={1.15}>
        <sphereGeometry args={[2, 64, 64]} />
        <meshBasicMaterial
          color="#8b5cf6"
          transparent
          opacity={0.08}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Outer atmosphere */}
      <Sphere args={[2.3, 64, 64]} scale={1}>
        <meshBasicMaterial
          color="#a78bfa"
          transparent
          opacity={0.03}
          side={THREE.BackSide}
        />
      </Sphere>

      {/* Flight paths between destinations */}
      {markers.length > 1 && markers.map((marker, index) => {
        if (index === 0) return null;
        const prevMarker = markers[index - 1];
        const delay = (index - 1) / (markers.length - 1) * 0.5;
        return (
          <group key={`path-${index}`}>
            <FlightPath
              start={prevMarker.position}
              end={marker.position}
              progress={pathProgress}
              delay={delay}
            />
            {pathProgress > delay + 0.3 && pathProgress < delay + 0.7 && (
              <AnimatedPlane
                start={prevMarker.position}
                end={marker.position}
                progress={(pathProgress - delay - 0.3) / 0.4}
              />
            )}
          </group>
        );
      })}

      {/* Destination markers */}
      {markers.map((marker) => (
        <GlowingMarker
          key={`marker-${marker.day}`}
          position={marker.position}
          label={marker.label}
          day={marker.day}
          isActive={activeDay === marker.day}
          onClick={() => onMarkerClick(marker.day)}
        />
      ))}

      {/* Particle field */}
      <ParticleField />
    </group>
  );
};

// Camera controller for smooth auto-rotation
const CameraController = () => {
  const { camera } = useThree();
  
  useFrame((state) => {
    camera.position.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.5 + 5;
    camera.position.z = Math.cos(state.clock.elapsedTime * 0.1) * 0.5 + 5;
    camera.lookAt(0, 0, 0);
  });
  
  return null;
};

interface InteractiveGlobeProps {
  destinations: Array<{ day: number; location: string }>;
  activeDay: number | null;
  onDaySelect: (day: number) => void;
}

const InteractiveGlobe = ({ destinations, activeDay, onDaySelect }: InteractiveGlobeProps) => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient || destinations.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-slate-900 to-violet-950 rounded-xl">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-violet-500/20 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full bg-violet-500/50 animate-pulse" />
          </div>
          <p className="text-violet-300 text-sm">Generate a trip to see your journey</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative rounded-xl overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-violet-950 to-slate-900" />
      
      {/* Canvas */}
      <Canvas
        camera={{ position: [5, 2, 5], fov: 45 }}
        style={{ background: 'transparent' }}
      >
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={0.5} />
        <pointLight position={[-10, -10, -10]} intensity={0.3} color="#4c1d95" />
        
        <Stars
          radius={100}
          depth={50}
          count={3000}
          factor={4}
          saturation={0}
          fade
          speed={0.5}
        />
        
        <Earth 
          destinations={destinations}
          activeDay={activeDay}
          onMarkerClick={onDaySelect}
        />
        
        <OrbitControls
          enableZoom={true}
          enablePan={false}
          minDistance={4}
          maxDistance={10}
          autoRotate
          autoRotateSpeed={0.5}
        />
      </Canvas>

      {/* Legend overlay */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="bg-black/50 backdrop-blur-sm rounded-lg px-3 py-2 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-violet-500 animate-pulse" />
            <span className="text-xs text-white/80">Destinations</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-0.5 bg-gradient-to-r from-violet-500 to-pink-500" />
            <span className="text-xs text-white/80">Flight Path</span>
          </div>
        </div>
        <div className="bg-black/50 backdrop-blur-sm rounded-lg px-3 py-2">
          <span className="text-xs text-white/80">Drag to explore • Scroll to zoom</span>
        </div>
      </div>
    </div>
  );
};

export default InteractiveGlobe;
