import type { ExtraResources } from '@/core/i18n/init';
import shellEn from '@/shells/locales/en.json';
import shellFa from '@/shells/locales/fa.json';

type Json = { default: object };

/** Translation files of every module, namespace = module id. M3 moves this loading into the locale module. */
function moduleNamespaces(files: Record<string, Json>, locale: 'fa' | 'en'): Record<string, object> {
  const out: Record<string, object> = {};
  for (const [path, mod] of Object.entries(files)) {
    const [, , , id, , file] = path.split('/'); // /src/modules/<id>/locales/<locale>.json
    if (file === `${locale}.json` && id) out[id] = mod.default;
  }
  return out;
}

const moduleFiles = import.meta.glob<Json>('/src/modules/*/locales/*.json', { eager: true });

/** Translation namespaces owned by the shells and the modules. Wired here because the app folder is the only place that sees all of core, shells and modules. */
export const appResources: ExtraResources = {
  fa: { shell: shellFa, ...moduleNamespaces(moduleFiles, 'fa') },
  en: { shell: shellEn, ...moduleNamespaces(moduleFiles, 'en') },
};
