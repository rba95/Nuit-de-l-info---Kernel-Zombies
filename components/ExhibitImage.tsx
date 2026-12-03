"use client";

import { useState } from "react";
import type { Item } from "@/lib/museum";
import { roomById } from "@/lib/museum";
import GenArt from "./GenArt";

/** Photo d’une pièce avec son crédit. Si l’image manque ou ne charge pas, un visuel génératif prend le relais. */
export default function ExhibitImage({ item, credit = true, className = "" }: { item: Item; credit?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  const color = roomById(item.room).color;
  const ok = item.img && !failed;

  return (
    <figure className={`ph ${className}`} style={{ ["--room" as string]: color }}>
      <div className="ph-frame">
        {ok ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.img!.src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
        ) : (
          <GenArt seed={item.id} color={color} label={`ARCHIVE ${item.year}`} />
        )}
      </div>
      {credit && ok && (
        <figcaption className="mono ph-credit">
          <a href={item.img!.page}>{item.img!.credit}</a>
        </figcaption>
      )}
    </figure>
  );
}
