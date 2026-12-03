import Link from "next/link";
import { rooms } from "@/lib/museum";

export default function SiteHeader() {
  return (
    <header className="top">
      <Link href="/" className="logo">
        Le Couloir <em>du Temps</em>
      </Link>
      <nav aria-label="Navigation principale">
        <Link href="/#plan">Plan</Link>
        <span className="top-doors">
          {rooms.map((r) => (
            <Link key={r.id} href={`/salle/${r.id}`} title={r.name} aria-label={`Porte ${r.door} : ${r.name}`}>
              {r.door}
            </Link>
          ))}
        </span>
        <Link href="/#aile-2">2046</Link>
      </nav>
    </header>
  );
}
