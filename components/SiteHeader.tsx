import Link from "next/link";
import { MemoryMeter } from "./MuseumState";
import RemoteControl from './RemoteControl';

export default function SiteHeader() {
  return (
    <header className="masthead corners">
      <div className="header-inner">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true" />
          Kernel Zombies
        </Link>
        <RemoteControl />
        <nav aria-label="Navigation du musée">
          <Link href="/#archives" className="nav-link">
            Archives
          </Link>
          <Link href="/#plan" className="nav-link">
            Plan du musée
          </Link>
          <Link href="/#frise" className="nav-link">
            Vingt ans
          </Link>
          <Link href="/#casse-site" className="nav-link nav-link-accent">
            Casse-site
          </Link>
          <Link href="/#carnet" className="nav-link">
            Mon carnet
          </Link>
          <MemoryMeter />
        </nav>
      </div>
    </header>
  );
}
