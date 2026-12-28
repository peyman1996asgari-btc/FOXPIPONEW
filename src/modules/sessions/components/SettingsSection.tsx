import { useTranslation } from 'react-i18next';
import { Panel } from '@/shared/ui';
import { useSnapshot } from '../logic/useSnapshot';
import { SessionPreferences } from './SessionPreferences';
import { ZonePicker } from './SessionView';

/** The clock's preferences inside the Settings page. */
export default function SettingsSection() {
  const { t } = useTranslation('sessions');
  const { snapshot } = useSnapshot();
  return (
    <Panel tone="sessions" title={t('name')}>
      <ZonePicker now={snapshot.now} />
      <SessionPreferences />
    </Panel>
  );
}
