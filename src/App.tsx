import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Index from "./pages/Index";
import BookingConfirmation from "./pages/BookingConfirmation";
import Article from "./pages/Article";
import Wellness from "./pages/Wellness";
import Travel from "./pages/Travel";
import Creativity from "./pages/Creativity";
import Growth from "./pages/Growth";
import About from "./pages/About";
import Authors from "./pages/Authors";
import Contact from "./pages/Contact";
import StyleGuide from "./pages/StyleGuide";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Dashboard from "./pages/Dashboard";
import Shop from "./pages/Shop";
import Community from "./pages/Community";
import Services from "./pages/Services";
import ServiceDetail from "./pages/ServiceDetail";
import SmartSearch from "./pages/SmartSearch";
import FlightSearch from "./pages/FlightSearch";
import ExternalInventory from "./pages/ExternalInventory";
import Ecosystem from "./pages/Ecosystem";
import AgenticPlatform from "./pages/AgenticPlatform";
import DashboardLayout from "./pages/dashboard/DashboardLayout";
import MyTrips from "./pages/dashboard/MyTrips";
import Upcoming from "./pages/dashboard/Upcoming";
import Wishlist from "./pages/dashboard/Wishlist";
import Notifications from "./pages/dashboard/Notifications";
import Profile from "./pages/dashboard/Profile";
import Payments from "./pages/dashboard/Payments";
import Settings from "./pages/dashboard/Settings";
import TripPlanner from "./pages/dashboard/TripPlanner";
import Messages from "./pages/dashboard/Messages";
import Translator from "./pages/dashboard/Translator";
import HealthAdvisor from "./pages/dashboard/HealthAdvisor";
import SentimentEngine from "./pages/dashboard/SentimentEngine";
import DisruptionAlerts from "./pages/dashboard/DisruptionAlerts";
import TravelMap from "./pages/dashboard/TravelMap";
import FoodCompanion from "./pages/dashboard/FoodCompanion";
import EventRadar from "./pages/dashboard/EventRadar";
import BusinessMatchmaker from "./pages/dashboard/BusinessMatchmaker";
import ReviewSummarizer from "./pages/dashboard/ReviewSummarizer";
import SafetySignals from "./pages/dashboard/SafetySignals";
import MoodEnergy from "./pages/dashboard/MoodEnergy";
import CompanionAlerts from "./pages/dashboard/CompanionAlerts";
import MemoryKeeper from "./pages/dashboard/MemoryKeeper";
import PrivacyDashboard from "./pages/dashboard/PrivacyDashboard";
import ARExperience from "./pages/dashboard/ARExperience";
import SnapDiscover from "./pages/dashboard/SnapDiscover";
import Soundscapes from "./pages/dashboard/Soundscapes";
import CurrencyConverter from "./pages/dashboard/CurrencyConverter";
import DocumentVault from "./pages/dashboard/DocumentVault";
import SocialTripSharing from "./pages/dashboard/SocialTripSharing";
import PackingAssistant from "./pages/dashboard/PackingAssistant";
import CommandCenter from "./pages/dashboard/CommandCenter";
import FlightTracker from "./pages/dashboard/FlightTracker";
import Connectivity from "./pages/dashboard/Connectivity";
import Rewards from "./pages/dashboard/Rewards";
import TravelFeed from "./pages/dashboard/TravelFeed";
import Wanderfeed from "./pages/Wanderfeed";
// Business Portal
import BusinessAuth from "./pages/business/BusinessAuth";
import BusinessLayout from "./pages/business/BusinessLayout";
import BusinessDashboard from "./pages/business/BusinessDashboard";
import BusinessServices from "./pages/business/BusinessServices";
import BusinessBookings from "./pages/business/BusinessBookings";
import BusinessMessages from "./pages/business/BusinessMessages";
import BusinessAnalytics from "./pages/business/BusinessAnalytics";
import AIPricing from "./pages/business/AIPricing";
import SmartAvailability from "./pages/business/SmartAvailability";
import NewService from "./pages/business/NewService";
import EditService from "./pages/business/EditService";
import BusinessPromotions from "./pages/business/BusinessPromotions";
import MediaStudio from "./pages/business/MediaStudio";
import GuestMoodPredictor from "./pages/business/GuestMoodPredictor";
import MicroPackages from "./pages/business/MicroPackages";
import PartnerBadges from "./pages/business/PartnerBadges";
import ContentCollab from "./pages/business/ContentCollab";
import RitualBuilder from "./pages/business/RitualBuilder";
import EmotionPulse from "./pages/business/EmotionPulse";
import VoiceThanks from "./pages/business/VoiceThanks";
import FoodMenuManager from "./pages/business/FoodMenuManager";
import FoodOrderQueue from "./pages/business/FoodOrderQueue";
import FoodInsights from "./pages/business/FoodInsights";
// Food Platform (Customer)
import FoodHub from "./pages/food/FoodHub";
import RestaurantDetail from "./pages/food/RestaurantDetail";
import FoodOrders from "./pages/food/FoodOrders";
import FoodCheckout from "./pages/food/FoodCheckout";
import DeliveryTracking from "./pages/food/DeliveryTracking";
// Hotels
import HotelsHub from "./pages/hotels/HotelsHub";
import HotelDetail from "./pages/hotels/HotelDetail";
import HotelBookingTracker from "./pages/hotels/HotelBookingTracker";
import MyHotelBookings from "./pages/hotels/MyHotelBookings";
// Rides
import RidesPage from "./pages/rides/RidesPage";
import RidesHistory from "./pages/rides/RidesHistory";
import RideActive from "./pages/rides/RideActive";
import RideBook from "./pages/rides/RideBook";
// Rider Portal
import RiderAuth from "./pages/rider/RiderAuth";
import RiderLayout from "./pages/rider/RiderLayout";
import RiderDashboard from "./pages/rider/RiderDashboard";
import RiderActiveDelivery from "./pages/rider/RiderActiveDelivery";
import RiderHistory from "./pages/rider/RiderHistory";
import RiderProfile from "./pages/rider/RiderProfile";
import RiderAnalytics from "./pages/rider/RiderAnalytics";
// Business Delivery
import DeliveryManagement from "./pages/business/DeliveryManagement";
// Admin Portal
import AdminLayout from "./pages/admin/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminBusinesses from "./pages/admin/AdminBusinesses";
import AdminVerification from "./pages/admin/AdminVerification";
import AdminModeration from "./pages/admin/AdminModeration";
import AdminCommissions from "./pages/admin/AdminCommissions";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminSafety from "./pages/admin/AdminSafety";
import AdminFeatures from "./pages/admin/AdminFeatures";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminLocationTracker from "./pages/admin/AdminLocationTracker";
import AdminSupport from "./pages/admin/AdminSupport";
import Support from "./pages/dashboard/Support";
import { ThreeScrollbar } from "./components/ThreeScrollbar";
import { ServicesDock } from "./components/ServicesDock";
import { RequireAuth } from "./components/auth/RequireAuth";
import { AeroShell } from "./components/aero/AeroShell";
import CompanionHome from "./pages/aero/CompanionHome";
import AeroStay from "./pages/aero/AeroStay";
import AeroMove from "./pages/aero/AeroMove";
import AeroEat from "./pages/aero/AeroEat";
import AeroTrips from "./pages/aero/AeroTrips";
import AeroOneFlow from "./pages/aero/AeroOneFlow";
import AeroDNA from "./pages/aero/AeroDNA";
import AeroGuardian from "./pages/aero/AeroGuardian";
import AeroAgent from "./pages/aero/AeroAgent";
import { CurrencyProvider } from "./contexts/CurrencyContext";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
      <CurrencyProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <ThreeScrollbar />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/booking/:bookingId" element={<BookingConfirmation />} />
            <Route path="/article/:id" element={<Article />} />
            <Route path="/wellness" element={<Wellness />} />
            <Route path="/travel" element={<Travel />} />
            <Route path="/creativity" element={<Creativity />} />
            <Route path="/growth" element={<Growth />} />
            <Route path="/about" element={<About />} />
            <Route path="/authors" element={<Authors />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/style-guide" element={<StyleGuide />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/community" element={<Community />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:id" element={<ServiceDetail />} />
            <Route path="/search" element={<SmartSearch />} />
            <Route path="/flights" element={<FlightSearch />} />
            <Route path="/ecosystem" element={<Ecosystem />} />
            <Route path="/inventory" element={<ExternalInventory />} />
            <Route path="/agents" element={<AgenticPlatform />} />
            {/* AeroTravels mobile shell */}
            <Route path="/aero" element={<RequireAuth><AeroShell /></RequireAuth>}>
              <Route index element={<CompanionHome />} />
              <Route path="plan" element={<AeroOneFlow />} />
              <Route path="agent" element={<AeroAgent />} />
              <Route path="guardian" element={<AeroGuardian />} />
              <Route path="dna" element={<AeroDNA />} />
              <Route path="stay" element={<AeroStay />} />
              <Route path="move" element={<AeroMove />} />
              <Route path="eat" element={<AeroEat />} />
              <Route path="trips" element={<AeroTrips />} />
            </Route>
            {/* Hotels (auth required) */}
            <Route path="/hotels" element={<RequireAuth><HotelsHub /></RequireAuth>} />
            <Route path="/hotels/:id" element={<RequireAuth><HotelDetail /></RequireAuth>} />
            <Route path="/hotels/bookings" element={<RequireAuth><MyHotelBookings /></RequireAuth>} />
            <Route path="/hotels/booking/:bookingId" element={<RequireAuth><HotelBookingTracker /></RequireAuth>} />
            {/* Rides (auth required) */}
            <Route path="/rides" element={<RequireAuth><RidesPage /></RequireAuth>} />
            <Route path="/rides/book" element={<RequireAuth><RideBook /></RequireAuth>} />
            <Route path="/rides/history" element={<RequireAuth><RidesHistory /></RequireAuth>} />
            <Route path="/rides/active/:rideId" element={<RequireAuth><RideActive /></RequireAuth>} />
            {/* Food Platform (auth required) */}
            <Route path="/food" element={<RequireAuth><FoodHub /></RequireAuth>} />
            <Route path="/food/restaurant/:id" element={<RequireAuth><RestaurantDetail /></RequireAuth>} />
            <Route path="/food/orders" element={<RequireAuth><FoodOrders /></RequireAuth>} />
            <Route path="/food/checkout" element={<RequireAuth><FoodCheckout /></RequireAuth>} />
            <Route path="/food/tracking/:orderId" element={<RequireAuth><DeliveryTracking /></RequireAuth>} />
            {/* Rider Portal */}
            <Route path="/rider/auth" element={<RiderAuth />} />
            <Route path="/rider" element={<RequireAuth requireVerified={false}><RiderLayout /></RequireAuth>}>
              <Route index element={<RiderDashboard />} />
              <Route path="active" element={<RiderActiveDelivery />} />
              <Route path="analytics" element={<RiderAnalytics />} />
              <Route path="history" element={<RiderHistory />} />
              <Route path="profile" element={<RiderProfile />} />
            </Route>
            <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
            <Route path="/dashboard" element={<RequireAuth><DashboardLayout /></RequireAuth>}>
              <Route path="ai-planner" element={<TripPlanner />} />
              <Route path="trips" element={<MyTrips />} />
              <Route path="upcoming" element={<Upcoming />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="messages" element={<Messages />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<Profile />} />
              <Route path="payments" element={<Payments />} />
              <Route path="support" element={<Support />} />
              <Route path="settings" element={<Settings />} />
              <Route path="translator" element={<Translator />} />
              <Route path="health" element={<HealthAdvisor />} />
              <Route path="sentiment" element={<SentimentEngine />} />
              <Route path="disruptions" element={<DisruptionAlerts />} />
              <Route path="map" element={<TravelMap />} />
              <Route path="food" element={<FoodCompanion />} />
              <Route path="events" element={<EventRadar />} />
              <Route path="matchmaker" element={<BusinessMatchmaker />} />
              <Route path="reviews" element={<ReviewSummarizer />} />
              <Route path="safety" element={<SafetySignals />} />
              <Route path="mood-energy" element={<MoodEnergy />} />
              <Route path="companion-alerts" element={<CompanionAlerts />} />
              <Route path="memories" element={<MemoryKeeper />} />
              <Route path="privacy" element={<PrivacyDashboard />} />
              <Route path="ar" element={<ARExperience />} />
              <Route path="snap-discover" element={<SnapDiscover />} />
              <Route path="soundscapes" element={<Soundscapes />} />
              <Route path="currency" element={<CurrencyConverter />} />
              <Route path="documents" element={<DocumentVault />} />
              <Route path="social" element={<SocialTripSharing />} />
              <Route path="packing" element={<PackingAssistant />} />
              <Route path="command-center" element={<CommandCenter />} />
              <Route path="flight-tracker" element={<FlightTracker />} />
              <Route path="connectivity" element={<Connectivity />} />
              <Route path="rewards" element={<Rewards />} />
            </Route>
            <Route path="/wanderfeed" element={<RequireAuth><Wanderfeed /></RequireAuth>} />
            {/* Business Portal Routes */}
            <Route path="/business/auth" element={<BusinessAuth />} />
            <Route path="/business" element={<BusinessLayout />}>
              <Route index element={<BusinessDashboard />} />
              <Route path="services" element={<BusinessServices />} />
              <Route path="services/new" element={<NewService />} />
              <Route path="services/:id/edit" element={<EditService />} />
              <Route path="bookings" element={<BusinessBookings />} />
              <Route path="messages" element={<BusinessMessages />} />
              <Route path="analytics" element={<BusinessAnalytics />} />
              <Route path="ai-pricing" element={<AIPricing />} />
              <Route path="availability" element={<SmartAvailability />} />
              <Route path="promotions" element={<BusinessPromotions />} />
              <Route path="media-studio" element={<MediaStudio />} />
              <Route path="guest-mood" element={<GuestMoodPredictor />} />
              <Route path="micro-packages" element={<MicroPackages />} />
              <Route path="badges" element={<PartnerBadges />} />
              <Route path="content-collab" element={<ContentCollab />} />
              <Route path="ritual-builder" element={<RitualBuilder />} />
              <Route path="emotion-pulse" element={<EmotionPulse />} />
              <Route path="voice-thanks" element={<VoiceThanks />} />
              <Route path="food-menu" element={<FoodMenuManager />} />
              <Route path="food-orders" element={<FoodOrderQueue />} />
              <Route path="food-insights" element={<FoodInsights />} />
              <Route path="deliveries" element={<DeliveryManagement />} />
            </Route>
            {/* Admin Portal Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="businesses" element={<AdminBusinesses />} />
              <Route path="verification" element={<AdminVerification />} />
              <Route path="moderation" element={<AdminModeration />} />
              <Route path="commissions" element={<AdminCommissions />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="safety" element={<AdminSafety />} />
              <Route path="features" element={<AdminFeatures />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="locations" element={<AdminLocationTracker />} />
              <Route path="support" element={<AdminSupport />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </CurrencyProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
