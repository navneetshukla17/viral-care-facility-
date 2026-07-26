import React, { useState } from 'react'
import { useFacility } from '@/context/FacilityContext'
import { Role } from '@/types'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Calendar, RefreshCw, Activity, Users, ShieldAlert, Stethoscope, Settings } from 'lucide-react'
import { format } from 'date-fns'
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'

export function TopBar() {
  const { activeRole, setActiveRole, currentDate, simulateNextDay, resetDemoData, rooms } = useFacility()
  const [isSimulateModalOpen, setIsSimulateModalOpen] = useState(false)
  const [isResetModalOpen, setIsResetModalOpen] = useState(false)

  const occupiedBeds = rooms.filter(r => r.patient && r.patient.status !== 'DISCHARGED' && r.patient.status !== 'DECEASED').length

  return (
    <div className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-14 sm:h-16 items-center justify-between px-2 sm:px-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2 sm:gap-6 text-emerald-600 font-bold text-base sm:text-lg tracking-tight shrink-0">
          <Activity className="h-5 w-5 sm:h-6 sm:w-6" />
          <span className="hidden sm:inline">ViralCare Facility</span>
          <span className="sm:hidden">ViralCare</span>
        </div>

        <div className="flex items-center gap-2 sm:gap-6 overflow-hidden">
          <div id="tour-role-switcher" className="hidden md:flex items-center bg-slate-100/80 p-1 rounded-[12px] border border-slate-200/80 shadow-inner">
            <button 
              onClick={() => setActiveRole('NURSE')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-[10px] transition-all duration-300 ${activeRole === 'NURSE' ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
            >
              <Activity className="h-4 w-4" /> Nurse view
            </button>
            <button 
              onClick={() => setActiveRole('DOCTOR')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-[10px] transition-all duration-300 ${activeRole === 'DOCTOR' ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
            >
              <Stethoscope className="h-4 w-4" /> Doctor view
            </button>
            <button 
              onClick={() => setActiveRole('ADMIN')}
              className={`flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold rounded-[10px] transition-all duration-300 ${activeRole === 'ADMIN' ? 'bg-white text-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.08)]' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}`}
            >
              <Settings className="h-4 w-4" /> Admin view
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 bg-muted/50 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium">
            <Users className="h-3 w-3 sm:h-4 sm:w-4 text-primary" />
            <span><span className="hidden sm:inline">Capacity: </span><strong className="text-primary">{occupiedBeds} / 74</strong></span>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 sm:border-l pl-2 sm:pl-6 shrink-0">
            <div className="flex flex-col text-right mr-1 sm:mr-2">
              <span className="hidden md:inline text-xs text-muted-foreground font-semibold">Simulated Date</span>
              <span className="text-xs sm:text-sm font-bold text-foreground leading-tight sm:leading-normal">{format(new Date(currentDate), 'MMM dd, yy')}</span>
            </div>
            
            <div className="flex items-center gap-1 sm:gap-2">
              <Button id="tour-simulate-date" variant="outline" size="sm" onClick={() => setIsSimulateModalOpen(true)} className="gap-2 px-2 sm:px-3 h-8 sm:h-9">
                <Calendar className="h-4 w-4" />
                <span className="hidden md:inline">Simulate</span>
              </Button>
              <Button id="tour-reset-data" variant="destructive" size="sm" onClick={() => setIsResetModalOpen(true)} title="Reset Demo Data" className="h-8 w-8 sm:h-9 sm:w-9 px-0">
                <RefreshCw className="h-3 w-3 sm:h-4 sm:w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Simulate Next Day Mobile Modal */}
      <Dialog open={isSimulateModalOpen} onOpenChange={setIsSimulateModalOpen}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2">
            <Calendar className="h-5 w-5 text-emerald-600" />
            Simulate Next Day
          </DialogTitle>
        </DialogHeader>
        <div className="py-4 text-slate-600 text-sm leading-relaxed">
          <p>
            This feature instantly advances the hospital's internal clock forward by 24 hours.
          </p>
          <ul className="list-disc pl-5 mt-3 space-y-1">
            <li>Patients will require new daily temperature logs.</li>
            <li>Patients waiting for doctor checkups will be marked as "Awaiting Visit".</li>
            <li>Fever-free days are automatically calculated based on today's logs.</li>
          </ul>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsSimulateModalOpen(false)}>Cancel</Button>
          <Button onClick={() => { simulateNextDay(); setIsSimulateModalOpen(false); }} className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold">Advance 1 Day</Button>
        </DialogFooter>
      </Dialog>

      {/* Reset Data Mobile Modal */}
      <Dialog open={isResetModalOpen} onOpenChange={setIsResetModalOpen}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-600">
            <RefreshCw className="h-5 w-5" />
            Reset Facility Data
          </DialogTitle>
        </DialogHeader>
        <div className="py-4 text-slate-600 text-sm leading-relaxed">
          <p className="mb-2">
            Are you sure you want to completely reset the application?
          </p>
          <p>
            This action will erase all current patients, discharge records, and temperature logs, and restore the hospital to its initial fresh state with default mock data.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setIsResetModalOpen(false)}>Cancel</Button>
          <Button variant="destructive" onClick={() => { resetDemoData(); setIsResetModalOpen(false); }} className="font-bold">Reset All Data</Button>
        </DialogFooter>
      </Dialog>
    </div>
  )
}
