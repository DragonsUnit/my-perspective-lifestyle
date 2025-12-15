import { useState } from "react";
import { motion } from "framer-motion";
import { Bell, Check, Plane, Gift, Tag, Info, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: "booking" | "promo" | "info";
  title: string;
  message: string;
  time: string;
  read: boolean;
}

const sampleNotifications: Notification[] = [
  {
    id: "1",
    type: "booking",
    title: "Booking Confirmed",
    message: "Your trip to Santorini has been confirmed! Check your email for details.",
    time: "2 hours ago",
    read: false,
  },
  {
    id: "2",
    type: "promo",
    title: "Flash Sale: 30% Off",
    message: "Limited time offer on Maldives packages. Book before midnight!",
    time: "5 hours ago",
    read: false,
  },
  {
    id: "3",
    type: "info",
    title: "Travel Advisory",
    message: "Updated entry requirements for Japan. Please review before your trip.",
    time: "1 day ago",
    read: true,
  },
  {
    id: "4",
    type: "booking",
    title: "Trip Reminder",
    message: "Your adventure to Swiss Alps starts in 7 days. Time to pack!",
    time: "2 days ago",
    read: true,
  },
];

const typeConfig = {
  booking: { icon: Plane, color: "text-primary", bg: "bg-primary/10" },
  promo: { icon: Tag, color: "text-secondary", bg: "bg-secondary/10" },
  info: { icon: Info, color: "text-accent", bg: "bg-accent/10" },
};

const Notifications = () => {
  const [notifications, setNotifications] = useState(sampleNotifications);

  const markAllRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const markAsRead = (id: string) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-2xl text-foreground mb-1">Notifications</h1>
          <p className="text-muted-foreground">
            {unreadCount > 0 ? `You have ${unreadCount} unread notifications` : "You're all caught up!"}
          </p>
        </div>
        {unreadCount > 0 && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={markAllRead}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </motion.button>
        )}
      </div>

      {notifications.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-2xl p-12 text-center"
        >
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
            <Bell className="w-10 h-10 text-muted-foreground" />
          </div>
          <h3 className="font-display font-bold text-xl text-foreground mb-2">No notifications</h3>
          <p className="text-muted-foreground">We'll notify you when something important happens</p>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {notifications.map((notification, index) => {
            const config = typeConfig[notification.type];
            const Icon = config.icon;

            return (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                onClick={() => markAsRead(notification.id)}
                className={cn(
                  "flex gap-4 p-4 rounded-xl border transition-all cursor-pointer",
                  notification.read
                    ? "bg-card border-border"
                    : "bg-primary/5 border-primary/20 hover:bg-primary/10"
                )}
              >
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shrink-0", config.bg)}>
                  <Icon className={cn("w-6 h-6", config.color)} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h4 className="font-semibold text-foreground">{notification.title}</h4>
                    {!notification.read && (
                      <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-2" />
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>
                  <p className="text-xs text-muted-foreground">{notification.time}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Notifications;
