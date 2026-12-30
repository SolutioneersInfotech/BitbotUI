export type EnvName = 'development' | 'lab' | 'production';

const requestedMode = import.meta.env.VITE_APP_ENV || import.meta.env.MODE || 'development';
// Legacy is a local opt-in Vite profile, not an independent API environment.
// Keep explicit lab/production overrides working.
const mode: EnvName = requestedMode === 'legacy' ? 'development' : requestedMode as EnvName;

const defaults: Record<EnvName, { API_BASE_URL: string; AUTH_BASE_URL: string }> = {
  development: { API_BASE_URL: 'http://localhost:3000/api', AUTH_BASE_URL: 'http://localhost:3000/auth' },
  lab: { API_BASE_URL: 'https://predator-production.up.railway.app/api', AUTH_BASE_URL: 'https://lab.api.example.com/auth' },
  production: { API_BASE_URL: 'https://predator-production.up.railway.app/api', AUTH_BASE_URL: 'https://auth.example.com' }
};


const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || defaults[mode].API_BASE_URL;
const AUTH_BASE_URL = (import.meta.env.VITE_AUTH_BASE_URL as string) || defaults[mode].AUTH_BASE_URL;

export const CONFIG = {
  ENV: mode,
  API_BASE_URL,
  AUTH_BASE_URL
};

export const { ENV, API_BASE_URL: BASE_API_URL, AUTH_BASE_URL: BASE_AUTH_URL } = CONFIG;
