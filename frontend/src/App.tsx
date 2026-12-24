import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { AuthProvider } from './lib/auth'
import { ToastProvider } from './lib/toast'
import { ProtectedRoute } from './components/ProtectedRoute'

import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { SignupPage } from './pages/SignupPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'

import { FacultyOverview } from './pages/faculty/FacultyOverview'
import { StudentsPage } from './pages/faculty/StudentsPage'
import { CoursesPage } from './pages/faculty/CoursesPage'
import { SubmissionsPage } from './pages/faculty/SubmissionsPage'
import { AssessmentAnalysisPage } from './pages/faculty/AssessmentAnalysisPage'
import { KnowledgeGraphPage } from './pages/faculty/KnowledgeGraphPage'
import { AIVivaPage } from './pages/faculty/AIVivaPage'
import { EvidencePassportPage } from './pages/faculty/EvidencePassportPage'
import { SettingsPage } from './pages/faculty/SettingsPage'

import { StudentOverview } from './pages/student/StudentOverview'
import { StudentResultsPage } from './pages/student/StudentResultsPage'
import { StudentGapsPage } from './pages/student/StudentGapsPage'
import { StudentPassportsPage } from './pages/student/StudentPassportsPage'

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />

              {/* Faculty Workspace */}
              <Route path="/faculty" element={<ProtectedRoute allowedRole="faculty"><FacultyOverview /></ProtectedRoute>} />
              <Route path="/faculty/students" element={<ProtectedRoute allowedRole="faculty"><StudentsPage /></ProtectedRoute>} />
              <Route path="/faculty/courses" element={<ProtectedRoute allowedRole="faculty"><CoursesPage /></ProtectedRoute>} />
              <Route path="/faculty/submissions" element={<ProtectedRoute allowedRole="faculty"><SubmissionsPage /></ProtectedRoute>} />
              <Route path="/faculty/assessments" element={<ProtectedRoute allowedRole="faculty"><AssessmentAnalysisPage /></ProtectedRoute>} />
              <Route path="/faculty/assessments/:submissionId" element={<ProtectedRoute allowedRole="faculty"><AssessmentAnalysisPage /></ProtectedRoute>} />
              <Route path="/faculty/graph" element={<ProtectedRoute allowedRole="faculty"><KnowledgeGraphPage /></ProtectedRoute>} />
              <Route path="/faculty/viva" element={<ProtectedRoute allowedRole="faculty"><AIVivaPage /></ProtectedRoute>} />
              <Route path="/faculty/passports" element={<ProtectedRoute allowedRole="faculty"><EvidencePassportPage /></ProtectedRoute>} />
              <Route path="/faculty/settings" element={<ProtectedRoute allowedRole="faculty"><SettingsPage /></ProtectedRoute>} />

              {/* Student Portal */}
              <Route path="/student" element={<ProtectedRoute allowedRole="student"><StudentOverview /></ProtectedRoute>} />
              <Route path="/student/results" element={<ProtectedRoute allowedRole="student"><StudentResultsPage /></ProtectedRoute>} />
              <Route path="/student/gaps" element={<ProtectedRoute allowedRole="student"><StudentGapsPage /></ProtectedRoute>} />
              <Route path="/student/passports" element={<ProtectedRoute allowedRole="student"><StudentPassportsPage /></ProtectedRoute>} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  )
}

export default App
