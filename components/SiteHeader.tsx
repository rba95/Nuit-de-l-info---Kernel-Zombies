import Link from "next/link";
import { EraSwitch, MemoryMeter } from "./MuseumState";
import ModeSwitch from "./ModeSwitch";

export default function SiteHeader() {
  return (
    <header className="masthead corners">
      <div className="header-inner">
        <Link className="brand" href="/">
          <span className="mark" aria-hidden="true" />
          Kernel Zombies
        </Link>
        <EraSwitch className="header-era" />
        <nav aria-label="Navigation du musée">
          <Link href="/#visite" className="nav-link">
            Visite guidée
          </Link>
          <Link href="/#plan" className="nav-link">
            Plan du musée
          </Link>
          <Link href="/#carnet" className="nav-link">
            Mon carnet
          </Link>
          <ModeSwitch />
          <MemoryMeter />
        </nav>
      </div>
    </header>
  );
}
