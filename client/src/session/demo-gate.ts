export const demoEnabled=import.meta.env?.VITE_B04_SESSION_API==="1"&&import.meta.env?.VITE_B11_DEMO==="1"&&
  globalThis.location?.origin.startsWith("http://127.0.0.1:")===true;
export const stagingEnabled=import.meta.env?.VITE_B14_STAGING==="1"&&
  import.meta.env?.VITE_B04_SESSION_API==="1"&&globalThis.location?.protocol==="https:";
import {standardProfile} from './runtime-profile.ts';
export const standardEnabled=standardProfile(import.meta.env??{},globalThis.location?.protocol??'');

export const standardRequested=import.meta.env?.VITE_B15_STANDARD==="1";
