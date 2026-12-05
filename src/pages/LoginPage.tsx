import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ACCOUNT_PATHS, AuthError, getAuthProvider, useAuthSession } from '@/lib/auth';
import BackToLearning from '@/lib/auth/BackToLearning';
import { USERNAME_EXAMPLES, USERNAME_RULE, usernameProblem } from '@/lib/auth/username';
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
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setError(null);
    const problem = usernameProblem(username);
    setFieldError(problem);
    if (problem) {
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    try {
      await getAuthProvider().signIn({ username });
      navigate(ACCOUNT_PATHS.profile);
    } catch (err) {
      if (err instanceof AuthError && err.code === 'invalid-username') {
        setFieldError(err.message);
        inputRef.current?.focus();
      } else {
        setError(messageOf(err));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <h1>{session ? 'Tài khoản' : 'Đăng nhập'}</h1>
      <p className="auth-note" role="note">
        Bản thử: chỉ cần tên, không có mật khẩu, tài khoản lưu trên trình duyệt
        này. Ai dùng máy này cũng mở được, nên đừng đăng nhập trên máy dùng chung.
        Tiến độ học của em vẫn giữ nguyên dù có đăng nhập hay không.
      </p>
      {loading ? null : session ? (
        <div className="auth-card">
          <p>
            Em đang đăng nhập với tên <strong>{session.username}</strong>.
          </p>
          <div className="auth-actions">
            <Link className="auth-button auth-button--primary" to={ACCOUNT_PATHS.profile}>
              Xem hồ sơ
            </Link>
            <BackToLearning />
          </div>
          <div className="auth-signout">
            <button
              type="button"
              className="auth-button auth-button--link"
              onClick={() => {
                setError(null);
                getAuthProvider()
                  .signOut()
                  .then(() => setSignedOut(true))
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
          {signedOut && (
            <div className="auth-ok auth-ok--row" role="status">
              <span>Em đã đăng xuất. Tiến độ học trên máy này vẫn còn nguyên.</span>
              <BackToLearning />
            </div>
          )}
          <div className="auth-field">
            <label htmlFor="login-username">Tên đăng nhập</label>
            <p id="login-username-hint" className="auth-field-hint">
              {USERNAME_RULE} Ví dụ:{' '}
              {USERNAME_EXAMPLES.map((ex, i) => (
                <span key={ex}>
                  {i > 0 && ', '}
                  <code>{ex}</code>
                </span>
              ))}
              .
            </p>
            <input
              ref={inputRef}
              id="login-username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (fieldError) setFieldError(usernameProblem(e.target.value));
              }}
              // Rời ô là báo lỗi ngay (viền đổi màu), không đợi bấm "Đăng nhập".
              // Ô còn trống thì chưa báo, để em không bị nhắc khi chỉ lướt qua.
              onBlur={(e) => {
                const value = e.currentTarget.value;
                if (value.trim() !== '') setFieldError(usernameProblem(value));
              }}
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={
                fieldError ? 'login-username-hint login-field-error' : 'login-username-hint'
              }
              required
            />
            {fieldError && (
              <p id="login-field-error" className="auth-error" role="alert">
                {fieldError}
              </p>
            )}
          </div>
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}
          <p className="auth-hint">
            Lần đầu dùng một tên sẽ tạo tài khoản thử với tên đó trên máy này.
          </p>
          <button type="submit" className="auth-button auth-button--primary" disabled={busy}>
            {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      )}
    </div>
  );
}
