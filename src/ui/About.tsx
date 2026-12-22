import { biography, lead } from '../content/public';

export function About() {
  return (
    <section id="about" className="about shell" aria-labelledby="about-heading">
      <h2 id="about-heading">{lead}</h2>
      <div className="prose">
        {biography.map((text) => (
          <p key={text}>{text}</p>
        ))}
      </div>
    </section>
  );
}
