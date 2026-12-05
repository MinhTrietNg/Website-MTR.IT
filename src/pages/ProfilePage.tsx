import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ACCOUNT_PATHS,
  AGE_GROUPS,
  AuthError,
  getAuthProvider,
  notifyProfileChanged,
  useAuthSession,
  type AgeGroup,
} from '@/lib/auth';
import BackToLearning from '@/lib/auth/BackToLearning';
import './LoginPage.css';
import './ProfilePage.css';

/**
 * Trang hồ sơ bản thử: biệt danh và nhóm tuổi, chỉ có khi bật cờ
 * `VITE_FEATURE_ACCOUNTS`.
 */
export default function ProfilePage() {
  const { session, loading } = useAuthSession();
  const [nickname, setNickname] = useState('');
  const [ageGroup, setAgeGroup] = useState<AgeGroup | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!session) return;
    let alive = true;
    void getAuthProvider()
      .getProfile()
      .then((profile) => {
        if (!alive || !profile) return;
        setNickname(profile.nickname);
        setAgeGroup(profile.ageGroup ?? '');
      });
    return () => {
      alive = false;
    };
  }, [session]);

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      // Biệt danh không bắt buộc: để trống thì dùng lại tên đăng nhập.
      const profile = await getAuthProvider().updateProfile({
        nickname: nickname.trim() === '' && session ? session.username : nickname,
        ageGroup: ageGroup === '' ? null : ageGroup,
      });
      setNickname(profile.nickname);
      setSaved(true);
      notifyProfileChanged();
    } catch (err) {
      setError(err instanceof AuthError ? err.message : 'Không lưu được, thử lại sau.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="auth-page" />;

  if (!session) {
    return (
      <div className="auth-page">
        <h1>Hồ sơ</h1>
        <div className="auth-card">
          <p>Em chưa đăng nhập. Tiến độ học trên máy này vẫn còn nguyên.</p>
          <div className="auth-actions">
            <Link className="auth-button auth-button--primary" to={ACCOUNT_PATHS.login}>
              Đăng nhập
            </Link>
            <BackToLearning />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <h1>Hồ sơ</h1>
      <p className="auth-note" role="note">
        Bản thử: hồ sơ chỉ lưu trên trình duyệt này, chưa nối máy chủ. Đăng nhập
        không có mật khẩu, nên đừng dùng trên máy dùng chung.
      </p>
      <form className="auth-card" onSubmit={(e) => void onSubmit(e)} noValidate>
        <p className="profile-username">
          Em đang đăng nhập với tên <strong>{session.username}</strong> (tên này
          không đổi được).
        </p>
        <div className="auth-field">
          <label htmlFor="profile-nickname">Biệt danh</label>
          <p id="profile-nickname-hint" className="auth-field-hint">
            Hiện ở góc trên trang thay cho tên đăng nhập. Không bắt buộc: để trống
            thì dùng tên đăng nhập. Từ 2 đến 30 ký tự.
          </p>
          <input
            id="profile-nickname"
            name="nickname"
            value={nickname}
            maxLength={30}
            onChange={(e) => {
              setNickname(e.target.value);
              setSaved(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error ? 'profile-nickname-hint profile-error' : 'profile-nickname-hint'
            }
          />
        </div>
        <div className="auth-field">
          <label htmlFor="profile-age">Nhóm tuổi</label>
          <p id="profile-age-hint" className="auth-field-hint">
            Không bắt buộc. Chỉ lưu trên máy này, không hiện cho người khác.
          </p>
          <select
            id="profile-age"
            aria-describedby="profile-age-hint"
            name="ageGroup"
            value={ageGroup}
            onChange={(e) => {
              setAgeGroup(e.target.value as AgeGroup | '');
              setSaved(false);
            }}
          >
            <option value="">Chưa chọn</option>
            {AGE_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        {error && (
          <p id="profile-error" className="auth-error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p className="auth-ok" role="status">
            Đã lưu hồ sơ.
          </p>
        )}
        <div className="auth-actions">
          <button type="submit" className="auth-button auth-button--primary" disabled={busy}>
            {busy ? 'Đang lưu…' : 'Lưu hồ sơ'}
          </button>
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
                .catch((err: unknown) =>
                  setError(err instanceof AuthError ? err.message : 'Không đăng xuất được.'),
                );
            }}
          >
            Đăng xuất
          </button>
        </div>
      </form>
    </div>
  );
}
