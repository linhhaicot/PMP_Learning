export const readLocal = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
export const writeLocal = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };
