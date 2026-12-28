import { Navigate } from 'react-router';

/** /app/account moved into /app/settings; old links and bookmarks land there. */
export default function AccountPage() {
  return <Navigate to="/app/settings" replace />;
}
