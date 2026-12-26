// Self-hosts Calcite icons and translations so the app does not depend on Esri's CDN.
import { cpSync, rmSync } from 'node:fs';
rmSync('public/calcite/assets', { recursive: true, force: true });
cpSync('node_modules/@esri/calcite-components/dist/cdn/assets', 'public/calcite/assets', { recursive: true });
