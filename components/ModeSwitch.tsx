"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Bascule Musée 2D / Mode FPS 3D. */
export default function ModeSwitch() {
  const path = usePathname();
  const fps = path.startsWith("/fps");
  const salle = path.startsWith("/salle/") ? path.split("/")[2] : null;
  return (
    <div className="mode-switch" role="group" aria-label="Mode de visite">
      <Link href="/" aria-current={!fps ? "page" : undefined}>
        Musée 2D
      </Link>
      <Link href={salle ? `/fps?salle=${salle}` : "/fps"} aria-current={fps ? "page" : undefined}>
        Mode FPS 3D
      </Link>
    </div>
  );
}
