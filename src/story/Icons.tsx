type Drawing = [width: number, ...strokes: string[]];

/** The head of the mark, opened into a C, does most of the work here. */
const open = 'M21.2 12.2A9.2 12.4 0 1 0 21.2 27.8';

const drawings: Record<string, Drawing> = {
  'C++': [54, open, 'M27.6 20h8M31.6 16v8M41.6 20h8M45.6 16v8'],
  Swift: [44, 'M5 25.5C13 33 25 33.5 32 29C35 27.2 38 28.5 39.5 32.5C39.5 21 34 11 25 5.5C28.5 13 27.5 18 25 22L11 8.5'],
  'Objective-C': [44, 'M10 5H4.5v30H10M34 5h5.5v30H34', 'M27 14.4A6.8 9.2 0 1 0 27 25.6'],
  C: [26, open],
};

export function Icon({ of }: { of: string }) {
  const [width, ...strokes] = drawings[of];
  return (
    <svg
      className="tongue-icon"
      viewBox={`3 0 ${width - 3} 40`}
      width={width - 3}
      height="40"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {strokes.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
