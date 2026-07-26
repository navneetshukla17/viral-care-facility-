import React, { useState } from 'react'
import { useFacility } from '@/context/FacilityContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Stethoscope, Activity, CheckCircle, AlertTriangle, Thermometer, Minus, Plus, Edit2, ArrowRight, MoreVertical } from 'lucide-react'
import { format, subDays } from 'date-fns'
import { Room } from '@/types'
import { Clock } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export function DoctorDashboard() {
  const { rooms, getDailyStatus, markDoctorVisited, markReadyForDischarge, markDeceased, currentDate, recordTemperature, historicalRecords, markDoctorDischarged } = useFacility()
  const { toast } = useToast()
  const [filter, setFilter] = useState<'ALL' | 'READY' | 'ELIGIBLE' | 'VISITED' | 'OUTCOMES'>('READY')
  const [search, setSearch] = useState('')
  
  const [actionRoom, setActionRoom] = useState<{ room: Room, type: 'VISIT' | 'CURED' | 'DECEASED' | 'RECORD_TEMP' | 'VIEW_NOTES' | 'VIEW_OUTCOME' } | null>(null)
  
  const [visitNotes, setVisitNotes] = useState<string>('')
  const [tempInput, setTempInput] = useState<string>('')
  const [tempError, setTempError] = useState<string>('')
  const [isEditingLog, setIsEditingLog] = useState(false)
  const [reasonOfDeath, setReasonOfDeath] = useState<string>('')
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null)
  
  const activeRooms = rooms.filter(r => r.patient && r.patient.status !== 'DISCHARGED' && r.patient.status !== 'DECEASED' && !r.patient.doctorDischarged)
  const outcomeRooms: Room[] = [
    ...rooms.filter(r => r.patient?.doctorDischarged),
    ...historicalRecords.map((record, index) => ({
      id: -100 - index,
      roomNumber: record.roomNumber,
      patient: record.patient
    }))
  ]

  const getTempStatusInfo = (temp: number) => {
    if (temp < 37.5) return { label: 'Normal', headerBg: 'bg-emerald-100 text-emerald-900', btn: 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 border-none shadow-none' }
    if (temp < 38.5) return { label: 'Low', headerBg: 'bg-amber-100 text-amber-900', btn: 'bg-amber-100 text-amber-900 hover:bg-amber-200 border-none shadow-none' }
    if (temp < 39.5) return { label: 'Fever', headerBg: 'bg-orange-100 text-orange-900', btn: 'bg-orange-100 text-orange-900 hover:bg-orange-200 border-none shadow-none' }
    return { label: 'High', headerBg: 'bg-red-100 text-red-900', btn: 'bg-red-100 text-red-900 hover:bg-red-200 border-none shadow-none' }
  }

  // Helper to check if eligible for discharge
  const isEligibleForDischarge = (room: Room) => {
    if (!room.patient) return false
    
    const history = room.patient.tempHistory
    
    // STRICT Safety check: Any fever in the last 3 days absolutely blocks discharge!
    for (let i = 0; i < 3; i++) {
      const d = format(subDays(new Date(currentDate), i), 'yyyy-MM-dd')
      const record = history.find(t => t.date === d)
      if (record && record.temperature > 37.5) {
        return false // Fever detected, eligibility broken!
      }
    }

    // Count how many normal days we actually have on record
    let normalDaysCount = 0
    for (let i = 0; i < 3; i++) {
      const d = format(subDays(new Date(currentDate), i), 'yyyy-MM-dd')
      const record = history.find(t => t.date === d)
      if (record && record.temperature <= 37.5) {
        normalDaysCount++
      }
    }
    
    // If they have 3 full days of normal records, they are auto-eligible
    if (normalDaysCount === 3) return true
    
    // If they were explicitly marked ready by a doctor, they are eligible 
    // (but only if they passed the strict no-fever safety check above)
    if (room.patient.status === 'READY_FOR_DISCHARGE') return true
    
    return false
  }

  const awaitingVisitCount = activeRooms.filter(r => {
    const s = getDailyStatus(r)
    return s === 'TEMP_PENDING' || s === 'TEMP_RECORDED'
  }).length
  
  const readyCount = activeRooms.filter(room => getDailyStatus(room) === 'TEMP_RECORDED').length
  const feverFreeCount = activeRooms.filter(room => getDailyStatus(room) === 'DOCTOR_VISITED' && isEligibleForDischarge(room)).length
  const visitedCount = activeRooms.filter(room => getDailyStatus(room) === 'DOCTOR_VISITED' && !isEligibleForDischarge(room)).length

  const filteredRooms = (filter === 'OUTCOMES' ? outcomeRooms : activeRooms).filter(room => {
    if (filter === 'OUTCOMES') {
      if (search) {
        const query = search.toLowerCase()
        const matchRoom = room.roomNumber.toString().includes(query)
        const matchName = room.patient?.patientName.toLowerCase().includes(query)
        if (!matchRoom && !matchName) return false
      }
      return true
    }

    const status = getDailyStatus(room)
    const isEligible = isEligibleForDischarge(room)
    
    let category = 'ALL'
    if (status === 'TEMP_RECORDED') {
      category = 'READY'
    } else if (status === 'DOCTOR_VISITED') {
      if (isEligible) {
        category = 'ELIGIBLE'
      } else {
        category = 'VISITED'
      }
    }
    
    if (filter === 'READY' && category !== 'READY') return false
    if (filter === 'ELIGIBLE' && category !== 'ELIGIBLE') return false
    if (filter === 'VISITED' && category !== 'VISITED') return false
    
    if (search) {
      const query = search.toLowerCase()
      const matchRoom = room.roomNumber.toString().includes(query)
      const matchName = room.patient?.patientName.toLowerCase().includes(query)
      if (!matchRoom && !matchName) return false
    }
    
    return true
  }).sort((a, b) => {
    // 1. Newly admitted patients (no temp history) at the very top
    const aNoTemp = a.patient?.tempHistory.length === 0 ? 1 : 0
    const bNoTemp = b.patient?.tempHistory.length === 0 ? 1 : 0
    if (aNoTemp !== bNoTemp) return bNoTemp - aNoTemp

    // 2. Patients admitted today next
    const aAdmittedToday = a.patient?.admissionDate === currentDate ? 1 : 0
    const bAdmittedToday = b.patient?.admissionDate === currentDate ? 1 : 0
    if (aAdmittedToday !== bAdmittedToday) return bAdmittedToday - aAdmittedToday

    // 3. Room number
    return a.roomNumber - b.roomNumber
  })

  const handleDecrement = () => {
    setTempError('')
    const val = parseFloat(tempInput || '36.5')
    setTempInput((val - 0.1).toFixed(1))
  }

  const handleIncrement = () => {
    setTempError('')
    const val = parseFloat(tempInput || '36.5')
    setTempInput((val + 0.1).toFixed(1))
  }

  const confirmAction = () => {
    if (!actionRoom) return
    const { room, type } = actionRoom
    if (type === 'VISIT') {
      const finalNotes = visitNotes.trim()
      markDoctorVisited(room.id, 'Doctor on Duty', finalNotes || 'Routine checkup completed.')
    } else if (type === 'CURED') {
      markReadyForDischarge(room.id)
    } else if (type === 'DECEASED') {
      if (!reasonOfDeath.trim()) {
        toast({ title: "Error", description: "Reason of death is required.", type: 'error' })
        return
      }
      markDeceased(room.id, reasonOfDeath.trim())
    } else if (type === 'RECORD_TEMP') {
      const val = parseFloat(tempInput)
      if (isNaN(val) || val < 35.0 || val > 42.0) {
        setTempError('Enter a realistic temperature (35.0-42.0°C)')
        return
      }
      recordTemperature(room.id, val, 'Doctor (Attending)')
    }
    setActionRoom(null)
    setVisitNotes('')
    setTempInput('')
    setTempError('')
    setIsEditingLog(false)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <Card id="tour-doctor-ready">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Awaiting Doctor Visit</CardTitle>
            <Stethoscope className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{awaitingVisitCount}</div>
          </CardContent>
        </Card>
        <Card id="tour-doctor-eligible">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Fever-Free & Visited</CardTitle>
            <CheckCircle className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{feverFreeCount}</div>
          </CardContent>
        </Card>
        <Card className="col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Visited Today</CardTitle>
            <Activity className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{visitedCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mb-6">
        <div className="flex border-b w-full sm:w-auto overflow-x-auto [&::-webkit-scrollbar]:hidden gap-6 px-2">
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'READY' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('READY')}
          >
            Ready for Checkup ({readyCount})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'VISITED' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('VISITED')}
          >
            Visited ({visitedCount})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'ELIGIBLE' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('ELIGIBLE')}
          >
            Eligible for Discharge ({feverFreeCount})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'ALL' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('ALL')}
          >
            All Patients ({activeRooms.length})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'OUTCOMES' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('OUTCOMES')}
          >
            Outcomes ({outcomeRooms.length})
          </button>
        </div>
        <div className="w-full sm:w-72">
          <Input 
            placeholder="Search by Room No. or Patient Name" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div className="text-center p-8 bg-card rounded-[16px] border border-dashed">
          <p className="text-muted-foreground">No patients found matching the current filters.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRooms.map((room, idx) => {
            const status = getDailyStatus(room)
          const isPendingTemp = status === 'TEMP_PENDING'
          const isVisited = status === 'DOCTOR_VISITED'
          const eligible = isEligibleForDischarge(room)
          const todayTemp = room.patient?.tempHistory.find(t => t.date === currentDate)
          const tempInfo = todayTemp ? getTempStatusInfo(todayTemp.temperature) : null
          
          let headerColorClass = tempInfo?.headerBg
          if (isPendingTemp) headerColorClass = 'bg-amber-100 text-amber-900'
          if (isVisited) headerColorClass = 'bg-blue-100 text-blue-900'
          if (eligible && !isVisited) headerColorClass = 'bg-emerald-100 text-emerald-900'
          
          const isDeceased = room.patient?.status === 'DECEASED'
          
          return (
              <Card 
                key={room.id} 
                id={idx === 0 ? 'tour-doctor-card' : undefined}
                className={`overflow-hidden border-0 ring-1 ring-border shadow-sm flex flex-col bg-card transition-all ${isDeceased ? 'opacity-70 grayscale-[50%]' : ''} ${filter === 'OUTCOMES' ? 'cursor-pointer hover:ring-primary' : ''}`}
                onClick={filter === 'OUTCOMES' ? () => setActionRoom({ room, type: 'VIEW_OUTCOME' }) : undefined}
              >
                <div className={`px-4 py-3 flex justify-between items-center ${headerColorClass}`}>
                  <span className="font-semibold tracking-tight">Room {room.roomNumber.toString().padStart(2, '0')}</span>
                  <div className="flex items-center gap-1.5 text-sm font-medium opacity-90">
                    {room.patient?.status === 'DECEASED' ? (
                      <><AlertTriangle className="w-4 h-4" /> Deceased</>
                    ) : room.patient?.status === 'DISCHARGED' ? (
                      <><CheckCircle className="w-4 h-4" /> Discharged</>
                    ) : isPendingTemp ? (
                      <><Clock className="w-4 h-4" /> Temp pending</>
                    ) : isVisited ? (
                      <><CheckCircle className="w-4 h-4" /> Visited</>
                    ) : eligible ? (
                      <><CheckCircle className="w-4 h-4" /> Temperature checked</>
                    ) : (
                      <><Thermometer className="w-4 h-4" /> {tempInfo?.label} ({todayTemp?.temperature.toFixed(1)}°C)</>
                    )}
                  </div>
                </div>
                
                <div className="p-4 flex-1 flex flex-col">
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-foreground tracking-tight">{room.patient?.patientName}</h3>
                    <p className="text-sm text-muted-foreground mt-0.5 font-medium">
                      {room.patient?.age}y • {room.patient?.gender} • Admitted {format(new Date(room.patient?.admissionDate || currentDate), 'MMM dd')}
                    </p>
                  </div>
                <div className="flex-1 flex flex-col justify-end mt-4 space-y-4">
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      3-Day Temperature Trend
                    </h4>
                    <div className="flex gap-2 text-sm">
                      {(() => {
                        const history = [...(room.patient?.tempHistory || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                        const targetDate = room.patient?.status === 'DISCHARGED' && room.patient.dischargeDate ? room.patient.dischargeDate : currentDate
                        const hasTargetDate = history.some(h => h.date === targetDate)
                        const isOutcome = ['DISCHARGED', 'DECEASED', 'READY_FOR_DISCHARGE'].includes(room.patient?.status || '')
                        
                        const displaySlots = []
                        if (hasTargetDate || isOutcome) {
                          displaySlots.push(...history.slice(-3))
                        } else {
                          displaySlots.push(...history.slice(-2))
                          displaySlots.push({ date: currentDate, temperature: 0, recordedAt: '', recordedBy: '' })
                        }
                        
                        while (displaySlots.length < 3) {
                          displaySlots.unshift(null)
                        }

                        return displaySlots.map((record, idx) => {
                          if (!record) {
                            return (
                              <div key={`empty-${idx}`} className="flex-1 p-2 rounded-[6px] border border-dashed bg-muted/40 text-center flex flex-col justify-center">
                                <div className="text-xs mb-1 text-muted-foreground font-medium">-</div>
                                <div className="text-muted-foreground mt-2">-</div>
                              </div>
                            )
                          }
                          
                          const isToday = record.date === currentDate
                          const dateLabel = isToday ? 'Today' : format(new Date(record.date), 'MMM dd')
                          const temp = record.temperature
                          const isHigh = temp > 37.5
                          
                          if (temp === 0) {
                             return (
                               <div key={`pending-${idx}`} className="flex-1 p-2 rounded-[6px] border border-dashed bg-muted/40 text-center flex flex-col justify-center">
                                 <div className="text-xs mb-1 text-muted-foreground font-medium">Today</div>
                                 <div className="text-muted-foreground mt-2">-</div>
                               </div>
                             )
                          }

                          return (
                            <div key={`record-${idx}`} className={`flex-1 p-2 rounded-[6px] border text-center flex flex-col justify-center transition-colors ${isHigh ? 'bg-orange-50/50 border-orange-200' : 'bg-emerald-50/50 border-emerald-200'}`}>
                              <div className="text-xs mb-1 opacity-80 font-medium">{dateLabel}</div>
                              <div className={`font-semibold ${isHigh ? 'text-orange-700' : 'text-emerald-700'}`}>
                                <div className="text-[10px] uppercase tracking-wider mb-0.5 opacity-90">{isHigh ? 'High/Fever' : 'Normal'}</div>
                                <div className="text-sm">{temp.toFixed(1)}°C</div>
                              </div>
                            </div>
                          )
                        })
                      })()}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2 pt-4 mt-4 border-t">
                  {filter === 'OUTCOMES' ? (
                    <div className={`w-full text-center py-2.5 text-sm font-bold rounded-md border ${room.patient?.status === 'DECEASED' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                      {room.patient?.status === 'DECEASED' ? 'Patient Deceased' : (room.patient?.doctorDischarged ? 'Patient sent for discharge' : 'Patient Discharged')}
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2 items-center w-full">
                        <div className="flex-1">
                          {isEligibleForDischarge(room) && isVisited ? (
                            <div className="w-full text-center py-2.5 text-xs sm:text-sm font-medium text-emerald-700 bg-emerald-50 rounded-md border border-emerald-100">
                              Fulfills 3-day fever-free criteria.
                            </div>
                          ) : (
                            <Button 
                              variant={isVisited ? 'outline' : 'default'}
                              className={`w-full font-bold text-xs sm:text-sm px-1 sm:px-4 transition-colors ${isVisited ? 'text-muted-foreground hover:bg-slate-200 hover:text-slate-900' : 'hover:bg-blue-700'}`}
                              onClick={() => setActionRoom({ room, type: isVisited ? 'VIEW_NOTES' : 'VISIT' })}
                            >
                              {isVisited ? 'View Notes' : 'Mark Visited'}
                            </Button>
                          )}
                        </div>

                        {filter === 'ALL' && (
                          <Button 
                            size="icon"
                            className={`shrink-0 h-9 w-9 sm:h-10 sm:w-10 rounded-full transition-colors ${!todayTemp ? 'hover:bg-blue-700' : 'hover:bg-slate-200 hover:text-slate-900'}`}
                            variant={!todayTemp ? 'default' : 'outline'}
                            onClick={() => {
                              setActionRoom({ room, type: 'RECORD_TEMP' })
                              setTempInput(todayTemp?.temperature.toFixed(1) || '')
                              setIsEditingLog(false)
                            }}
                            title={!todayTemp ? "Record temp" : "View / Edit Log"}
                          >
                            {!todayTemp ? (
                              <Thermometer className="h-5 w-5" />
                            ) : (
                              <Edit2 className="h-5 w-5 opacity-70" />
                            )}
                          </Button>
                        )}
                        {/* NEW LOCATION FOR 3-DOTS BUTTON */}
                        {isVisited && !isEligibleForDischarge(room) && (
                          <div className="relative shrink-0">
                            <Button 
                              variant="outline"
                              size="icon"
                              className="h-9 w-9 sm:h-10 sm:w-10 rounded-full text-red-600 border-red-200 hover:bg-red-50 font-bold shadow-sm transition-colors"
                              onClick={() => setOpenDropdownId(openDropdownId === room.id ? null : room.id)}
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                            
                            {openDropdownId === room.id && (
                              <>
                                <div 
                                  className="fixed inset-0 z-40"
                                  onClick={() => setOpenDropdownId(null)}
                                />
                                <div className="absolute right-0 bottom-full mb-2 w-48 bg-white rounded-md shadow-lg border border-slate-200 z-50 py-1 overflow-hidden">
                                  <button 
                                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 flex items-center transition-colors"
                                    onClick={() => {
                                      setActionRoom({ room, type: 'DECEASED' })
                                      setOpenDropdownId(null)
                                    }}
                                  >
                                    <AlertTriangle className="w-4 h-4 mr-2" />
                                    Mark Deceased
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* OUTCOMES ROW */}
                      {isVisited && isEligibleForDischarge(room) && (
                        <div className="flex gap-2 w-full mt-1">
                          <Button 
                            className="flex-1 bg-emerald-600 hover:bg-emerald-700 font-bold text-white shadow-sm text-xs sm:text-sm px-1 sm:px-4"
                            onClick={() => setActionRoom({ room, type: 'CURED' })}
                            disabled={room.patient?.status === 'READY_FOR_DISCHARGE'}
                          >
                            <CheckCircle className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                            {room.patient?.status === 'READY_FOR_DISCHARGE' ? 'Marked Cured' : 'Mark Cured'}
                          </Button>
                          {room.patient?.status === 'READY_FOR_DISCHARGE' && (
                            <Button
                              className="shrink-0 h-9 sm:h-10 px-3 sm:px-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm font-bold text-xs sm:text-sm flex items-center"
                              onClick={() => markDoctorDischarged(room.id)}
                            >
                              Discharge <ArrowRight className="w-3 h-3 sm:w-4 sm:h-4 ml-1.5" />
                            </Button>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </Card>
          )
        })}
      </div>
      )}

      <Dialog open={!!actionRoom} onOpenChange={(open) => {
        if (!open) {
          setActionRoom(null)
          setVisitNotes('')
          setTempInput('')
          setTempError('')
          setIsEditingLog(false)
        }
      }}>
        <DialogHeader>
          <DialogTitle className="font-bold text-2xl sm:text-xl flex flex-col sm:block">
            <span>
              {actionRoom?.type === 'VISIT' ? 'Mark Doctor Visit' : 
               actionRoom?.type === 'CURED' ? 'Confirm Patient Cured' : 
               actionRoom?.type === 'DECEASED' ? 'Confirm Deceased Status' : 
               actionRoom?.type === 'VIEW_NOTES' ? 'Doctor Visit Notes' : 
               actionRoom?.type === 'VIEW_OUTCOME' ? 'Patient Outcome Data' :
               (!isEditingLog && actionRoom?.room.patient?.tempHistory.find(t => t.date === currentDate) ? 'Temperature Log' : (isEditingLog ? 'Modify Record' : 'Record Temperature'))}
            </span>
            <span className="hidden sm:inline"> - </span>
            <span>Room {actionRoom?.room.roomNumber.toString().padStart(2, '0')}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="py-4 space-y-4 max-h-[60vh] overflow-y-auto px-1">
          <div className="text-sm border-b pb-4 mb-4">
            <p className="font-medium text-lg">{actionRoom?.room.patient?.patientName}</p>
            <p className="text-muted-foreground mt-1">
              {actionRoom?.room.patient?.age}y • {actionRoom?.room.patient?.gender} • Admitted {actionRoom?.room.patient?.admissionDate ? format(new Date(actionRoom.room.patient.admissionDate), 'MMM dd') : ''}
            </p>
          </div>

          {actionRoom?.type === 'VIEW_OUTCOME' && (
            <div className="space-y-4">
              {actionRoom.room.patient?.status === 'DECEASED' ? (
                <div className="p-4 bg-red-50 border border-red-200 rounded-md">
                  <h4 className="font-bold text-red-900 text-lg mb-2 flex items-center">
                    <AlertTriangle className="w-5 h-5 mr-2" />
                    Patient Deceased
                  </h4>
                  <div className="space-y-2 text-sm text-red-800">
                    <div className="flex justify-between border-b border-red-200/50 pb-2">
                      <span className="font-medium opacity-80">Time of Death</span>
                      <span className="font-bold">{actionRoom.room.patient.timeOfDeath || 'Unknown'}</span>
                    </div>
                    <div className="pt-2">
                      <span className="font-medium opacity-80 block mb-1">Reason for Death</span>
                      <p className="bg-red-100/50 p-3 rounded text-red-900 font-medium">
                        {actionRoom.room.patient.reasonOfDeath || 'No clinical reason provided.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : actionRoom.room.patient?.status === 'DISCHARGED' ? (
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                  <h4 className="font-bold text-blue-900 text-lg mb-2 flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Patient Discharged
                  </h4>
                  <div className="space-y-2 text-sm text-blue-800">
                    <div className="flex justify-between border-b border-blue-200/50 pb-2">
                      <span className="font-medium opacity-80">Date of Discharge</span>
                      <span className="font-bold">{actionRoom.room.patient?.dischargeDate ? format(new Date(actionRoom.room.patient.dischargeDate), 'MMMM dd, yyyy') : 'Unknown'}</span>
                    </div>
                    <div className="pt-2">
                      <span className="font-medium opacity-80 block mb-1">Discharge Criteria</span>
                      <p className="bg-blue-100/50 p-3 rounded text-blue-900 font-medium">
                        Patient successfully fulfilled the 3-day fever-free requirement and was cleared by attending physician.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md">
                  <h4 className="font-bold text-emerald-900 text-lg mb-2 flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Ready for Discharge
                  </h4>
                  <div className="space-y-2 text-sm text-emerald-800">
                    <div className="pt-2">
                      <span className="font-medium opacity-80 block mb-1">Current Status</span>
                      <p className="bg-emerald-100/50 p-3 rounded text-emerald-900 font-medium">
                        Patient has been marked as cured by the attending physician and is awaiting official discharge processing from the administration.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {actionRoom?.type === 'RECORD_TEMP' && (() => {
            const existingTemp = actionRoom.room.patient?.tempHistory.find(t => t.date === currentDate)
            return (
              <div className="space-y-4">
                {!isEditingLog && existingTemp ? (
                  <>
                    <div className="p-4 bg-muted rounded-md space-y-2 border">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground font-medium">Today's Temperature</span>
                        <span className="font-bold text-lg text-emerald-600">{existingTemp.temperature.toFixed(2)}°C</span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-2 border-t pt-2">
                        Recorded at <span className="font-medium text-foreground">{existingTemp.recordedAt}</span> by <span className="font-medium text-foreground">{existingTemp.recordedBy}</span>
                      </div>
                    </div>

                    {existingTemp.editHistory && existingTemp.editHistory.length > 0 && (
                      <div className="mt-2">
                        <h5 className="text-xs font-semibold uppercase text-muted-foreground mb-2 tracking-wider">Edit Trail</h5>
                        <div className="space-y-2">
                          {existingTemp.editHistory.map((edit, idx) => (
                            <div key={idx} className="text-xs p-2 bg-muted/50 rounded-[6px] border border-dashed flex justify-between items-center">
                              <span className="text-muted-foreground">Previous: <span className="font-semibold text-foreground">{edit.previousTemp.toFixed(2)}°C</span></span>
                              <span className="text-muted-foreground text-right">Modified at {edit.modifiedAt}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <Button className="w-full" variant="outline" onClick={() => setIsEditingLog(true)}>
                      Modify Entry
                    </Button>
                  </>
                ) : (
                  <>
                    {existingTemp && (
                      <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-md text-sm">
                        <AlertTriangle className="inline h-4 w-4 mr-2 -mt-0.5" />
                        Temp already recorded today ({existingTemp.temperature.toFixed(2)}°C at {existingTemp.recordedAt}). Submitting will overwrite today's record.
                      </div>
                    )}
          
                    <div className="space-y-4">
                      <label className="text-sm font-medium text-muted-foreground">Record Today's Temperature (°C)</label>
                      <div className="flex items-center justify-between gap-4 bg-muted/30 p-4 rounded-[16px] border border-dashed">
                        <Button type="button" variant="outline" size="icon" className="h-14 w-14 rounded-full bg-background shrink-0 shadow-sm transition-transform active:scale-95" onClick={handleDecrement}>
                          <Minus className="h-6 w-6" />
                        </Button>
                        <div className="relative group flex items-center justify-center">
                          <input 
                            type="number" 
                            value={tempInput}
                            onChange={e => { setTempInput(e.target.value); setTempError(''); }}
                            className="text-center text-5xl font-bold h-16 w-36 bg-transparent border-none focus:outline-none focus:ring-0 text-foreground [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            placeholder="37.5"
                          />
                          <span className="text-2xl font-medium text-muted-foreground/50 pointer-events-none absolute -right-2">°C</span>
                        </div>
                        <Button type="button" variant="outline" size="icon" className="h-14 w-14 rounded-full bg-background shrink-0 shadow-sm transition-transform active:scale-95" onClick={handleIncrement}>
                          <Plus className="h-6 w-6" />
                        </Button>
                      </div>

                      <div className="flex flex-wrap justify-center gap-2 pt-2">
                        <Badge variant="outline" className="px-3 py-1.5 cursor-pointer hover:bg-muted text-sm font-medium transition-colors" onClick={() => { setTempInput('36.5'); setTempError(''); }}>Normal (36.5)</Badge>
                        <Badge variant="outline" className="px-3 py-1.5 cursor-pointer hover:bg-muted text-sm font-medium transition-colors" onClick={() => { setTempInput('37.5'); setTempError(''); }}>Low (37.5)</Badge>
                        <Badge variant="outline" className="px-3 py-1.5 cursor-pointer hover:bg-amber-50 hover:text-amber-700 hover:border-amber-300 text-sm font-medium transition-colors text-amber-600 border-amber-200" onClick={() => { setTempInput('38.5'); setTempError(''); }}>Fever (38.5)</Badge>
                        <Badge variant="outline" className="px-3 py-1.5 cursor-pointer hover:bg-red-50 hover:text-red-700 hover:border-red-300 text-sm font-medium transition-colors text-red-600 border-red-200" onClick={() => { setTempInput('39.5'); setTempError(''); }}>High (39.5)</Badge>
                      </div>

                      {tempError && <p className="text-sm text-red-500 text-center font-medium">{tempError}</p>}
                    </div>
                  </>
                )}
              </div>
            )
          })()}

          {actionRoom?.type === 'VIEW_NOTES' && (
            <div className="space-y-4">
              <div className="p-4 bg-muted/30 rounded-lg space-y-3">
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Recorded Notes</h4>
                  <p className="text-base font-medium leading-relaxed text-slate-800 whitespace-pre-wrap">
                    {(() => {
                      const todayVisit = actionRoom.room.patient?.doctorVisits.find(v => v.date === currentDate)
                      return todayVisit?.notes || 'No notes available for today.'
                    })()}
                  </p>
                </div>
              </div>
            </div>
          )}

          {actionRoom?.type === 'VISIT' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Quick Select Treatment Option</label>
                <div className="flex flex-col gap-2">
                  {['Continue current treatment', 'Increase current dosage', 'Need to change the current treatment'].map(preset => (
                    <Button 
                      key={preset} 
                      variant="outline" 
                      className="justify-start text-left whitespace-normal h-auto py-3 w-full" 
                      onClick={() => setVisitNotes(prev => prev ? `${prev} - ${preset}` : preset)}
                    >
                      {preset}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Additional Notes</label>
                <textarea 
                  value={visitNotes}
                  onChange={e => setVisitNotes(e.target.value)}
                  className="w-full min-h-[100px] p-3 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  placeholder="Type any additional observations or summaries here..."
                />
              </div>
            </div>
          )}

          {actionRoom?.type === 'CURED' && !isEligibleForDischarge(actionRoom.room) && (
             <div className="p-3 bg-amber-50 text-amber-800 border border-amber-200 rounded-md text-sm mb-4">
               <AlertTriangle className="inline h-4 w-4 mr-2 -mt-0.5" />
               Patient has not been fever-free for 3 full days. Are you sure you want to override and mark as cured?
             </div>
          )}
          {actionRoom?.type === 'DECEASED' && (
             <div className="space-y-4">
               <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-md text-sm">
                 <AlertTriangle className="inline h-4 w-4 mr-2 -mt-0.5" />
                 This action is irreversible. Confirm marking Room {actionRoom.room.roomNumber} patient as deceased?
               </div>
               <div className="space-y-2">
                 <label className="text-sm font-medium text-slate-700">Reason of Death <span className="text-red-500">*</span></label>
                 <Input 
                   value={reasonOfDeath}
                   onChange={(e) => setReasonOfDeath(e.target.value)}
                   placeholder="Enter clinical reason..."
                   className="w-full"
                 />
               </div>
             </div>
          )}
          
          {(actionRoom?.type === 'CURED') && (
            <p className="text-sm mt-4">
              Are you sure you want to proceed with this action for <strong>{actionRoom?.room.patient?.patientName}</strong> in Room {actionRoom?.room.roomNumber}?
            </p>
          )}
        </div>

        <DialogFooter className="flex flex-col sm:flex-row flex-wrap items-center sm:justify-between w-full gap-4 mt-6 sm:space-x-0">
          {(actionRoom?.type === 'VIEW_NOTES' || actionRoom?.type === 'VIEW_OUTCOME') ? (
            <div className="flex w-full justify-end">
              <Button variant="default" onClick={() => setActionRoom(null)} className="px-8">Close</Button>
            </div>
          ) : actionRoom?.type === 'VISIT' ? (
            <>
              <div className="flex gap-2 w-full sm:w-auto flex-1">
                <span 
                  className="flex-1 flex"
                  title={!isEligibleForDischarge(actionRoom.room) ? "Cannot mark as cured: Patient has not fulfilled the 3-day no fever criterion." : undefined}
                >
                  <Button 
                    variant="default" 
                    className="bg-emerald-600 hover:bg-emerald-700 text-white border-none min-w-0 w-full px-2 text-xs sm:text-sm disabled:opacity-50" 
                    disabled={!isEligibleForDischarge(actionRoom.room)}
                    onClick={() => setActionRoom({ room: actionRoom.room, type: 'CURED' })}
                  >
                    Mark Cured
                  </Button>
                </span>
                <Button variant="default" className="bg-red-600 hover:bg-red-700 text-white border-none min-w-0 flex-1 px-2 text-xs sm:text-sm" onClick={() => setActionRoom({ room: actionRoom.room, type: 'DECEASED' })}>Mark Deceased</Button>
              </div>
              <div className="flex gap-2 w-full sm:w-auto flex-1 justify-end">
                <Button variant="outline" onClick={() => setActionRoom(null)} className="min-w-0 flex-1 sm:flex-initial px-4">Cancel</Button>
                <Button variant="default" onClick={confirmAction} className="min-w-0 flex-1 sm:flex-initial px-4">Save Visit Notes</Button>
              </div>
            </>
          ) : actionRoom?.type === 'RECORD_TEMP' ? (
            (() => {
              const existingTemp = actionRoom.room.patient?.tempHistory.find(t => t.date === currentDate)
              return (
                <div className="flex gap-2 w-full justify-end">
                  <Button variant="outline" onClick={() => setActionRoom(null)} className="min-w-0 px-6">
                    {!isEditingLog && existingTemp ? 'Close' : 'Cancel'}
                  </Button>
                  {(!existingTemp || isEditingLog) && (
                    <Button variant="default" onClick={confirmAction} className="min-w-0 px-6">
                      Save Record
                    </Button>
                  )}
                </div>
              )
            })()
          ) : (
            <div className="flex gap-2 w-full justify-end">
              <Button variant="outline" onClick={() => setActionRoom(null)} className="min-w-0 px-6">Cancel</Button>
              <Button variant={actionRoom?.type === 'DECEASED' ? 'destructive' : 'default'} onClick={confirmAction} className="min-w-0 px-6">
                Confirm
              </Button>
            </div>
          )}
        </DialogFooter>
      </Dialog>
    </div>
  )
}
