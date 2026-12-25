// Asking for a card to be drawn again, by name, without knowing how it's drawn. The cards are registered in app.js.

const cards = new Map();

export const registerCard = (name, render) => cards.set(name, render);
export const redraw = (name) => cards.get(name)?.();
