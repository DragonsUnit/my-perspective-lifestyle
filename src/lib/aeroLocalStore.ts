/**
 * AeroLocalStore — IndexedDB-backed privacy-first local storage
 * All personal memories, moods, voice data, preferences stored on-device.
 * No data leaves the device unless user opts into encrypted cloud backup.
 */

const DB_NAME = "aero_local";
const DB_VERSION = 2;

interface AeroPreference {
  id: string;
  tripId?: string;
  destination?: string;
  category: string; // "activity" | "food" | "time_of_day" | "pace" | "accommodation" | "transport"
  key: string;
  value: string;
  score: number; // positive = liked, negative = disliked
  context?: Record<string, any>;
  createdAt: string;
}

interface AeroMemory {
  id: string;
  tripId?: string;
  destination?: string;
  type: "mood" | "voice_note" | "activity" | "preference" | "insight";
  content: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

interface AeroLearningPattern {
  id: string;
  patternType: string; // "time_preference" | "activity_preference" | "food_preference" | "energy_pattern"
  destination?: string;
  data: Record<string, any>;
  confidence: number; // 0-1
  tripCount: number;
  lastUpdated: string;
}

interface AeroVoiceEntry {
  id: string;
  transcript: string;
  duration: number;
  mood?: string;
  createdAt: string;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains("preferences")) {
        const prefStore = db.createObjectStore("preferences", { keyPath: "id" });
        prefStore.createIndex("category", "category", { unique: false });
        prefStore.createIndex("destination", "destination", { unique: false });
        prefStore.createIndex("tripId", "tripId", { unique: false });
      }
      
      if (!db.objectStoreNames.contains("memories")) {
        const memStore = db.createObjectStore("memories", { keyPath: "id" });
        memStore.createIndex("type", "type", { unique: false });
        memStore.createIndex("tripId", "tripId", { unique: false });
        memStore.createIndex("destination", "destination", { unique: false });
      }
      
      if (!db.objectStoreNames.contains("patterns")) {
        const patStore = db.createObjectStore("patterns", { keyPath: "id" });
        patStore.createIndex("patternType", "patternType", { unique: false });
        patStore.createIndex("destination", "destination", { unique: false });
      }
      
      if (!db.objectStoreNames.contains("voice_entries")) {
        const voiceStore = db.createObjectStore("voice_entries", { keyPath: "id" });
        voiceStore.createIndex("createdAt", "createdAt", { unique: false });
      }

      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "key" });
      }
    };
  });
}

async function txHelper<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getAllFromStore<T>(storeName: string): Promise<T[]> {
  return txHelper(storeName, "readonly", (s) => s.getAll());
}

