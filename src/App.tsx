import React from 'react'
import { FacilityProvider, useFacility } from '@/context/FacilityContext'
import { Stethoscope, Activity, Settings, User } from 'lucide-react'
import { ToastProvider } from '@/hooks/use-toast'
import { Toaster } from '@/components/ui/toaster'
import { TopBar } from '@/components/layout/TopBar'
import { NurseDashboard } from '@/components/NurseDashboard'
import { DoctorDashboard } from '@/components/DoctorDashboard'
import { AdminDashboard } from '@/components/AdminDashboard'
import { PlatformGuide } from '@/components/PlatformGuide'

function DashboardSwitcher() {
  const { activeRole, setActiveRole } = useFacility()

  return (
    <div className="container mx-auto max-w-7xl px-2 sm:px-4 py-4 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold tracking-tight md:text-4xl mb-2 sm:mb-4">
          {activeRole === 'NURSE' && 'Nursing Station'}
          {activeRole === 'DOCTOR' && 'Clinical Review & Decisions'}
          {activeRole === 'ADMIN' && 'Facility Operations'}
        </h1>
        <p className="text-sm sm:text-base opacity-80 max-w-2xl">
          {activeRole === 'NURSE' && 'Log daily patient temperatures and monitor patient queues.'}
          {activeRole === 'DOCTOR' && 'Review temperature trends, perform checkups, and approve discharges.'}
          {activeRole === 'ADMIN' && 'Manage facility capacity, process discharges, and track outcomes.'}
        </p>
      </div>
      
      {activeRole === 'NURSE' && <NurseDashboard />}
      {activeRole === 'DOCTOR' && <DoctorDashboard />}
      {activeRole === 'ADMIN' && <AdminDashboard />}

      {/* Mobile Bottom Navigation */}
      <div id="tour-mobile-switcher" className="md:hidden fixed bottom-0 inset-x-0 bg-background border-t border-slate-200 z-50 px-2 py-2 flex justify-around items-center shadow-[0_-4px_12px_rgba(0,0,0,0.05)] pb-safe">
        <button 
          onClick={() => setActiveRole('NURSE')}
          className={`flex flex-col items-center justify-center p-2 transition-colors w-1/3 ${activeRole === 'NURSE' ? 'text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Activity className="h-6 w-6 mb-1" />
          <span className="text-[10px] font-medium tracking-wide">Nurse</span>
        </button>
        <button 
          onClick={() => setActiveRole('DOCTOR')}
          className={`flex flex-col items-center justify-center p-2 transition-colors w-1/3 ${activeRole === 'DOCTOR' ? 'text-emerald-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Stethoscope className="h-6 w-6 mb-1" />
          <span className="text-[10px] font-medium tracking-wide">Doctor</span>
        </button>
        <button 
          onClick={() => setActiveRole('ADMIN')}
          className={`flex flex-col items-center justify-center p-2 transition-colors w-1/3 ${activeRole === 'ADMIN' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
        >
          <Settings className="h-6 w-6 mb-1" />
          <span className="text-[10px] font-medium tracking-wide">Admin</span>
        </button>
      </div>
    </div>
  )
}

function App() {
  return (
    <ToastProvider>
      <FacilityProvider>
        <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
          <PlatformGuide />
          <TopBar />
          <main className="flex-1 pb-20 md:pb-0">
            <DashboardSwitcher />
          </main>
        </div>
        <Toaster />
      </FacilityProvider>
    </ToastProvider>
  )
}

export default App
