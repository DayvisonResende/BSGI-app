/* Escolhe a fonte de dados: Supabase quando o config.js está preenchido, senão a demonstração. */

import { DEMO } from '../ambiente.js';
import { demoApi } from './demo.js';
import { sbApi } from './supabase.js';

export const api = DEMO ? demoApi() : sbApi();