async function getByIndex<T>(storeName: string, indexName: string, value: IDBValidKey): Promise<T[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const idx = tx.objectStore(storeName).index(indexName);
    const req = idx.getAll(value);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

// ─── Preferences ───
export async function savePreference(pref: Omit<AeroPreference, "id" | "createdAt">): Promise<void> {
  const entry: AeroPreference = { ...pref, id: generateId(), createdAt: new Date().toISOString() };
  await txHelper("preferences", "readwrite", (s) => s.put(entry));
}

export async function getPreferences(category?: string): Promise<AeroPreference[]> {
  if (category) return getByIndex("preferences", "category", category);
  return getAllFromStore("preferences");
}

export async function getPreferencesForDestination(destination: string): Promise<AeroPreference[]> {
  return getByIndex("preferences", "destination", destination);
}

// ─── Memories ───
export async function saveMemory(mem: Omit<AeroMemory, "id" | "createdAt">): Promise<void> {
  const entry: AeroMemory = { ...mem, id: generateId(), createdAt: new Date().toISOString() };
  await txHelper("memories", "readwrite", (s) => s.put(entry));
}

export async function getMemories(type?: string): Promise<AeroMemory[]> {
  if (type) return getByIndex("memories", "type", type);
  return getAllFromStore("memories");
}

export async function getMemoriesForDestination(dest: string): Promise<AeroMemory[]> {
  return getByIndex("memories", "destination", dest);
}

// ─── Learning Patterns ───
export async function saveLearningPattern(pattern: Omit<AeroLearningPattern, "id" | "lastUpdated">): Promise<void> {
  const entry: AeroLearningPattern = { ...pattern, id: generateId(), lastUpdated: new Date().toISOString() };
  await txHelper("patterns", "readwrite", (s) => s.put(entry));
}

export async function getLearningPatterns(patternType?: string): Promise<AeroLearningPattern[]> {
  if (patternType) return getByIndex("patterns", "patternType", patternType);
  return getAllFromStore("patterns");
}

export async function updateLearningPattern(id: string, updates: Partial<AeroLearningPattern>): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("patterns", "readwrite");
    const store = tx.objectStore("patterns");
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      if (getReq.result) {
        const updated = { ...getReq.result, ...updates, lastUpdated: new Date().toISOString() };
        store.put(updated);
        resolve();
      } else {
        reject(new Error("Pattern not found"));
      }
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

// ─── Voice Entries ───
export async function saveVoiceEntry(entry: Omit<AeroVoiceEntry, "id" | "createdAt">): Promise<void> {
  const voiceEntry: AeroVoiceEntry = { ...entry, id: generateId(), createdAt: new Date().toISOString() };
  await txHelper("voice_entries", "readwrite", (s) => s.put(voiceEntry));
}

export async function getVoiceEntries(): Promise<AeroVoiceEntry[]> {
  return getAllFromStore("voice_entries");
}

// ─── Settings ───
export async function setSetting(key: string, value: any): Promise<void> {
  await txHelper("settings", "readwrite", (s) => s.put({ key, value }));
}

export async function getSetting<T = any>(key: string): Promise<T | null> {
  const result = await txHelper<any>("settings", "readonly", (s) => s.get(key));
  return result?.value ?? null;
}

// ─── Data management ───
export async function exportAllData(): Promise<Record<string, any>> {
  const [preferences, memories, patterns, voiceEntries] = await Promise.all([
    getAllFromStore("preferences"),
    getAllFromStore("memories"),
    getAllFromStore("patterns"),
    getAllFromStore("voice_entries"),
  ]);
  return { preferences, memories, patterns, voiceEntries, exportedAt: new Date().toISOString() };
}

export async function clearAllData(): Promise<void> {
  const db = await openDB();
  const storeNames = ["preferences", "memories", "patterns", "voice_entries", "settings"];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeNames, "readwrite");
    storeNames.forEach((name) => tx.objectStore(name).clear());
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStorageStats(): Promise<{
  preferences: number;
  memories: number;
  patterns: number;
  voiceEntries: number;
  estimatedSizeKB: number;
}> {
  const [preferences, memories, patterns, voiceEntries] = await Promise.all([
    getAllFromStore("preferences"),
    getAllFromStore("memories"),
    getAllFromStore("patterns"),
    getAllFromStore("voice_entries"),
  ]);
  const raw = JSON.stringify({ preferences, memories, patterns, voiceEntries });
  return {
    preferences: (preferences as any[]).length,
    memories: (memories as any[]).length,
    patterns: (patterns as any[]).length,
    voiceEntries: (voiceEntries as any[]).length,
    estimatedSizeKB: Math.round(new Blob([raw]).size / 1024),
  };
}

// ─── Offline rule engine ───
export interface OfflineSuggestion {
  title: string;
  description: string;
  reason: string;
  confidence: number;
  type: string;
}

export async function getOfflineSuggestions(context: {
  mood: string;
  energyLevel: number;
  destination?: string;
  timeOfDay?: string;
}): Promise<OfflineSuggestion[]> {
  const { mood, energyLevel, destination, timeOfDay } = context;
  const suggestions: OfflineSuggestion[] = [];

  // Get destination-specific preferences
  const destPrefs = destination ? await getPreferencesForDestination(destination) : [];
  const allPatterns = await getLearningPatterns();
  const allPrefs = await getPreferences();

  // Group preferences by score
  const likedActivities = allPrefs
    .filter((p) => p.score > 0 && p.category === "activity")
    .sort((a, b) => b.score - a.score);

  const dislikedActivities = allPrefs
    .filter((p) => p.score < 0 && p.category === "activity")
    .map((p) => p.key);

  // Destination-specific memories
  if (destination && destPrefs.length > 0) {
    const topPref = destPrefs.sort((a, b) => b.score - a.score)[0];
    if (topPref) {
      suggestions.push({
        title: topPref.value,
        description: `You enjoyed this last time in ${destination}`,
        reason: `Last time in ${destination} you preferred ${topPref.value} — I prioritized that this time`,
        confidence: Math.min(0.95, 0.5 + topPref.score * 0.1),
        type: topPref.category,
      });
    }
  }

  // Energy-based suggestions
  if (energyLevel <= 3) {
    const calmPrefs = allPrefs.filter((p) => p.score > 0 && (p.context as any)?.energyRequired === "low");
    if (calmPrefs.length > 0) {
      suggestions.push({
        title: calmPrefs[0].value,
        description: "Low-energy activity matching your preferences",
        reason: "Your energy is low — suggesting calm activities you've enjoyed before",
        confidence: 0.8,
        type: "activity",
      });
    } else {
      suggestions.push({
        title: "Quiet café or rest spot",
        description: "Take a break and recharge",
        reason: `You've walked a lot and energy is at ${energyLevel}/10 — nearby quiet spot?`,
        confidence: 0.7,
        type: "rest",
      });
    }
  }

  // Time-based patterns
  const timePatterns = allPatterns.filter((p) => p.patternType === "time_preference");
  const hour = timeOfDay ? parseInt(timeOfDay.split(":")[0]) : new Date().getHours();
  
  if (hour >= 16 && hour <= 19) {
    const sunsetPref = likedActivities.find((p) => p.key.toLowerCase().includes("sunset") || p.value.toLowerCase().includes("sunset"));
    if (sunsetPref) {
      suggestions.push({
        title: "Sunset activity",
        description: sunsetPref.value,
        reason: "You tend to enjoy sunset activities around this time",
        confidence: 0.85,
        type: "activity",
      });
    }
  }

  // Mood-based
  const moodMap: Record<string, string[]> = {
    energetic: ["adventure", "hiking", "sports", "exploration"],
    happy: ["social", "dining", "markets", "tours"],
    relaxed: ["spa", "beach", "reading", "café"],
    tired: ["rest", "café", "room service", "meditation"],
    stressed: ["nature", "spa", "quiet walk", "yoga"],
    neutral: ["sightseeing", "local food", "walking tour"],
  };

  const moodActivities = moodMap[mood] || moodMap.neutral;
  const matchedPrefs = likedActivities.filter((p) =>
    moodActivities.some((a) => p.key.toLowerCase().includes(a) || p.value.toLowerCase().includes(a))
  );

  if (matchedPrefs.length > 0 && suggestions.length < 4) {
    suggestions.push({
      title: matchedPrefs[0].value,
      description: `Matches your ${mood} mood`,
      reason: `When you're feeling ${mood}, you've enjoyed ${matchedPrefs[0].value} before`,
      confidence: 0.75,
      type: "activity",
    });
  }

  // Fallback generic suggestions if no history
  if (suggestions.length === 0) {
    const fallbacks = moodActivities.slice(0, 2).map((activity) => ({
      title: activity.charAt(0).toUpperCase() + activity.slice(1),
      description: `A ${activity} activity could be great right now`,
      reason: `Based on your ${mood} mood and energy level of ${energyLevel}/10`,
      confidence: 0.5,
      type: "suggestion",
    }));
    suggestions.push(...fallbacks);
  }

  return suggestions
    .filter((s) => !dislikedActivities.includes(s.title.toLowerCase()))
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);
}

