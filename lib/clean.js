// Input cleaning shared by the browser and the server.
export const validPin = (p) => /^[1-8]\d{5}$/.test(String(p).trim());
export const validPhone = (p) => /^[6-9]\d{9}$/.test(String(p));

// Strip control characters and cap the length so odd input cannot break messages or logs.
export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
