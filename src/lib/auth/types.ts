/**
 * Kiểu dữ liệu chung cho lớp xác thực.
 *
 * Mọi trang chỉ làm việc với `AuthProvider`, nên đổi từ bộ giả cục bộ sang dịch
 * vụ thật về sau không phải sửa giao diện.
 */

/** Nhóm tuổi người học tự chọn trong hồ sơ. */
export type AgeGroup = 'duoi-12' | '12-15' | '16-18' | 'tren-18';

/** Thứ tự hiển thị và nhãn tiếng Việt của từng nhóm tuổi. */
export const AGE_GROUPS: readonly { id: AgeGroup; label: string }[] = [
  { id: 'duoi-12', label: 'Dưới 12 tuổi (tiểu học)' },
  { id: '12-15', label: 'Từ 12 đến 15 tuổi (lớp 6 đến lớp 9)' },
  { id: '16-18', label: 'Từ 16 đến 18 tuổi (lớp 10 đến lớp 12)' },
  { id: 'tren-18', label: 'Trên 18 tuổi (đã học xong lớp 12)' },
];

/** Phiên đăng nhập hiện tại. */
export interface AuthSession {
  /** Mã định danh ổn định của tài khoản. */
  userId: string;
  /** Tên đăng nhập đã chuẩn hóa (chữ thường). */
  username: string;
  /** Thời điểm đăng nhập, dạng ISO 8601. */
  signedInAt: string;
  /** Bộ chuyển đổi tạo ra phiên, để giao diện ghi rõ khi đang chạy bản thử. */
  provider: 'mock';
}

/** Hồ sơ hiển thị của tài khoản. */
export interface AccountProfile {
  /** Biệt danh hiển thị, 2 đến 30 ký tự. */
  nickname: string;
  /** Nhóm tuổi, `null` khi người học chưa chọn. */
  ageGroup: AgeGroup | null;
  /** Lần sửa hồ sơ gần nhất, dạng ISO 8601. */
  updatedAt: string;
}

/** Phần hồ sơ được phép sửa. */
export type ProfilePatch = Partial<Pick<AccountProfile, 'nickname' | 'ageGroup'>>;

/** Thông tin đăng nhập. Bộ giả chỉ cần tên đăng nhập. */
export interface SignInInput {
  username: string;
}

/** Hàm nghe thay đổi phiên; nhận phiên mới hoặc `null` khi đã đăng xuất. */
export type AuthListener = (session: AuthSession | null) => void;

/** Giao diện chung mà mọi bộ chuyển đổi xác thực phải cài đặt. */
export interface AuthProvider {
  /** Đăng nhập và trả về phiên mới. Ném `AuthError` khi dữ liệu không hợp lệ. */
  signIn(input: SignInInput): Promise<AuthSession>;
  /** Kết thúc phiên hiện tại; gọi khi chưa đăng nhập thì không làm gì. */
  signOut(): Promise<void>;
  /** Phiên hiện tại hoặc `null`. */
  getSession(): Promise<AuthSession | null>;
  /** Đăng ký nghe thay đổi phiên; trả về hàm hủy đăng ký. */
  onChange(listener: AuthListener): () => void;
  /** Hồ sơ của tài khoản đang đăng nhập, `null` khi chưa đăng nhập. */
  getProfile(): Promise<AccountProfile | null>;
  /** Sửa hồ sơ của tài khoản đang đăng nhập và trả về bản đã lưu. */
  updateProfile(patch: ProfilePatch): Promise<AccountProfile>;
}

/** Mã lỗi để giao diện chọn thông báo phù hợp. */
export type AuthErrorCode =
  | 'invalid-username'
  | 'invalid-nickname'
  | 'invalid-age-group'
  | 'not-signed-in'
  | 'storage-failed';

/** Lỗi nghiệp vụ của lớp xác thực, kèm thông báo tiếng Việt cho người học. */
export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
  }
}
