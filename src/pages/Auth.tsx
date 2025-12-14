import { SignIn, SignUp } from "@clerk/clerk-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { Compass } from "lucide-react";
import { Link } from "react-router-dom";

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 gradient-mesh opacity-50" />
      <div className="blob blob-primary w-[600px] h-[600px] -top-40 -right-40" />
      <div className="blob blob-secondary w-[400px] h-[400px] -bottom-40 -left-40" />
      
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        <div className="glass-strong rounded-3xl p-8 shadow-elevated">
          {/* Logo */}
          <Link to="/">
            <motion.div 
              className="flex items-center justify-center gap-3 mb-8"
              whileHover={{ scale: 1.02 }}
            >
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-glow">
                <Compass className="w-6 h-6 text-primary-foreground" />
              </div>
              <span className="font-display font-bold text-2xl text-foreground">Wanderlust</span>
            </motion.div>
          </Link>

          {/* Toggle */}
          <div className="flex gap-2 p-1 bg-muted rounded-full mb-8">
            <button
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all ${
                isLogin 
                  ? "bg-primary text-primary-foreground shadow-md" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Login
            </button>
            <button
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-2.5 rounded-full text-sm font-medium transition-all ${
                !isLogin 
                  ? "bg-primary text-primary-foreground shadow-md" 
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign Up
            </button>
          </div>

          {/* Clerk Auth Components */}
          <div className="clerk-auth-container">
            {isLogin ? (
              <SignIn 
                routing="hash"
                signUpUrl="/auth"
                afterSignInUrl="/"
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    card: "bg-transparent shadow-none p-0",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    socialButtonsBlockButton: "rounded-xl border-border hover:bg-muted",
                    formButtonPrimary: "rounded-xl gradient-primary hover:opacity-90",
                    formFieldInput: "rounded-xl border-border bg-background/50",
                    footerActionLink: "text-primary hover:text-primary/80",
                    dividerLine: "bg-border",
                    dividerText: "text-muted-foreground",
                  },
                }}
              />
            ) : (
              <SignUp 
                routing="hash"
                signInUrl="/auth"
                afterSignUpUrl="/"
                appearance={{
                  elements: {
                    rootBox: "w-full",
                    card: "bg-transparent shadow-none p-0",
                    headerTitle: "hidden",
                    headerSubtitle: "hidden",
                    socialButtonsBlockButton: "rounded-xl border-border hover:bg-muted",
                    formButtonPrimary: "rounded-xl gradient-primary hover:opacity-90",
                    formFieldInput: "rounded-xl border-border bg-background/50",
                    footerActionLink: "text-primary hover:text-primary/80",
                    dividerLine: "bg-border",
                    dividerText: "text-muted-foreground",
                  },
                }}
              />
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Auth;
