const DEFAULT_BRIDGE_URL = 'https://cinderella-science.vercel.app';

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (typeof window === 'undefined') {
    return normalized;
  }
  const host = window.location.hostname;
  const isLocalOrAiStudio =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.endsWith('.ai.studio') ||
    host.endsWith('.run.app');

  if (isLocalOrAiStudio) {
    return normalized;
  }

  const base = (import.meta.env.VITE_API_BASE_URL || DEFAULT_BRIDGE_URL).replace(/\/+$/, '');
  return `${base}${normalized}`;
}

export function assetUrl(relPath: string): string {
  const base = import.meta.env.BASE_URL || './';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relPath.replace(/^\/+/, '');
  return `${cleanBase}${cleanRel}`;
}
