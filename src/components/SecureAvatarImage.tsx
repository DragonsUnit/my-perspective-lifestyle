import { useEffect, useState, type ComponentPropsWithoutRef, type ImgHTMLAttributes, type ReactNode } from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

function getAvatarPath(source: string): string | null {
  if (source.startsWith("avatars/")) return source.slice("avatars/".length);

  const markers = [
    "/storage/v1/object/public/avatars/",
    "/storage/v1/object/sign/avatars/",
    "/storage/v1/object/authenticated/avatars/",
  ];

  for (const marker of markers) {
    const index = source.indexOf(marker);
    if (index >= 0) {
      return decodeURIComponent(source.slice(index + marker.length).split("?")[0]);
    }
  }

  if (!source.includes("://") && !source.startsWith("/")) return source;
  return null;
}

function useSecureAvatarUrl(source?: string | null) {
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setResolvedUrl(null);

    if (!source) return () => { active = false; };

    const path = getAvatarPath(source);
    if (!path) {
      setResolvedUrl(source);
      return () => { active = false; };
    }

    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      setResolvedUrl(cached.url);
      return () => { active = false; };
    }

    void supabase.storage.from("avatars").createSignedUrl(path, 3600).then(({ data, error }) => {
      if (!active || error || !data?.signedUrl) return;
      signedUrlCache.set(path, { url: data.signedUrl, expiresAt: Date.now() + 50 * 60 * 1000 });
      setResolvedUrl(data.signedUrl);
    });

    return () => { active = false; };
  }, [source]);

  return resolvedUrl;
}

type SecureAvatarImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src?: string | null;
  fallback?: ReactNode;
};

export function SecureAvatarImage({ src, fallback = null, onError, ...props }: SecureAvatarImageProps) {
  const resolvedUrl = useSecureAvatarUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [resolvedUrl]);

  if (!resolvedUrl || failed) return <>{fallback}</>;

  return (
    <img
      {...props}
      src={resolvedUrl}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
    />
  );
}

type SecureAvatarPrimitiveImageProps = Omit<
  ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>,
  "src"
> & { src?: string | null };

export function SecureAvatarPrimitiveImage({ src, className, ...props }: SecureAvatarPrimitiveImageProps) {
  const resolvedUrl = useSecureAvatarUrl(src);

  return (
    <AvatarPrimitive.Image
      {...props}
      src={resolvedUrl || undefined}
      className={cn("aspect-square h-full w-full", className)}
    />
  );
}
