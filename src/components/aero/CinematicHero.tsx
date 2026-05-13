import { motion } from "framer-motion";
import { ArrowUpRight, ChevronRight, Sparkles, Plane } from "lucide-react";
import { Link } from "react-router-dom";

/**
 * CinematicHero — Aero × RIVR fusion (20% borrow).
 * Uses a full-bleed video, a glass badge, a serif headline,
 * a bottom-left glass stat card, and a faux-cutout bottom-right
 * documentation card. Themed for Aero (travel), not DeFi.
 */
export const CinematicHero = () => {
  return (
    <section className="relative w-full px-2 sm:px-4 pt-2 sm:pt-4">
      <div className="relative w-full h-[88vh] min-h-[560px] rounded-[1.5rem] sm:rounded-[2rem] md:rounded-[3rem] overflow-hidden bg-[#0d1318]">
        {/* Video background */}
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover object-[65%] lg:object-center z-0 opacity-95"
        >
          <source
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260428_193507_4286c423-2fd9-4efd-92bd-91a939453fc1.mp4"
            type="video/mp4"
          />
        </video>

        {/* Cinematic vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/30 z-[1]" />

        {/* Content layer */}
        <div className="relative z-10 w-full h-full flex flex-col">
          {/* Navbar */}
          <nav className="flex items-center justify-between px-4 sm:px-6 md:px-10 pt-5 md:pt-7">
            <div className="hidden md:block w-32" aria-hidden />

            <ul className="hidden md:flex items-center gap-7 text-[14px] text-white/95 font-normal bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-6 py-2.5">
              {[
                { label: "Companion", to: "/dashboard" },
                { label: "Trips", to: "/aero/trips", hasDropdown: true },
                { label: "Agent", to: "/aero/agent" },
                { label: "Guardian", to: "/aero/guardian", hasDropdown: true },
              ].map((item) => (
                <li
                  key={item.label}
                  className="cursor-pointer hover:opacity-70 transition-opacity flex items-center gap-1 group"
                >
                  <Link to={item.to}>{item.label}</Link>
                  {item.hasDropdown && (
                    <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  )}
                </li>
              ))}
            </ul>

            <div className="md:hidden text-white text-2xl font-display tracking-tight">
              Aero
            </div>

            <Link to="/aero/agent">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center bg-[rgba(20,30,40,0.65)] backdrop-blur-md border border-white/15 text-white rounded-full pl-2 pr-4 md:pr-6 py-1.5 md:py-2 gap-2 md:gap-3 hover:bg-[rgba(20,30,40,0.9)] transition-colors group"
              >
                <span className="bg-white/15 rounded-full p-1.5 md:p-2 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4 md:w-5 md:h-5 text-white" />
                </span>
                <span className="text-xs md:text-sm font-normal">Try Agent</span>
              </motion.button>
            </Link>
          </nav>

          {/* Center text */}
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/60 backdrop-blur-md border border-white/30 mx-auto mb-5 w-fit"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#1e325a]" />
              <span className="text-[12px] sm:text-[13px] font-normal text-[#1e325a]">
                AI-First Travel Companion
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="font-display text-4xl sm:text-5xl md:text-6xl lg:text-[80px] font-normal text-white mb-3 tracking-tight leading-[1.05] drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)]"
            >
              Journeys That<br className="hidden sm:block" /> Move With You
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-sm sm:text-base md:text-lg text-white/85 leading-relaxed max-w-xl font-normal mx-auto"
            >
              Plan, book, and live every trip with one fluid AI companion —
              flights, stays, mood, and memories in a single stream.
            </motion.p>
          </div>

          {/* Bottom-left glass stat card */}
          <motion.div
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="absolute bottom-28 right-4 left-auto md:left-6 md:right-auto md:bottom-6 lg:bottom-10 lg:left-10 p-3 md:p-4 lg:p-5 rounded-[1.2rem] md:rounded-[1.5rem] lg:rounded-[2.2rem] bg-white/30 backdrop-blur-xl border border-white/30 flex flex-col gap-2 lg:gap-3 min-w-[140px] md:min-w-[150px] lg:min-w-[180px] w-fit"
          >
            <div className="flex flex-col">
              <span className="text-2xl md:text-3xl font-normal text-[rgba(20,30,50,0.92)] tracking-tight font-display">
                12.4K
              </span>
              <span className="text-[10px] md:text-[12px] font-normal text-[rgba(20,30,50,0.65)] uppercase tracking-wider">
                Active Travelers
              </span>
            </div>

            <Link to="/community">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center bg-white rounded-full pl-1.5 pr-5 py-1.5 gap-2 hover:bg-white/90 transition-colors self-start group"
              >
                <span className="bg-[rgba(20,30,50,0.08)] rounded-full p-1.5 flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5 text-[rgba(20,30,50,0.9)]" />
                </span>
                <span className="text-[13px] font-normal text-[rgba(20,30,50,0.9)]">
                  Join Community
                </span>
              </motion.button>
            </Link>
          </motion.div>

          {/* Bottom-right faux-cutout card */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="absolute bottom-0 right-0 p-3 pt-5 pl-8 sm:p-4 sm:pt-6 sm:pl-10 md:p-6 md:pt-8 md:pl-14 bg-background rounded-tl-[1.5rem] sm:rounded-tl-[2rem] md:rounded-tl-[3.5rem] flex items-center gap-3 sm:gap-4 md:gap-6"
          >
            {/* Top intersection mask */}
            <div
              className="absolute -top-5 right-0 w-5 h-5 bg-background"
              style={{
                WebkitMaskImage:
                  "radial-gradient(circle at 0 100%, transparent 20px, black 21px)",
                maskImage:
                  "radial-gradient(circle at 0 100%, transparent 20px, black 21px)",
              }}
            />
            {/* Left intersection mask */}
            <div
              className="absolute bottom-0 -left-5 w-5 h-5 bg-background"
              style={{
                WebkitMaskImage:
                  "radial-gradient(circle at 100% 0, transparent 20px, black 21px)",
                maskImage:
                  "radial-gradient(circle at 100% 0, transparent 20px, black 21px)",
              }}
            />

            <Link
              to="/aero/agent"
              className="bg-[rgba(20,30,50,0.05)] w-10 h-10 md:w-14 md:h-14 rounded-full flex items-center justify-center border border-[rgba(20,30,50,0.1)] hover:bg-[rgba(20,30,50,0.1)] transition-colors"
              aria-label="Open agent"
            >
              <Plane className="w-4 h-4 md:w-5 md:h-5 text-[rgba(20,30,50,0.8)]" />
            </Link>

            <div className="flex flex-col">
              <span className="text-[16px] md:text-[20px] font-normal text-[rgba(20,30,50,0.95)] font-display">
                Plan a Trip
              </span>
              <Link
                to="/dashboard/trip-planner"
                className="flex items-center gap-1 text-[12px] md:text-[14px] text-[rgba(20,30,50,0.6)] hover:text-[rgba(20,30,50,0.9)] transition-colors group"
              >
                <span>Open planner</span>
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default CinematicHero;
