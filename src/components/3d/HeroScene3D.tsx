import { Suspense, lazy } from "react";

const FloatingParticles3D = lazy(() => import("./FloatingParticles3D"));

const HeroScene3D = ({ variant = "hero" }: { variant?: "hero" | "dashboard" | "minimal" }) => {
  return (
    <Suspense fallback={null}>
      <FloatingParticles3D variant={variant} />
    </Suspense>
  );
};

export default HeroScene3D;
