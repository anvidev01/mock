import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router-dom'
import AppLayout from '@/layouts/AppLayout'
import AdminLayout from '@/layouts/AdminLayout'
import MarketingLayout from '@/layouts/MarketingLayout'
import { AuthProvider, RequireAuth } from '@/lib/auth'

const P = {
  Landing: lazy(() => import('@/pages/marketing/Landing')),
  Pricing: lazy(() => import('@/pages/marketing/Pricing')),
  NotFound: lazy(() => import('@/pages/marketing/NotFound')),
  Terms: lazy(() => import('@/pages/marketing/Terms')),
  PrivacyPolicy: lazy(() => import('@/pages/marketing/PrivacyPolicy')),
  Login: lazy(() => import('@/pages/auth/Login')),
  Signup: lazy(() => import('@/pages/auth/Signup')),
  ForgotPassword: lazy(() => import('@/pages/auth/ForgotPassword')),
  ResetPassword: lazy(() => import('@/pages/auth/ResetPassword')),
  VerifyEmail: lazy(() => import('@/pages/auth/VerifyEmail')),
  Onboarding: lazy(() => import('@/pages/onboarding/Onboarding')),
  Dashboard: lazy(() => import('@/pages/home/Dashboard')),
  InterviewHistory: lazy(() => import('@/pages/interview/InterviewHistory')),
  InterviewSetup: lazy(() => import('@/pages/interview/InterviewSetup')),
  DeviceCheck: lazy(() => import('@/pages/interview/DeviceCheck')),
  LiveRoom: lazy(() => import('@/pages/interview/LiveRoom')),
  Report: lazy(() => import('@/pages/report/Report')),
  ApiReport: lazy(() => import('@/pages/report/ApiReport')),
  LearningPlan: lazy(() => import('@/pages/learn/LearningPlan')),
  TopicDetail: lazy(() => import('@/pages/learn/TopicDetail')),
  Progress: lazy(() => import('@/pages/progress/Progress')),
  ResumeStudio: lazy(() => import('@/pages/resume/ResumeStudio')),
  JobList: lazy(() => import('@/pages/jobs/JobList')),
  JobNew: lazy(() => import('@/pages/jobs/JobNew')),
  JobDetail: lazy(() => import('@/pages/jobs/JobDetail')),
  QuestionBank: lazy(() => import('@/pages/practice/QuestionBank')),
  CodeWorkspace: lazy(() => import('@/pages/practice/CodeWorkspace')),
  Library: lazy(() => import('@/pages/library/Library')),
  Article: lazy(() => import('@/pages/library/Article')),
  Settings: lazy(() => import('@/pages/settings/Settings')),
  Notifications: lazy(() => import('@/pages/notifications/Notifications')),
  Bookmarks: lazy(() => import('@/pages/bookmarks/Bookmarks')),
  ResumeDefense: lazy(() => import('@/pages/defense/ResumeDefense')),
  AdminOverview: lazy(() => import('@/pages/admin/AdminOverview')),
  AdminQuestions: lazy(() => import('@/pages/admin/AdminQuestions')),
  AdminRubrics: lazy(() => import('@/pages/admin/AdminRubrics')),
  AdminContent: lazy(() => import('@/pages/admin/AdminContent')),
  AdminUsers: lazy(() => import('@/pages/admin/AdminUsers')),
  AdminUsage: lazy(() => import('@/pages/admin/AdminUsage')),
}

const s = (el: ReactNode) => <Suspense fallback={<div className="h-40" />}>{el}</Suspense>
/** Signed-in only (redirects to /login?next=). */
const a = (el: ReactNode) => <RequireAuth>{s(el)}</RequireAuth>

/**
 * Route map. Builders own the page files; only the integrator edits this table.
 *  /                      marketing          /app/...      candidate app (sidebar shell)
 *  /login /signup ...     standalone auth    /admin/...    internal console
 *  /onboarding            standalone         /app/interviews/live  full-screen room (no shell)
 */
const router = createBrowserRouter([
  {
    element: <MarketingLayout />,
    children: [
      { path: '/', element: s(<P.Landing />) },
      { path: '/pricing', element: s(<P.Pricing />) },
      { path: '/terms', element: s(<P.Terms />) },
      { path: '/privacy', element: s(<P.PrivacyPolicy />) },
      { path: '/sample-report', element: s(<div className="mx-auto max-w-[1160px] px-5 md:px-8 py-10"><P.Report /></div>) },
    ],
  },
  { path: '/login', element: s(<P.Login />) },
  { path: '/signup', element: s(<P.Signup />) },
  { path: '/forgot-password', element: s(<P.ForgotPassword />) },
  { path: '/reset-password', element: s(<P.ResetPassword />) },
  { path: '/verify-email', element: s(<P.VerifyEmail />) },
  { path: '/onboarding', element: a(<P.Onboarding />) },
  { path: '/app/interviews/check', element: a(<P.DeviceCheck />) },
  { path: '/app/interviews/live', element: a(<P.LiveRoom />) },
  {
    path: '/app',
    element: <RequireAuth><AppLayout /></RequireAuth>,
    children: [
      { index: true, element: s(<P.Dashboard />) },
      { path: 'interviews', element: s(<P.InterviewHistory />) },
      { path: 'interviews/new', element: s(<P.InterviewSetup />) },
      { path: 'interviews/:id/report', element: s(<P.ApiReport />) },
      { path: 'defense', element: s(<P.ResumeDefense />) },
      { path: 'resume', element: s(<P.ResumeStudio />) },
      { path: 'jobs', element: s(<P.JobList />) },
      { path: 'jobs/new', element: s(<P.JobNew />) },
      { path: 'jobs/:id', element: s(<P.JobDetail />) },
      { path: 'learn', element: s(<P.LearningPlan />) },
      { path: 'learn/:topic', element: s(<P.TopicDetail />) },
      { path: 'practice', element: s(<P.QuestionBank />) },
      { path: 'practice/code/:id', element: s(<P.CodeWorkspace />) },
      { path: 'library', element: s(<P.Library />) },
      { path: 'library/:slug', element: s(<P.Article />) },
      { path: 'progress', element: s(<P.Progress />) },
      { path: 'bookmarks', element: s(<P.Bookmarks />) },
      { path: 'notifications', element: s(<P.Notifications />) },
      { path: 'settings', element: <Navigate to="/app/settings/profile" replace /> },
      { path: 'settings/:section', element: s(<P.Settings />) },
    ],
  },
  {
    path: '/admin',
    element: <RequireAuth role="admin"><AdminLayout /></RequireAuth>,
    children: [
      { index: true, element: s(<P.AdminOverview />) },
      { path: 'questions', element: s(<P.AdminQuestions />) },
      { path: 'rubrics', element: s(<P.AdminRubrics />) },
      { path: 'content', element: s(<P.AdminContent />) },
      { path: 'users', element: s(<P.AdminUsers />) },
      { path: 'usage', element: s(<P.AdminUsage />) },
    ],
  },
  { path: '*', element: s(<P.NotFound />) },
])

export default function App() {
  return <AuthProvider><RouterProvider router={router} /></AuthProvider>
}
