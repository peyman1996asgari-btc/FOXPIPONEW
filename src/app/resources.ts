import type { ExtraResources } from '@/core/i18n/init';
import shellEn from '@/shells/locales/en.json';
import shellFa from '@/shells/locales/fa.json';

/** Translation namespaces owned by the shells. Wired here because the app folder is the only place that sees both core and shells. */
export const shellResources: ExtraResources = {
  fa: { shell: shellFa },
  en: { shell: shellEn },
};
