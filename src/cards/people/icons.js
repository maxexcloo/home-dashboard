// The notebook's little icons.

// Title icons drawn like the train and ferry ones on the transport card (14px, 2px stroke).

const TITLE_ICON = {
  today: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>`,
  reminders: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/></svg>`,
};

export const LINE_ICON = {
  heart: `<svg class="heart" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.3-4.4-9.2-8.9C1.5 8.4 3.6 4.8 7 4.8c2 0 3.5 1.1 5 3 1.5-1.9 3-3 5-3 3.4 0 5.5 3.6 4.2 6.8-1.9 4.5-9.2 8.9-9.2 8.9z"/></svg>`,
  today: TITLE_ICON.today.replace('width="14" height="14"', 'width="11" height="11"'),
  reminders: TITLE_ICON.reminders.replace('width="14" height="14"', 'width="11" height="11"'),
};
