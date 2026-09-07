import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { FullPageSpinner } from '../components/common/Spinner';
import ErrorState from '../components/common/ErrorState';

// Reached by Google's top-level redirect after the backend has already set the
// httpOnly refresh cookie. No token is carried in the URL — this page just waits
// for the app-wide auth bootstrap (App.jsx -> useAuthBootstrap) to exchange that
// cookie for a session, the same way a page refresh does after email/password login.
export default function GoogleCallbackPage() {
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);

  useEffect(() => {
    if (status === 'authenticated') {
      navigate('/', { replace: true });
    } else if (status === 'unauthenticated') {
      navigate('/login?googleError=session_failed', { replace: true });
    }
  }, [status, navigate]);

  if (status === 'unauthenticated') {
    return (
      <div className="mx-auto max-w-md py-16">
        <ErrorState
          title="Sign-in failed"
          message="We couldn't complete Google sign-in. Please try again from the login page."
          onRetry={() => navigate('/login', { replace: true })}
        />
      </div>
    );
  }

  return <FullPageSpinner />;
}
