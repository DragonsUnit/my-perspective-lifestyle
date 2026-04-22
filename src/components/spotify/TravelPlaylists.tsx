import { useState, useRef, useMemo, Suspense } from "react";
import { motion } from "framer-motion";
import { Music2, Headphones } from "lucide-react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Stars } from "@react-three/drei";
import * as THREE from "three";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Playlist {
  id: string;
  name: string;
  vibe: string;
  spotifyId: string;
  hue: number;
}

const PLAYLISTS: Playlist[] = [
  { id: "skyhigh", name: "Sky High", vibe: "Cinematic, calm — perfect at cruising altitude", spotifyId: "37i9dQZF1DWZd79rJ6a7lp", hue: 200 },
  { id: "wanderlust", name: "Wanderlust", vibe: "Indie folk for window-seat daydreams", spotifyId: "37i9dQZF1DX4sWSpwq3LiO", hue: 30 },
  { id: "jetset", name: "Jet Set Lounge", vibe: "Smooth chill beats for layovers", spotifyId: "37i9dQZF1DX0SM0LYsmbMT", hue: 280 },
  { id: "takeoff", name: "Takeoff Energy", vibe: "Upbeat tracks for a confident departure", spotifyId: "37i9dQZF1DX76Wlfdnj7AP", hue: 0 },
  { id: "deepfocus", name: "Deep Focus", vibe: "Productive listening at 30,000 ft", spotifyId: "37i9dQZF1DWZeKCadgRdKQ", hue: 170 },
  { id: "sleep", name: "Sleep", vibe: "Drift off on long-haul flights", spotifyId: "37i9dQZF1DWZd79rJ6a7lp", hue: 240 },
];

const PulsingSphere = ({ color }: { color: string }) => {
  const ref = useRef<THREE.Mesh>(null);
  const inner = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ref.current) {
      ref.current.rotation.y = t * 0.2;
      ref.current.rotation.x = Math.sin(t * 0.3) * 0.2;
      const s = 1 + Math.sin(t * 1.5) * 0.08 + Math.sin(t * 3.2) * 0.04;
      ref.current.scale.setScalar(s);
    }
    if (inner.current) {
      inner.current.rotation.y = -t * 0.15;
      inner.current.rotation.z = t * 0.1;
    }
  });
  return (
    <group>
      <mesh ref={ref}>
        <icosahedronGeometry args={[1.2, 2]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.5} />
      </mesh>
      <mesh ref={inner}>
        <icosahedronGeometry args={[0.7, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.3} />
      </mesh>
    </group>
  );
};

const EqualizerBars = ({ color }: { color: string }) => {
  const group = useRef<THREE.Group>(null);
  const count = 32;
  const bars = useMemo(() => Array.from({ length: count }, (_, i) => i), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.rotation.y = t * 0.1;
      group.current.children.forEach((bar, i) => {
        const h = 0.3 + Math.abs(Math.sin(t * 2 + i * 0.4)) * 0.8;
        bar.scale.y = h;
      });
    }
  });
  return (
    <group ref={group}>
      {bars.map((i) => {
        const angle = (i / count) * Math.PI * 2;
        const r = 2.2;
        return (
          <mesh key={i} position={[Math.cos(angle) * r, 0, Math.sin(angle) * r]}>
            <boxGeometry args={[0.05, 0.5, 0.05]} />
            <meshBasicMaterial color={color} transparent opacity={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};

const FloatingNotes = ({ color }: { color: string }) => {
  const ref = useRef<THREE.Points>(null);
  const count = 200;
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 10;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return pos;
  }, []);
  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.05;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.04} color={color} transparent opacity={0.6} sizeAttenuation />
    </points>
  );
};

const Scene = ({ hue }: { hue: number }) => {
  const color = `hsl(${hue}, 80%, 60%)`;
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} color={color} intensity={1} />
      <Stars radius={30} depth={20} count={800} factor={2} saturation={0.5} fade speed={0.4} />
      <Float speed={1} rotationIntensity={0.3} floatIntensity={0.5}>
        <PulsingSphere color={color} />
      </Float>
      <EqualizerBars color={color} />
      <FloatingNotes color={color} />
    </>
  );
};

export default function TravelPlaylists() {
  const [active, setActive] = useState<Playlist>(PLAYLISTS[0]);

  return (
    <Card className="relative overflow-hidden bg-card/60 backdrop-blur-md border-border/50">
      <div className="absolute inset-0 pointer-events-none opacity-70">
        <Suspense fallback={null}>
          <Canvas camera={{ position: [0, 0, 5], fov: 55 }} style={{ background: "transparent" }}>
            <Scene hue={active.hue} />
          </Canvas>
        </Suspense>
        <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/10 to-background/60" />
      </div>

      <div className="relative p-6">
        <div className="flex items-center gap-3 mb-5">
          <motion.div
            animate={{ rotate: [0, 8, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg"
          >
            <Headphones className="w-5 h-5 text-primary-foreground" />
          </motion.div>
          <div>
            <h3 className="font-semibold text-lg">In-flight Playlists</h3>
            <p className="text-xs text-muted-foreground">
              Curated soundtracks for every leg of your journey
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {PLAYLISTS.map((p) => (
            <Button
              key={p.id}
              variant={active.id === p.id ? "default" : "outline"}
              size="sm"
              onClick={() => setActive(p)}
              className="gap-1.5 backdrop-blur-sm"
            >
              <Music2 className="w-3.5 h-3.5" />
              {p.name}
            </Button>
          ))}
        </div>

        <motion.div
          key={active.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <p className="text-sm text-muted-foreground mb-3 italic">{active.vibe}</p>
          <div className="rounded-xl overflow-hidden border border-border/50 shadow-2xl">
            <iframe
              title={active.name}
              src={`https://open.spotify.com/embed/playlist/${active.spotifyId}?utm_source=lovable&theme=0`}
              width="100%"
              height="380"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        </motion.div>
      </div>
    </Card>
  );
}
