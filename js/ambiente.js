/* Ambiente: dados do config.js e se o app está em modo demonstração (sem Supabase). */

export const cfg = window.APP_CONFIG || {};

export const DEMO = !cfg.SUPABASE_URL || /COLE_AQUI/.test(cfg.SUPABASE_URL) || !window.supabase || /[?&]demo\b/.test(location.search);
