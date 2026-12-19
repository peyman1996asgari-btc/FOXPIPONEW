import type { ExtraResources } from '@/core/i18n/init';
import { moduleResources } from '@/modules/locale/locale';
import shellEn from '@/shells/locales/en.json';
import shellFa from '@/shells/locales/fa.json';

const modules = moduleResources();

/** Translation namespaces: one per module (collected by the locale module) plus the shells. The app folder is the only place that sees both. */
export const appResources: ExtraResources = {
  fa: { ...modules.fa, shell: shellFa },
  en: { ...modules.en, shell: shellEn },
};
