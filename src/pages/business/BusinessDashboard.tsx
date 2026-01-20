import { useState, useEffect } from "react";
import { useOutletContext, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  DollarSign, 
  Calendar, 
  Star, 
  TrendingUp, 
  Package,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  Users,
  Sparkles,
  Plus,
  Bell
} from "lucide-react";
import { format } from "date-fns";

interface ContextType {
  user: any;
  profile: any;
}

interface Booking {
  id: string;
  booking_reference: string;
  customer_name: string;
  booking_date: string;
  total_amount: number;
  status: string;
  created_at: string;
}

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export default function BusinessDashboard() {
  const { profile } = useOutletContext<ContextType>();
  const [recentBookings, setRecentBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [servicesCount, setServicesCount] = useState(0);
  const [todayBookings, setTodayBookings] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (profile?.id) {
      fetchDashboardData();
      subscribeToBookings();
    }
  }, [profile?.id]);

  const fetchDashboardData = async () => {
    try {
      // Fetch recent bookings
      const { data: bookings } = await supabase
        .from("business_bookings")
        .select("*")
        .eq("business_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(5);

      setRecentBookings(bookings || []);

      // Fetch services count
      const { count } = await supabase
        .from("business_services")
        .select("*", { count: "exact", head: true })
        .eq("business_id", profile.id);

      setServicesCount(count || 0);

      // Fetch today's bookings
      const today = new Date().toISOString().split("T")[0];
      const { count: todayCount } = await supabase
        .from("business_bookings")
        .select("*", { count: "exact", head: true })
        .eq("business_id", profile.id)
        .eq("booking_date", today);

      setTodayBookings(todayCount || 0);

      // Fetch notifications
      const { data: notifs } = await supabase
        .from("business_notifications")
        .select("*")
        .eq("business_id", profile.id)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(5);

      setNotifications(notifs || []);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const subscribeToBookings = () => {
    const channel = supabase
      .channel("business_bookings_realtime")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "business_bookings",
          filter: `business_id=eq.${profile.id}`
        },
        (payload) => {
          setRecentBookings((prev) => [payload.new as Booking, ...prev.slice(0, 4)]);
          setTodayBookings((prev) => prev + 1);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "pending": return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case "completed": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "cancelled": return "bg-red-500/10 text-red-600 border-red-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const stats = [
    {
      title: "Total Revenue",
      value: `$${(profile?.total_revenue || 0).toLocaleString()}`,
      change: "+12.5%",
      trend: "up",
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-500/10"
    },
    {
      title: "Total Bookings",
      value: profile?.total_bookings || 0,
      change: "+8.2%",
      trend: "up",
      icon: Calendar,
      color: "text-blue-600",
      bgColor: "bg-blue-500/10"
    },
    {
      title: "Average Rating",
      value: (profile?.average_rating || 0).toFixed(1),
      change: "+0.3",
      trend: "up",
      icon: Star,
      color: "text-yellow-600",
      bgColor: "bg-yellow-500/10"
    },
    {
      title: "Active Services",
      value: servicesCount,
      change: `${todayBookings} today`,
      trend: "neutral",
      icon: Package,
      color: "text-purple-600",
      bgColor: "bg-purple-500/10"
    },
  ];

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">
            Welcome back, {profile?.business_name}! 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Here's what's happening with your business today.
          </p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link to="/business/services/new">
              <Plus className="w-4 h-4 mr-2" />
              Add Service
            </Link>
          </Button>
          <Button asChild>
            <Link to="/business/ai-pricing">
              <Sparkles className="w-4 h-4 mr-2" />
              AI Insights
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className={`p-3 rounded-xl ${stat.bgColor}`}>
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <div className="flex items-center gap-1 text-sm">
                    {stat.trend === "up" ? (
                      <ArrowUpRight className="w-4 h-4 text-green-500" />
                    ) : stat.trend === "down" ? (
                      <ArrowDownRight className="w-4 h-4 text-red-500" />
                    ) : null}
                    <span className={stat.trend === "up" ? "text-green-600" : stat.trend === "down" ? "text-red-600" : "text-muted-foreground"}>
                      {stat.change}
                    </span>
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Bookings */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Recent Bookings
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link to="/business/bookings">View All</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
                  ))}
                </div>
              ) : recentBookings.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 mx-auto text-muted-foreground/50" />
                  <p className="mt-2 text-muted-foreground">No bookings yet</p>
                  <p className="text-sm text-muted-foreground">
                    When customers book your services, they'll appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentBookings.map((booking) => (
                    <motion.div
                      key={booking.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{booking.customer_name}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{booking.booking_reference}</span>
                            <span>•</span>
                            <span>{format(new Date(booking.booking_date), "MMM d, yyyy")}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">${booking.total_amount}</p>
                        <Badge variant="outline" className={getStatusColor(booking.status)}>
                          {booking.status}
                        </Badge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Notifications & Quick Actions */}
        <div className="space-y-6">
          {/* Notifications */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notifications
              </CardTitle>
              {notifications.length > 0 && (
                <Badge>{notifications.length}</Badge>
              )}
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No new notifications
                </p>
              ) : (
                <div className="space-y-3">
                  {notifications.slice(0, 3).map((notif) => (
                    <div key={notif.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                      <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                      <div>
                        <p className="font-medium text-sm">{notif.title}</p>
                        <p className="text-xs text-muted-foreground">{notif.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link to="/business/services/new">
                  <Plus className="w-4 h-4 mr-2" />
                  Add New Service
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link to="/business/promotions/new">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Create Promotion
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link to="/business/availability">
                  <Clock className="w-4 h-4 mr-2" />
                  Manage Availability
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
