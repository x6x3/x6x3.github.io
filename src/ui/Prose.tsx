export const Pros = ({ children }: { children: string }) =>
  children.split('Objective-C').flatMap((text, i) => (i ? [<span key={i} className="whole">Objective-C</span>, text] : [text]));
