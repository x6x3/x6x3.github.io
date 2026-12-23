let open = () => {};

export const fig = new Promise<void>((done) => (open = done));
export const setd = () => open();
