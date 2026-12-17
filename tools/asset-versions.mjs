// Cache keys used by the integration checks. Change the expected key here when shipping a bundle.
export const APP_MODULE = './app.js?v=205';
export const STYLES = './styles.css?v=84';
export const GEO_SCRIPT = './geo.js?v=41';
export const CHARACTER_RUNTIME = './character-runtime.js?v=30';

export function hasAppModule(html) {
  const entries = html.match(/<script\b[^>]*\bsrc="\.\/app\.js(?:\?[^"]*)?"[^>]*>/g) ?? [];
  return entries.length === 1 && entries[0].includes('type="module"') && entries[0].includes('src="' + APP_MODULE + '"');
}
