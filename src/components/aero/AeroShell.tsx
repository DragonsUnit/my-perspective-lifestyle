import { Outlet } from "react-router-dom";
import { AeroBottomNav } from "./AeroBottomNav";

export const AeroShell = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-secondary/5">
      <main className="pb-24 max-w-2xl mx-auto">
        <Outlet />
      </main>
      <AeroBottomNav />
    </div>
  );
};
