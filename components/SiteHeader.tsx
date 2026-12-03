import Link from "next/link";
import { rooms } from "@/lib/museum";
import { MemoryMeter } from "./MuseumState";

export default function SiteHeader() {
  return (
    <header className="masthead corners">
      <div className="header-inner">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true" />
          Kernel Zombies
        </Link>
        <nav aria-label="Navigation du musée">
          <Link href="/#visite" className="nav-link">
            Visite guidée
          </Link>
          <Link href="/#plan" className="nav-link">
            Plan du musée
          </Link>
          <Link href="/fps" className="nav-link">Casse-site FPS</Link>
          <span className="top-doors">
            {rooms.map((r) => (
              <Link key={r.id} href={`/salle/${r.id}`} title={r.name} aria-label={`Porte ${r.door} : ${r.name}`} style={{ ["--room" as string]: r.color }}>
                {r.door}
              </Link>
            ))}
          </span>
          <Link href="/#carnet" className="nav-link">
            Mon carnet
          </Link>
          <MemoryMeter />
        </nav>
      </div>
    </header>
  );
}
