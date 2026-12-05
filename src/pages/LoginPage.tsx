import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ACCOUNT_PATHS, AuthError, getAuthProvider, useAuthSession } from '@/lib/auth';
import './LoginPage.css';

function messageOf(err: unknown): string {
  return err instanceof AuthError ? err.message : 'Không thực hiện được, thử lại sau.';
}

/**
 * Trang đăng nhập bản thử, chỉ có khi bật cờ `VITE_FEATURE_ACCOUNTS`.
 *
 * Tài khoản chỉ lưu trên máy này; tiến độ học hiện có không bị ảnh hưởng.
 */
export default function LoginPage() {
  const { session, loading } = useAuthSession();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await getAuthProvider().signIn({ username });
      navigate(ACCOUNT_PATHS.profile);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <h1>Đăng nhập</h1>
      <p className="auth-note" role="note">
        Bản thử: tài khoản chỉ lưu trên trình duyệt này, chưa nối máy chủ. Tiến độ
        học của bạn vẫn giữ nguyên dù có đăng nhập hay không.
      </p>
      {loading ? null : session ? (
        <div className="auth-card">
          <p>
            Bạn đang đăng nhập với tên <strong>{session.username}</strong>.
          </p>
          <div className="auth-actions">
            <Link className="auth-button" to={ACCOUNT_PATHS.profile}>
              Xem hồ sơ
            </Link>
            <button
              type="button"
              className="auth-button auth-button--ghost"
              onClick={() => {
                setError(null);
                getAuthProvider()
                  .signOut()
                  .catch((err: unknown) => setError(messageOf(err)));
              }}
            >
              Đăng xuất
            </button>
          </div>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <form className="auth-card" onSubmit={(e) => void onSubmit(e)} noValidate>
          <label className="auth-field">
            <span>Tên đăng nhập</span>
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              required
            />
          </label>
          {error && (
            <p id="login-error" className="auth-error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="auth-button" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
          <p className="auth-hint">
            Lần đầu dùng một tên sẽ tạo tài khoản thử với tên đó trên máy này.
          </p>
        </form>
      )}
    </div>
  );
}
