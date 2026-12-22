let open = () => {};

/** Settles when the opening figure stands or will not come. The background and its large library wait for that. */
export const figure = new Promise<void>((done) => (open = done));
export const settled = () => open();
