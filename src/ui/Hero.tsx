import { links, name, profession } from '../content/public';
import { Figure } from '../scene/Figure';

const [first, surname] = name.split(' ');

export function Hero() {
  return (
    <section className="hero shell">
      <div className="hero-copy">
        <h1>
          {`${first} `}
          <span className="keep">{surname}</span>
        </h1>
        <p className="profession">{profession}</p>
        <p className="hero-links">
          <a className="text-link" href="#practice">
            How I work
          </a>
          <a className="text-link quiet" href={links.github}>
            GitHub
          </a>
        </p>
      </div>
      <div className="hero-art">
        <Figure slot="hero" />
      </div>
    </section>
  );
}
