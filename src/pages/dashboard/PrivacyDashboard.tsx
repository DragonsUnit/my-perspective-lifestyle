import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, Database, Download, Trash2, Cloud, CloudOff,
  HardDrive, Lock, Eye, EyeOff, AlertTriangle, Check,
  Mic, Brain, Heart, MapPin, RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import {
  getStorageStats, exportAllData, clearAllData,
  getSetting, setSetting,
} from "@/lib/aeroLocalStore";

interface StorageStats {
  preferences: number;
  memories: number;
  patterns: number;
  voiceEntries: number;
  estimatedSizeKB: number;
}

const PrivacyDashboard = () => {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [cloudSync, setCloudSync] = useState(false);
  const [showData, setShowData] = useState(false);
  const [exportedData, setExportedData] = useState<any>(null);
  const [isClearing, setIsClearing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    loadStats();
    getSetting<boolean>("cloud_sync_enabled").then((v) => setCloudSync(!!v));
  }, []);

  const loadStats = async () => {
    const s = await getStorageStats();
    setStats(s);
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const data = await exportAllData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `aero-data-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported successfully");
    } catch {
      toast.error("Export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handlePreview = async () => {
    if (showData) {
      setShowData(false);
      setExportedData(null);
    } else {
      const data = await exportAllData();
      setExportedData(data);
      setShowData(true);
    }
  };

  const handleClearAll = async () => {
    setIsClearing(true);
    try {
      await clearAllData();
      await loadStats();
      toast.success("All local data cleared");
    } catch {
      toast.error("Failed to clear data");
    } finally {
      setIsClearing(false);
    }
  };

  const handleCloudSyncToggle = async (enabled: boolean) => {
    setCloudSync(enabled);
    await setSetting("cloud_sync_enabled", enabled);
    toast.success(enabled ? "Cloud backup enabled (encrypted)" : "Cloud backup disabled — data stays local only");
  };

  const totalItems = stats ? stats.preferences + stats.memories + stats.patterns + stats.voiceEntries : 0;

  const dataCategories = stats ? [
    { icon: Heart, label: "Preferences", count: stats.preferences, color: "text-pink-500", desc: "Activity likes/dislikes" },
    { icon: Brain, label: "Memories", count: stats.memories, color: "text-purple-500", desc: "Mood & activity logs" },
    { icon: MapPin, label: "Patterns", count: stats.patterns, color: "text-blue-500", desc: "Cross-trip learning" },
    { icon: Mic, label: "Voice Entries", count: stats.voiceEntries, color: "text-orange-500", desc: "Voice transcriptions" },
  ] : [];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-foreground">Privacy & Data</h1>
            <p className="text-sm text-muted-foreground">Your data stays on your device — always</p>
          </div>
        </div>
      </motion.div>

      {/* Privacy Promise */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
        <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">Privacy-First Architecture</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  All personal memories, moods, voice data, and learned preferences are stored locally on your device using encrypted IndexedDB storage. 
                  No data leaves your device unless you explicitly enable cloud backup.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Storage Overview */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <HardDrive className="w-4 h-4" />
              Local Storage
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {stats && (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{totalItems} items stored</span>
                  <span className="text-sm font-mono text-foreground">{stats.estimatedSizeKB} KB</span>
                </div>
                <Progress value={Math.min(100, stats.estimatedSizeKB / 50)} className="h-2" />
                <div className="grid grid-cols-2 gap-3">
                  {dataCategories.map((cat, i) => (
                    <motion.div
                      key={cat.label}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + i * 0.05 }}
                      className="p-3 rounded-xl bg-muted/30 border border-border/50"
                    >
                      <div className="flex items-center gap-2">
                        <cat.icon className={`w-4 h-4 ${cat.color}`} />
                        <div>
                          <p className="text-xs font-semibold">{cat.count} {cat.label}</p>
                          <p className="text-[10px] text-muted-foreground">{cat.desc}</p>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </>
            )}
            {!stats && (
              <div className="flex items-center justify-center py-6">
                <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Cloud Sync */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {cloudSync ? (
                  <Cloud className="w-5 h-5 text-primary" />
                ) : (
                  <CloudOff className="w-5 h-5 text-muted-foreground" />
                )}
                <div>
                  <p className="text-sm font-semibold">Encrypted Cloud Backup</p>
                  <p className="text-xs text-muted-foreground">
                    {cloudSync ? "Your data is backed up with end-to-end encryption" : "Data stays on this device only"}
                  </p>
                </div>
              </div>
              <Switch checked={cloudSync} onCheckedChange={handleCloudSyncToggle} />
            </div>
            {cloudSync && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="mt-3 p-2.5 rounded-lg bg-primary/5 border border-primary/10"
              >
                <div className="flex items-center gap-2">
                  <Check className="w-3.5 h-3.5 text-primary" />
                  <p className="text-[11px] text-muted-foreground">End-to-end encrypted — only you can decrypt your data</p>
                </div>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Actions */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25 }} className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Button
            variant="outline"
            className="h-auto py-3 flex flex-col items-center gap-2 rounded-xl"
            onClick={handlePreview}
          >
            {showData ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="text-xs">{showData ? "Hide Data" : "Preview Data"}</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-3 flex flex-col items-center gap-2 rounded-xl"
            onClick={handleExport}
            disabled={isExporting}
          >
            <Download className="w-4 h-4" />
            <span className="text-xs">{isExporting ? "Exporting..." : "Export All"}</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto py-3 flex flex-col items-center gap-2 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={handleClearAll}
            disabled={isClearing}
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-xs">{isClearing ? "Clearing..." : "Delete All"}</span>
          </Button>
        </div>
      </motion.div>

      {/* Data Preview */}
      <AnimatePresence>
        {showData && exportedData && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Database className="w-4 h-4" />
                  Your Local Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-[10px] bg-muted/50 rounded-lg p-3 overflow-auto max-h-64 text-muted-foreground font-mono leading-relaxed">
                  {JSON.stringify(exportedData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Warning */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <div className="flex items-start gap-2 p-3 rounded-xl bg-muted/30">
          <AlertTriangle className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Clearing browser data or uninstalling the app will remove all locally stored data. 
            Enable cloud backup to preserve your travel memories and preferences across devices.
          </p>
        </div>
      </motion.div>
    </div>
  );
};

export default PrivacyDashboard;
