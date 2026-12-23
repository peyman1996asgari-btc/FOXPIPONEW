import { useTranslation } from 'react-i18next';
import type { FeedItem } from './feed';

export interface FeedText {
  title: string;
  body: string | null;
}

/** The words of one feed item in the current language. Alert text comes from an i18n key; an unknown key shows a neutral sentence, never the raw key. */
export function useFeedText(): (item: FeedItem) => FeedText {
  const { t, i18n } = useTranslation('alerts');
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  return (item) => {
    if (item.announcement) {
      return { title: item.announcement.title[lang], body: item.announcement.body[lang] };
    }
    const a = item.alert;
    if (!a) return { title: t('unknownMessage'), body: null };
    const text = i18n.t(a.message_key, { ...a.params, defaultValue: '' }) as string;
    return { title: text || t('unknownMessage'), body: null };
  };
}
