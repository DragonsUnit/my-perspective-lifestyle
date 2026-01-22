import { useState, useEffect, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart
} from "recharts";
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Package,
  Users,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  BarChart3,
  PieChartIcon,
  Activity
} from "lucide-react";
import { format, subDays, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, parseISO, isWithinInterval } from "date-fns";

interface ContextType {
  user: any;
  profile: any;
}

interface Booking {
  id: string;
  booking_date: string;
  total_amount: number;
  net_amount: number;
  commission_amount: number;
  status: string;
  created_at: string;
  service_id: string | null;
}

interface Service {
  id: string;
  title: string;
  category: string;
  base_price: number;
  total_bookings: number;
}

const COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
];

export default function BusinessAnalytics() {
  const { profile } = useOutletContext<ContextType>();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState("30");
  const [comparisonData, setComparisonData] = useState<{
    previousRevenue: number;
    previousBookings: number;
  }>({ previousRevenue: 0, previousBookings: 0 });

  useEffect(() => {
    if (profile?.id) {
      fetchAnalyticsData();
    }
  }, [profile?.id, dateRange]);

  const fetchAnalyticsData = async () => {
    setLoading(true);
    const days = parseInt(dateRange);
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    const previousStartDate = subDays(startDate, days);

    try {
      // Fetch bookings for current period
      const { data: currentBookings } = await supabase
        .from("business_bookings")
        .select("*")
        .eq("business_id", profile.id)
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())
        .order("created_at", { ascending: true });

      setBookings(currentBookings || []);

      // Fetch bookings for comparison period
      const { data: previousBookings } = await supabase
        .from("business_bookings")
        .select("total_amount")
        .eq("business_id", profile.id)
        .gte("created_at", previousStartDate.toISOString())
        .lt("created_at", startDate.toISOString());

      const previousRevenue = previousBookings?.reduce((sum, b) => sum + Number(b.total_amount), 0) || 0;
      setComparisonData({
        previousRevenue,
        previousBookings: previousBookings?.length || 0
      });

      // Fetch services
      const { data: servicesData } = await supabase
        .from("business_services")
        .select("id, title, category, base_price, total_bookings")
        .eq("business_id", profile.id);

      setServices(servicesData || []);
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  // Calculate KPIs
  const kpis = useMemo(() => {
    const totalRevenue = bookings.reduce((sum, b) => sum + Number(b.total_amount), 0);
    const totalNet = bookings.reduce((sum, b) => sum + Number(b.net_amount), 0);
    const totalCommission = bookings.reduce((sum, b) => sum + Number(b.commission_amount), 0);
    const confirmedBookings = bookings.filter(b => b.status === "confirmed" || b.status === "completed").length;
    const avgOrderValue = bookings.length > 0 ? totalRevenue / bookings.length : 0;
    const conversionRate = bookings.length > 0 ? (confirmedBookings / bookings.length) * 100 : 0;

    const revenueChange = comparisonData.previousRevenue > 0 
      ? ((totalRevenue - comparisonData.previousRevenue) / comparisonData.previousRevenue) * 100 
      : 0;
    const bookingsChange = comparisonData.previousBookings > 0 
      ? ((bookings.length - comparisonData.previousBookings) / comparisonData.previousBookings) * 100 
      : 0;

    return {
      totalRevenue,
      totalNet,
      totalCommission,
      totalBookings: bookings.length,
      avgOrderValue,
      conversionRate,
      revenueChange,
      bookingsChange
    };
  }, [bookings, comparisonData]);

  // Revenue over time data
  const revenueChartData = useMemo(() => {
    const days = parseInt(dateRange);
    const dateMap = new Map<string, { date: string; gross: number; net: number; commission: number }>();
    
    // Initialize all days
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    const interval = eachDayOfInterval({ start: startDate, end: endDate });
    
    interval.forEach(date => {
      const key = format(date, "MMM d");
      dateMap.set(key, { date: key, gross: 0, net: 0, commission: 0 });
    });

    // Populate with actual data
    bookings.forEach(booking => {
      const date = format(parseISO(booking.created_at), "MMM d");
      const existing = dateMap.get(date);
      if (existing) {
        existing.gross += Number(booking.total_amount);
        existing.net += Number(booking.net_amount);
        existing.commission += Number(booking.commission_amount);
      }
    });

    return Array.from(dateMap.values());
  }, [bookings, dateRange]);

  // Booking trends data
  const bookingTrendsData = useMemo(() => {
    const statusMap = new Map<string, { date: string; confirmed: number; pending: number; cancelled: number; completed: number }>();
    
    const days = parseInt(dateRange);
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    const interval = eachDayOfInterval({ start: startDate, end: endDate });
    
    interval.forEach(date => {
      const key = format(date, "MMM d");
      statusMap.set(key, { date: key, confirmed: 0, pending: 0, cancelled: 0, completed: 0 });
    });

    bookings.forEach(booking => {
      const date = format(parseISO(booking.created_at), "MMM d");
      const existing = statusMap.get(date);
      if (existing) {
        if (booking.status === "confirmed") existing.confirmed++;
        else if (booking.status === "pending") existing.pending++;
        else if (booking.status === "cancelled") existing.cancelled++;
        else if (booking.status === "completed") existing.completed++;
      }
    });

    return Array.from(statusMap.values());
  }, [bookings, dateRange]);

  // Service performance data
  const servicePerformanceData = useMemo(() => {
    const serviceMap = new Map<string, { name: string; revenue: number; bookings: number }>();
    
    bookings.forEach(booking => {
      if (booking.service_id) {
        const service = services.find(s => s.id === booking.service_id);
        const name = service?.title || "Unknown Service";
        const existing = serviceMap.get(booking.service_id);
        if (existing) {
          existing.revenue += Number(booking.total_amount);
          existing.bookings++;
        } else {
          serviceMap.set(booking.service_id, {
            name,
            revenue: Number(booking.total_amount),
            bookings: 1
          });
        }
      }
    });

    return Array.from(serviceMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [bookings, services]);

  // Booking status distribution
  const statusDistributionData = useMemo(() => {
    const statusCounts = bookings.reduce((acc, booking) => {
      acc[booking.status] = (acc[booking.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(statusCounts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value
    }));
  }, [bookings]);

  const handleExport = () => {
    const csvContent = [
      ["Date", "Gross Revenue", "Net Revenue", "Commission", "Bookings"],
      ...revenueChartData.map(d => [d.date, d.gross, d.net, d.commission, bookingTrendsData.find(b => b.date === d.date)?.confirmed || 0])
    ].map(row => row.join(",")).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  const kpiCards = [
    {
      title: "Total Revenue",
      value: `$${kpis.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      change: kpis.revenueChange,
      icon: DollarSign,
      color: "text-green-600",
      bgColor: "bg-green-500/10"
    },
    {
      title: "Total Bookings",
      value: kpis.totalBookings.toString(),
      change: kpis.bookingsChange,
      icon: Calendar,
      color: "text-blue-600",
      bgColor: "bg-blue-500/10"
    },
    {
      title: "Average Order Value",
      value: `$${kpis.avgOrderValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      change: null,
      icon: TrendingUp,
      color: "text-purple-600",
      bgColor: "bg-purple-500/10"
    },
    {
      title: "Conversion Rate",
      value: `${kpis.conversionRate.toFixed(1)}%`,
      change: null,
      icon: Users,
      color: "text-orange-600",
      bgColor: "bg-orange-500/10"
    },
    {
      title: "Net Revenue",
      value: `$${kpis.totalNet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      change: null,
      icon: Activity,
      color: "text-emerald-600",
      bgColor: "bg-emerald-500/10"
    },
    {
      title: "Commission Paid",
      value: `$${kpis.totalCommission.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      change: null,
      icon: Package,
      color: "text-red-600",
      bgColor: "bg-red-500/10"
    }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-12 bg-muted rounded-lg animate-pulse w-1/3" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="h-32 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-muted rounded-lg animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center gap-3">
            <BarChart3 className="w-8 h-8 text-primary" />
            Revenue Analytics
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your business performance and revenue trends
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Select period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
              <SelectItem value="365">Last 12 months</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpiCards.map((kpi, index) => (
          <motion.div
            key={kpi.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="hover:shadow-lg transition-shadow h-full">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className={`p-2 rounded-lg ${kpi.bgColor}`}>
                    <kpi.icon className={`w-4 h-4 ${kpi.color}`} />
                  </div>
                  {kpi.change !== null && (
                    <div className={`flex items-center gap-0.5 text-xs font-medium ${kpi.change >= 0 ? "text-green-600" : "text-red-600"}`}>
                      {kpi.change >= 0 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {Math.abs(kpi.change).toFixed(1)}%
                    </div>
                  )}
                </div>
                <p className="text-lg font-bold truncate">{kpi.value}</p>
                <p className="text-xs text-muted-foreground">{kpi.title}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Over Time */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Revenue Over Time
            </CardTitle>
            <CardDescription>Gross revenue, net revenue, and commission breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueChartData}>
                  <defs>
                    <linearGradient id="colorGross" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--chart-2))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--chart-2))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickLine={{ stroke: 'hsl(var(--border))' }}
                  />
                  <YAxis 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickLine={{ stroke: 'hsl(var(--border))' }}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, '']}
                  />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="gross" 
                    name="Gross Revenue"
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#colorGross)" 
                    strokeWidth={2}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="net" 
                    name="Net Revenue"
                    stroke="hsl(var(--chart-2))" 
                    fillOpacity={1} 
                    fill="url(#colorNet)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Booking Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-600" />
              Booking Trends
            </CardTitle>
            <CardDescription>Booking status distribution over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={bookingTrendsData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Bar dataKey="confirmed" name="Confirmed" stackId="a" fill="hsl(142, 76%, 36%)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="completed" name="Completed" stackId="a" fill="hsl(221, 83%, 53%)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" stackId="a" fill="hsl(45, 93%, 47%)" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="cancelled" name="Cancelled" stackId="a" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Commission Tracking */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-emerald-600" />
              Commission Tracking
            </CardTitle>
            <CardDescription>Revenue vs commission over time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    dataKey="date" 
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis 
                    yAxisId="left"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    tickFormatter={(value) => `$${value}`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => [`$${value.toFixed(2)}`, '']}
                  />
                  <Legend />
                  <Bar yAxisId="left" dataKey="gross" name="Gross Revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="commission" name="Commission" stroke="hsl(0, 84%, 60%)" strokeWidth={2} dot={{ fill: 'hsl(0, 84%, 60%)' }} />
                  <Line yAxisId="right" type="monotone" dataKey="net" name="Net Revenue" stroke="hsl(142, 76%, 36%)" strokeWidth={2} dot={{ fill: 'hsl(142, 76%, 36%)' }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Service Performance */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="w-5 h-5 text-purple-600" />
              Top Performing Services
            </CardTitle>
            <CardDescription>Revenue breakdown by service</CardDescription>
          </CardHeader>
          <CardContent>
            {servicePerformanceData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center">
                <Package className="w-12 h-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No service data available</p>
                <p className="text-sm text-muted-foreground">Bookings will appear here once you have services with completed orders.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {servicePerformanceData.map((service, index) => {
                  const maxRevenue = Math.max(...servicePerformanceData.map(s => s.revenue));
                  const percentage = (service.revenue / maxRevenue) * 100;
                  
                  return (
                    <motion.div
                      key={service.name}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div 
                            className="w-3 h-3 rounded-full" 
                            style={{ backgroundColor: COLORS[index % COLORS.length] }}
                          />
                          <span className="font-medium truncate max-w-[200px]">{service.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold">${service.revenue.toLocaleString()}</span>
                          <span className="text-muted-foreground text-sm ml-2">({service.bookings} bookings)</span>
                        </div>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${percentage}%` }}
                          transition={{ duration: 0.5, delay: index * 0.1 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Booking Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChartIcon className="w-5 h-5 text-orange-600" />
              Status Distribution
            </CardTitle>
            <CardDescription>Overall booking status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            {statusDistributionData.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-center">
                <PieChartIcon className="w-12 h-12 text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No booking data</p>
              </div>
            ) : (
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusDistributionData}
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {statusDistributionData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'hsl(var(--card))', 
                        border: '1px solid hsl(var(--border))',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
