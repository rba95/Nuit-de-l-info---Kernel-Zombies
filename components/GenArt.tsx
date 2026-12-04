/** Visuel génératif déterministe : sert d’illustration aux créations de 2046 et de secours aux images manquantes. */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed;
  return () => {
    a = Math.trunc(a + 0x6d2b79f5);
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function GenArt({
  seed,
  color,
  label,
  light = false,
  className,
}: {
  seed: string;
  color: string;
  label?: string;
  light?: boolean;
  className?: string;
}) {
  const h = hash(seed);
  const r = rng(h);
  const variant = h % 4;
  const bg = light ? "#e2dbcc" : "#0f0f11";
  const fg = light ? "#0c0c0d" : "#ebe5d8";
  const id = `g${h.toString(36)}`;
  const shapes: React.ReactNode[] = [];

  if (variant === 0) {
    // Orbites concentriques
    const cx = 140 + r() * 120;
    const cy = 120 + r() * 60;
    for (let i = 0; i < 9; i++) {
      shapes.push(
        <circle key={i} cx={cx} cy={cy} r={18 + i * 17} fill="none" stroke={i % 3 === 0 ? color : fg} strokeOpacity={i % 3 === 0 ? 0.9 : 0.25} strokeDasharray={i % 2 ? "2 6" : undefined} />,
      );
    }
    const a = r() * Math.PI * 2;
    shapes.push(<circle key="p" cx={cx + Math.cos(a) * 120} cy={cy + Math.sin(a) * 120} r={7} fill={color} />);
    shapes.push(<circle key="c" cx={cx} cy={cy} r={10} fill={color} />);
  } else if (variant === 1) {
    // Champ de points ondulé
    const f = 0.02 + r() * 0.03;
    const ph = r() * 6;
    for (let x = 0; x < 20; x++)
      for (let y = 0; y < 14; y++) {
        const v = Math.sin(x * 20 * f + ph) * Math.cos(y * 22 * f + ph);
        shapes.push(<circle key={`${x}-${y}`} cx={12 + x * 20} cy={14 + y * 21 + v * 8} r={1.2 + Math.abs(v) * 3.4} fill={v > 0.35 ? color : fg} fillOpacity={v > 0.35 ? 1 : 0.35} />);
      }
  } else if (variant === 2) {
    // Soleil en strates
    const cy = 170 + r() * 40;
    shapes.push(<circle key="s" cx={200} cy={cy} r={95} fill={`url(#${id})`} />);
    for (let i = 0; i < 8; i++) shapes.push(<rect key={i} x={0} y={cy - 10 + i * 14} width={400} height={3 + i * 1.3} fill={bg} />);
    shapes.push(<line key="h" x1={0} x2={400} y1={cy + 104} y2={cy + 104} stroke={fg} strokeOpacity={0.4} />);
  } else {
    // Réseau maillé
    const pts = Array.from({ length: 16 }, () => [30 + r() * 340, 25 + r() * 250]);
    pts.forEach((p, i) =>
      pts.slice(i + 1).forEach((q, j) => {
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (d < 120) shapes.push(<line key={`${i}-${j}`} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={fg} strokeOpacity={0.3} />);
      }),
    );
    pts.forEach((p, i) => shapes.push(<circle key={`n${i}`} cx={p[0]} cy={p[1]} r={i % 4 === 0 ? 6 : 2.5} fill={i % 4 === 0 ? color : fg} />));
  }

  return (
    <svg className={className} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill={bg} />
      {shapes}
      {label && (
        <text x="16" y="284" fill={fg} fillOpacity="0.6" fontFamily="var(--f-mono), monospace" fontSize="11" letterSpacing="1.5">
          {label}
        </text>
      )}
    </svg>
  );
}
