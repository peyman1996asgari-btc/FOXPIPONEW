import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { IconButton } from '@/shared/ui';
import { applySession } from '../auth.session';
import { signOut } from '../data/auth.repository';

/** Top-bar button, shown only while signed in. */
export default function SignOutButton() {
  const { t } = useTranslation('auth');
  const session = useSession();
  const navigate = useNavigate();
  if (session.status !== 'authenticated') return null;
  return (
    <IconButton
      label={t('signOut')}
      icon="logout"
      flip
      onClick={() => {
        void signOut()
          .catch((error) => reportError(error, { moduleId: 'auth', code: 'SIGN_OUT_FAILED' }))
          // Even when the server cannot be reached, this device is signed out.
          .finally(() => applySession(null).then(() => navigate('/auth/login', { replace: true })));
      }}
    />
  );
}
