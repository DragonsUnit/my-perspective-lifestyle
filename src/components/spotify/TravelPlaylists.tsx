import { useState } from "react";
import { motion } from "framer-motion";
import { Music2, Headphones } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface Playlist {
  id: string;
  name: string;
  vibe: string;
  // Spotify playlist ID (open.spotify.com/playlist/<id>)
  spotifyId: string;
}

const PLAYLISTS: Playlist[] = [
  {
    id: "skyhigh",
    name: "Sky High",
    vibe: "Cinematic, calm — perfect at cruising altitude",
    spotifyId: "37i9dQZF1DWZd79rJ6a7lp",
  },
  {
    id: "wanderlust",
    name: "Wanderlust",
    vibe: "Indie folk for window-seat daydreams",
    spotifyId: "37i9dQZF1DX4sWSpwq3LiO",
  },
  {
    id: "jetset",
    name: "Jet Set Lounge",
    vibe: "Smooth chill beats for layovers",
    spotifyId: "37i9dQZF1DX0SM0LYsmbMT",
  },
  {
    id: "takeoff",
    name: "Takeoff Energy",
    vibe: "Upbeat tracks for a confident departure",
    spotifyId: "37i9dQZF1DX76Wlfdnj7AP",
  },
  {
    id: "deepfocus",
    name: "Deep Focus",
    vibe: "Productive listening at 30,000 ft",
    spotifyId: "37i9dQZF1DWZeKCadgRdKQ",
  },
  {
    id: "sleep",
    name: "Sleep",
    vibe: "Drift off on long-haul flights",
    spotifyId: "37i9dQZF1DWZd79rJ6a7lp",
  },
];

export default function TravelPlaylists() {
  const [active, setActive] = useState<Playlist>(PLAYLISTS[0]);

  return (
    <Card className="p-6 bg-card/60 backdrop-blur-md border-border/50">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <Headphones className="w-5 h-5 text-primary-foreground" />
        </div>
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
            className="gap-1.5"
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
        transition={{ duration: 0.3 }}
      >
        <p className="text-sm text-muted-foreground mb-3 italic">
          {active.vibe}
        </p>
        <div className="rounded-xl overflow-hidden border border-border/50">
          <iframe
            title={active.name}
            src={`https://open.spotify.com/embed/playlist/${active.spotifyId}?utm_source=lovable&theme=0`}
            width="100%"
            height="380"
            frameBorder={0}
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
          />
        </div>
      </motion.div>
    </Card>
  );
}
