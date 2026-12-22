/** Drawn like the figure: one weight, round ends, and its 0 wherever a node or a value is meant. */
const shapes = {
  code: (
    <>
      <path d="M7 6 2.5 12 7 18M17 6l4.5 6L17 18" />
      <ellipse cx="12" cy="12" rx="2.4" ry="3.3" />
    </>
  ),
  branch: (
    <>
      <path d="M6.5 8.6v6.8M17.5 10.2 6.5 15.4" />
      <ellipse cx="6.5" cy="5.4" rx="2.3" ry="3" />
      <ellipse cx="6.5" cy="18.6" rx="2.3" ry="3" />
      <ellipse cx="17.5" cy="7.2" rx="2.3" ry="3" />
    </>
  ),
  page: <path d="M6.5 17.5 17.5 6.5M8.5 6.5h9v9" />,
  play: <path d="M8 5.5v13l10.5-6.5Z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  top: <path d="M12 20V4.5M5.5 11 12 4.5 18.5 11" />,
  phone: <path d="M8.5 3h7a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM11 17.8h2" />,
  tablet: <path d="M5.5 3h13a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM10 17.8h4" />,
  laptop: <path d="M6 5h12a1.5 1.5 0 0 1 1.5 1.5V15h-15V6.5A1.5 1.5 0 0 1 6 5ZM2 19h20" />,
  terminal: <path d="M4.5 4h15a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM7 9l3 3-3 3M13 15h4" />,
};

export const Icon = ({ name }: { name: keyof typeof shapes }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    {shapes[name]}
  </svg>
);
