import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import HomePage from './pages/HomePage';
import { ACCOUNTS_ENABLED, accountRoutes } from './lib/auth/flag';

const SubjectPage = lazy(() => import('./pages/SubjectPage'));
const TopicPage = lazy(() => import('./pages/TopicPage'));
const ProgressPage = lazy(() => import('./pages/ProgressPage'));
const ReviewPage = lazy(() => import('./pages/ReviewPage'));
const ExamPage = lazy(() => import('./pages/ExamPage'));
const ExamListPage = lazy(() => import('./pages/ExamListPage'));
const ExamProblemPage = lazy(() => import('./pages/ExamProblemPage'));
const PlaybookPage = lazy(() => import('./pages/PlaybookPage'));
const PlaybookPatternPage = lazy(() => import('./pages/PlaybookPatternPage'));
const PathPage = lazy(() => import('./pages/PathPage'));
const LegalPage = lazy(() => import('./pages/legal/LegalPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Trang tài khoản chỉ được đăng ký khi bật cờ `VITE_FEATURE_ACCOUNTS`.
const ACCOUNT_PAGES = {
  login: lazy(() => import('./pages/LoginPage')),
  profile: lazy(() => import('./pages/ProfilePage')),
} as const;
const ACCOUNT_ROUTES = accountRoutes(ACCOUNTS_ENABLED);

export default function App() {
  return (
    <AppLayout>
      <Suspense fallback={<div className="page-loading">Đang tải…</div>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/hoc/:subjectId" element={<SubjectPage />} />
          <Route path="/hoc/:subjectId/:topicId" element={<TopicPage />} />
          <Route path="/tien-do" element={<ProgressPage />} />
          <Route path="/on-tap" element={<ReviewPage />} />
          <Route path="/ky-thi/:examId" element={<ExamPage />} />
          <Route path="/de-thi" element={<ExamListPage />} />
          <Route path="/de-thi/:examId" element={<ExamProblemPage />} />
          <Route path="/so-tay" element={<PlaybookPage />} />
          <Route path="/so-tay/:patternId" element={<PlaybookPatternPage />} />
          <Route path="/lo-trinh" element={<PathPage />} />
          <Route path="/chinh-sach-du-lieu" element={<LegalPage doc="chinh-sach-du-lieu" />} />
          <Route path="/dieu-khoan" element={<LegalPage doc="dieu-khoan" />} />
          <Route path="/phu-huynh" element={<LegalPage doc="phu-huynh" />} />
          {ACCOUNT_ROUTES.map(({ path, page }) => {
            const Page = ACCOUNT_PAGES[page];
            return <Route key={path} path={path} element={<Page />} />;
          })}
          <Route path="*"element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </AppLayout>
  );
}