// ─── Cross-trip learning ───
export async function learnFromActivity(activity: {
  destination: string;
  tripId: string;
  activityName: string;
  category: string;
  liked: boolean;
  energyRequired?: string;
  timeOfDay?: string;
}): Promise<void> {
  // Save as preference
  await savePreference({
    tripId: activity.tripId,
    destination: activity.destination,
    category: activity.category,
    key: activity.activityName.toLowerCase(),
    value: activity.activityName,
    score: activity.liked ? 1 : -1,
    context: {
      energyRequired: activity.energyRequired,
      timeOfDay: activity.timeOfDay,
    },
  });

  // Update or create learning pattern
  const patterns = await getLearningPatterns(activity.category);
  const existing = patterns.find(
    (p) => p.data?.activityName?.toLowerCase() === activity.activityName.toLowerCase()
  );

  if (existing) {
    await updateLearningPattern(existing.id, {
      confidence: Math.min(1, existing.confidence + (activity.liked ? 0.1 : -0.15)),
      tripCount: existing.tripCount + 1,
      data: {
        ...existing.data,
        lastDestination: activity.destination,
        lastLiked: activity.liked,
        destinations: [...(existing.data.destinations || []), activity.destination],
      },
    });
  } else {
    await saveLearningPattern({
      patternType: activity.category,
      destination: activity.destination,
      data: {
        activityName: activity.activityName,
        liked: activity.liked,
        destinations: [activity.destination],
      },
      confidence: activity.liked ? 0.6 : 0.3,
      tripCount: 1,
    });
  }

  // Save memory
  await saveMemory({
    tripId: activity.tripId,
    destination: activity.destination,
    type: "preference",
    content: `${activity.liked ? "Enjoyed" : "Didn't enjoy"} ${activity.activityName} in ${activity.destination}`,
    metadata: activity,
  });
}

export async function getCrossTripInsights(destination?: string): Promise<string[]> {
  const patterns = await getLearningPatterns();
  const insights: string[] = [];

  const highConfidence = patterns.filter((p) => p.confidence >= 0.7 && p.tripCount >= 2);

  for (const pattern of highConfidence.slice(0, 5)) {
    const name = pattern.data?.activityName || "this activity";
    const dests = (pattern.data?.destinations || []) as string[];
    const uniqueDests = [...new Set(dests)];

    if (destination && uniqueDests.includes(destination)) {
      insights.push(`Last time in ${destination} you preferred ${name} — I prioritized that this time`);
    } else if (uniqueDests.length > 1) {
      insights.push(`Across ${uniqueDests.length} trips, you've consistently enjoyed ${name}`);
    } else if (uniqueDests.length === 1) {
      insights.push(`In ${uniqueDests[0]}, you really liked ${name} — want to try something similar?`);
    }
  }

  // Energy patterns
  const energyPatterns = patterns.filter((p) => p.patternType === "energy_pattern");
  if (energyPatterns.length > 0) {
    const avgEnergy = energyPatterns.reduce((sum, p) => sum + (p.data?.avgEnergy || 5), 0) / energyPatterns.length;
    if (avgEnergy < 4) {
      insights.push("You tend to have lower energy while traveling — I'll suggest more relaxed options first");
    } else if (avgEnergy > 7) {
      insights.push("You're usually high-energy on trips — I'll prioritize active adventures");
    }
  }

  return insights;
}

export type { AeroPreference, AeroMemory, AeroLearningPattern, AeroVoiceEntry };
