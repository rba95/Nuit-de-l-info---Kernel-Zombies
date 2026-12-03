/** Découpe un texte en lettres animables, lisible d’un bloc par les lecteurs d’écran. */
export default function Split({ text }: { text: string }) {
  return (
    <span className="split" aria-label={text} role="text">
      {[...text].map((c, i) => (
        <span key={i} className="char" aria-hidden="true">
          {c === " " ? " " : c}
        </span>
      ))}
    </span>
  );
}
