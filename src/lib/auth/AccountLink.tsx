import { NavLink } from 'react-router-dom';
import { useAccountEntry } from './index';

function UserIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <circle cx="8" cy="5.5" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M2.75 13.5c.6-2.5 2.7-4 5.25-4s4.65 1.5 5.25 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Mục tài khoản trên header, đặt cạnh nút sáng/tối.
 *
 * Chỉ được nạp khi bật cờ `VITE_FEATURE_ACCOUNTS`. Màn hẹp chỉ còn biểu tượng;
 * nhãn truy cập và tiêu đề vẫn ghi đủ chữ.
 */
export default function AccountLink() {
  const entry = useAccountEntry();
  const name = entry.signedIn ? `Hồ sơ của ${entry.label}` : entry.label;
  return (
    <NavLink
      to={entry.to}
      className={({ isActive }) => `layout-account${isActive ? ' is-active' : ''}`}
      aria-label={name}
      title={name}
    >
      <UserIcon />
      <span className="layout-account-text" aria-hidden="true">
        {entry.label}
      </span>
    </NavLink>
  );
}
