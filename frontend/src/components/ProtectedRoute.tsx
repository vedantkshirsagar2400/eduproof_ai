import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import type { UserRole } from '../types'

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRole?: UserRole
}

export function ProtectedRoute({ children, allowedRole }: ProtectedRouteProps) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#101A24] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-[#D8B36A]/30 border-t-[#D8B36A] animate-spin" />
          <p className="text-xs font-mono uppercase tracking-widest text-[#A9BDAA]">Loading Workspace</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  if (allowedRole && user.role !== allowedRole) {
    const fallback = user.role === 'faculty' ? '/faculty' : '/student'
    return <Navigate to={fallback} replace />
  }

  return <>{children}</>
}
