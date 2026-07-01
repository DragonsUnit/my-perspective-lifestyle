import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { 
  Bell, Globe, Lock, Moon, Shield, Smartphone, 
  Mail, Eye, EyeOff, Trash2, ChevronRight, Sparkles
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { getScrollbarStyle, setScrollbarStyle, type ScrollbarStyle } from "@/lib/scrollbarStyle";

const Settings = () => {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    pushNotifications: false,
    marketingEmails: false,
    twoFactor: false,
    darkMode: false,
  });

  const [scrollbar, setScrollbar] = useState<ScrollbarStyle>(getScrollbarStyle());

  useEffect(() => {
    setScrollbarStyle(scrollbar);
  }, [scrollbar]);

  const toggleSetting = (key: keyof typeof settings) => {
    setSettings({ ...settings, [key]: !settings[key] });
  };


  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="font-display font-bold text-2xl text-foreground mb-1">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences</p>
      </div>

      {/* Notifications */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-card border border-border rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Bell className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-foreground">Notifications</h2>
            <p className="text-sm text-muted-foreground">How you receive updates</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-muted-foreground" />
              <div>
                <Label className="text-foreground">Email Notifications</Label>
                <p className="text-xs text-muted-foreground">Receive booking confirmations and updates</p>
              </div>
            </div>
            <Switch
              checked={settings.emailNotifications}
              onCheckedChange={() => toggleSetting("emailNotifications")}
            />
          </div>

          <div className="flex items-center justify-between py-3 border-b border-border">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-muted-foreground" />
              <div>
                <Label className="text-foreground">Push Notifications</Label>
                <p className="text-xs text-muted-foreground">Get notified on your device</p>
              </div>
            </div>
            <Switch
              checked={settings.pushNotifications}
              onCheckedChange={() => toggleSetting("pushNotifications")}
            />
          </div>

          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-3">
              <Globe className="w-5 h-5 text-muted-foreground" />
              <div>
                <Label className="text-foreground">Marketing Emails</Label>
                <p className="text-xs text-muted-foreground">Deals and promotional offers</p>
              </div>
            </div>
            <Switch
              checked={settings.marketingEmails}
              onCheckedChange={() => toggleSetting("marketingEmails")}
            />
          </div>
        </div>
      </motion.div>

      {/* Appearance */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="bg-card border border-border rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-accent" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-foreground">Appearance</h2>
            <p className="text-sm text-muted-foreground">Personalize how the app feels</p>
          </div>
        </div>

        <div className="space-y-3">
          <Label className="text-foreground">Scrollbar style</Label>
          <p className="text-xs text-muted-foreground -mt-1">Pick a look that never feels disturbing.</p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            {(["subtle", "bold"] as ScrollbarStyle[]).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setScrollbar(opt)}
                className={cn(
                  "relative rounded-xl border p-4 text-left transition-all",
                  scrollbar === opt
                    ? "border-primary bg-primary/5 shadow-sm"
                    : "border-border hover:border-primary/40 hover:bg-muted/50"
                )}
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-foreground capitalize">{opt}</span>
                  <span
                    className={cn(
                      "w-4 h-4 rounded-full border-2 transition-colors",
                      scrollbar === opt ? "border-primary bg-primary" : "border-muted-foreground/40"
                    )}
                  />
                </div>
                <div className="h-14 rounded-lg bg-muted/40 relative overflow-hidden">
                  <div
                    className={cn(
                      "absolute right-2 top-2 bottom-2 rounded-full",
                      opt === "subtle"
                        ? "w-[3px] bg-muted-foreground/40"
                        : "w-[8px] bg-gradient-to-b from-primary to-accent shadow-[0_0_10px_hsl(var(--primary)/0.5)]"
                    )}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {opt === "subtle" ? "Thin & calm" : "Vivid gradient with glow"}
                </p>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Security */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-card border border-border rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center">
            <Shield className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-foreground">Security</h2>
            <p className="text-sm text-muted-foreground">Protect your account</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-border">
            <div className="flex items-center gap-3">
              <Lock className="w-5 h-5 text-muted-foreground" />
              <div>
                <Label className="text-foreground">Two-Factor Authentication</Label>
                <p className="text-xs text-muted-foreground">Add an extra layer of security</p>
              </div>
            </div>
            <Switch
              checked={settings.twoFactor}
              onCheckedChange={() => toggleSetting("twoFactor")}
            />
          </div>

          <button className="flex items-center justify-between w-full py-3 border-b border-border group">
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 text-muted-foreground" />
              <div className="text-left">
                <p className="text-foreground font-medium">Change Password</p>
                <p className="text-xs text-muted-foreground">Update your password regularly</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>

          <button className="flex items-center justify-between w-full py-3 group">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-muted-foreground" />
              <div className="text-left">
                <p className="text-foreground font-medium">Active Sessions</p>
                <p className="text-xs text-muted-foreground">Manage your logged-in devices</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>
        </div>
      </motion.div>

      {/* Danger Zone */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-red-500/5 border border-red-500/20 rounded-2xl p-6"
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
            <Trash2 className="w-5 h-5 text-red-500" />
          </div>
          <div>
            <h2 className="font-display font-semibold text-lg text-foreground">Danger Zone</h2>
            <p className="text-sm text-muted-foreground">Irreversible actions</p>
          </div>
        </div>

        <button className="flex items-center justify-between w-full py-3 group">
          <div className="flex items-center gap-3">
            <Trash2 className="w-5 h-5 text-red-500" />
            <div className="text-left">
              <p className="text-red-500 font-medium">Delete Account</p>
              <p className="text-xs text-muted-foreground">Permanently delete your account and data</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-red-500 group-hover:translate-x-1 transition-transform" />
        </button>
      </motion.div>
    </div>
  );
};

export default Settings;
