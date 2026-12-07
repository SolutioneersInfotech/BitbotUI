export const demoEnabled=import.meta.env?.VITE_B04_SESSION_API==="1"&&import.meta.env?.VITE_B11_DEMO==="1"&&
  globalThis.location?.origin.startsWith("http://127.0.0.1:")===true;
