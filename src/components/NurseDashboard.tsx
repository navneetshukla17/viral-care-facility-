import React, { useState } from 'react'
import { useFacility } from '@/context/FacilityContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Thermometer, ThermometerSun, AlertCircle, Minus, Plus, Clock, Edit2 } from 'lucide-react'
import { Room } from '@/types'
import { format, subDays } from 'date-fns'

export function NurseDashboard() {
  const { rooms, getDailyStatus, recordTemperature, currentDate } = useFacility()
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'RECORDED'>('PENDING')
  const [search, setSearch] = useState('')
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null)
  const [tempInput, setTempInput] = useState('')
  const [tempError, setTempError] = useState('')
  const [isEditingLog, setIsEditingLog] = useState(false)

  const getTempStatusInfo = (temp: number) => {
    if (temp < 36.5) return { label: 'Low', color: 'bg-amber-100 text-amber-800 hover:bg-amber-200', headerBg: 'bg-amber-100 text-amber-900', btn: 'bg-amber-100 text-amber-900 hover:bg-amber-200 border-none shadow-none', text: 'text-amber-600' }
    if (temp <= 37.5) return { label: 'Normal', color: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200', headerBg: 'bg-emerald-100 text-emerald-900', btn: 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200 border-none shadow-none', text: 'text-emerald-600' }
    if (temp < 38.5) return { label: 'Fever', color: 'bg-orange-100 text-orange-800 hover:bg-orange-200', headerBg: 'bg-orange-100 text-orange-900', btn: 'bg-orange-100 text-orange-900 hover:bg-orange-200 border-none shadow-none', text: 'text-orange-600' }
    return { label: 'High', color: 'bg-red-100 text-red-800 hover:bg-red-200', headerBg: 'bg-red-100 text-red-900', btn: 'bg-red-100 text-red-900 hover:bg-red-200 border-none shadow-none', text: 'text-red-600' }
  }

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

  const activeRooms = rooms.filter(r => r.patient && r.patient.status !== 'DISCHARGED' && r.patient.status !== 'DECEASED')
  
  const filteredRooms = activeRooms.filter(room => {
    const status = getDailyStatus(room)
    if (filter === 'PENDING' && status !== 'TEMP_PENDING') return false
    if (filter === 'RECORDED' && (status === 'TEMP_PENDING' || status === 'DOCTOR_VISITED')) {
        // Technically DOCTOR_VISITED implies recorded, but let's just say "logged today"
        // If nurse filter wants recorded, maybe just show any that have temp.
        const hasTemp = room.patient?.tempHistory.some(t => t.date === currentDate)
        if (!hasTemp) return false
    }
    
    if (search) {
      const s = search.toLowerCase()
      if (!room.roomNumber.toString().includes(s) && !room.patient?.patientName.toLowerCase().includes(s)) return false
    }
    return true
  }).sort((a, b) => {
    const aNoTemp = a.patient?.tempHistory.length === 0 ? 1 : 0
    const bNoTemp = b.patient?.tempHistory.length === 0 ? 1 : 0
    if (aNoTemp !== bNoTemp) return bNoTemp - aNoTemp // No temp yet at very top

    const aAdmittedToday = a.patient?.admissionDate === currentDate ? 1 : 0
    const bAdmittedToday = b.patient?.admissionDate === currentDate ? 1 : 0
    if (aAdmittedToday !== bAdmittedToday) return bAdmittedToday - aAdmittedToday // Admitted today next

    return a.roomNumber - b.roomNumber
  })

  const pendingCount = activeRooms.filter(r => getDailyStatus(r) === 'TEMP_PENDING').length
  const recordedCount = activeRooms.length - pendingCount

  const handleRecordSubmit = () => {
    const temp = parseFloat(tempInput)
    if (isNaN(temp) || temp < 35.0 || temp > 42.0) {
      setTempError("Please enter a realistic body temperature between 35.0°C and 42.0°C.")
      return
    }
    if (selectedRoom) {
      recordTemperature(selectedRoom.id, temp, 'Nurse on Duty')
      setSelectedRoom(null)
      setTempInput('')
      setTempError('')
    }
  }

  const existingTemp = selectedRoom?.patient?.tempHistory.find(t => t.date === currentDate)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
        <Card id="tour-nurse-active">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Total Active Rooms</CardTitle>
            <Thermometer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeRooms.length}</div>
          </CardContent>
        </Card>
        <Card id="tour-nurse-pending">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Temps Pending Today</CardTitle>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">{pendingCount}</div>
          </CardContent>
        </Card>
        <Card className="col-span-2 md:col-span-1">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Temps Logged Today</CardTitle>
            <ThermometerSun className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{recordedCount}</div>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex border-b w-full sm:w-auto overflow-x-auto [&::-webkit-scrollbar]:hidden gap-6 px-2">
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'PENDING' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('PENDING')}
          >
            Temp Pending ({pendingCount})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'RECORDED' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('RECORDED')}
          >
            Temp Recorded ({recordedCount})
          </button>
          <button 
            className={`pb-3 text-sm font-medium border-b-2 whitespace-nowrap transition-all duration-300 ${filter === 'ALL' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground/30'}`} 
            onClick={() => setFilter('ALL')}
          >
            All Rooms ({activeRooms.length})
          </button>
        </div>
        <div id="tour-nurse-search" className="w-full sm:w-72">
          <Input 
            placeholder="Search by Room No. or Patient Name" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
      </div>

      {filteredRooms.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground bg-muted/20 rounded-[16px] border border-dashed flex flex-col items-center justify-center">
          <AlertCircle className="h-10 w-10 text-muted-foreground/50 mb-4" />
          {search ? (
            <p className="text-lg">
              {/^\d+$/.test(search.trim()) ? (
                <>Room no <span className="font-medium text-foreground">{search}</span> not found</>
              ) : (
                <>Patient <span className="font-medium text-foreground">"{search}"</span> not found</>
              )}
            </p>
          ) : (
            <p className="text-lg">No rooms found for the selected filter.</p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredRooms.map((room, idx) => {
            const status = getDailyStatus(room)
            const isPending = status === 'TEMP_PENDING'
            const todayTemp = room.patient?.tempHistory.find(t => t.date === currentDate)
            const tempInfo = todayTemp ? getTempStatusInfo(todayTemp.temperature) : null
            const isNewlyAdmitted = room.patient?.tempHistory.length === 0
            
            return (
              <Card id={idx === 0 ? 'tour-nurse-card' : undefined} key={room.id} className={`overflow-hidden border-0 shadow-sm flex flex-col bg-card ${isNewlyAdmitted ? 'ring-2 ring-blue-500 shadow-blue-100' : 'ring-1 ring-border'}`}>
                <div className={`px-4 py-3 flex justify-between items-center ${isNewlyAdmitted ? 'bg-blue-100 text-blue-900' : (isPending ? 'bg-amber-100 text-amber-900' : tempInfo?.headerBg)}`}>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tracking-tight">Room {room.roomNumber.toString().padStart(2, '0')}</span>
                    {isNewlyAdmitted && (
                      <Badge className="bg-blue-600 text-white hover:bg-blue-700 border-none px-1.5 py-0.5 text-[10px] uppercase tracking-wider font-bold">New</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-medium opacity-90">
                    {isPending ? (
                      <><Clock className="w-4 h-4" /> Temp pending</>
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
                  
                  <div className="flex gap-2 text-sm mb-5 mt-auto">
                    {(() => {
                      const history = [...(room.patient?.tempHistory || [])].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                      const hasToday = history.some(h => h.date === currentDate)
                      
                      const displaySlots = []
                      
                      if (hasToday) {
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
                            <div key={`empty-${idx}`} className="flex-1 p-2 rounded-[6px] border border-dashed bg-muted/20 flex items-center justify-center">
                              <span className="text-muted-foreground/30">-</span>
                            </div>
                          )
                        }

                        const isToday = record.date === currentDate
                        const dateLabel = isToday ? 'Today' : format(new Date(record.date), 'MMM dd')
                        const temp = record.temperature
                        const tempInfo = temp > 0 ? getTempStatusInfo(temp) : null

                        return (
                          <div key={record.date} className={`flex-1 p-2 rounded-[6px] border text-center flex flex-col justify-center transition-colors ${tempInfo ? tempInfo.color.replace('hover:', 'hover:bg-opacity-80 ') : 'bg-muted/40 border-dashed'}`}>
                            <div className={`text-xs mb-1 ${tempInfo ? 'opacity-80 font-medium' : 'text-muted-foreground font-medium'}`}>{dateLabel}</div>
                            {temp > 0 ? (
                              <div className="font-semibold">
                                <div className="text-[10px] uppercase tracking-wider mb-0.5 opacity-90">{tempInfo?.label}</div>
                                <div className="text-sm">{temp.toFixed(2)}°C</div>
                              </div>
                            ) : (
                              <div className="text-muted-foreground mt-2">-</div>
                            )}
                          </div>
                        )
                      })
                    })()}
                  </div>
                  <Button 
                    className={`w-full font-bold transition-colors ${isPending ? 'hover:bg-blue-700' : 'hover:bg-slate-200 hover:text-slate-900'}`}
                    variant={isPending ? 'default' : 'outline'}
                    onClick={() => {
                      setSelectedRoom(room)
                      setTempInput(todayTemp?.temperature.toFixed(1) || '')
                      setIsEditingLog(false)
                    }}
                  >
                    {isPending ? (
                      <><Thermometer className="w-4 h-4 mr-2" /> Record temp</>
                    ) : (
                      <><Edit2 className="w-4 h-4 mr-2 opacity-70" /> View / Edit Log</>
                    )}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={!!selectedRoom} onOpenChange={(open) => {
        if (!open) {
          setSelectedRoom(null)
          setIsEditingLog(false)
        }
      }}>
        <DialogHeader>
          <DialogTitle className="font-bold text-2xl sm:text-xl flex flex-col sm:block">
            <span>{!isEditingLog && existingTemp ? 'Temperature Log' : (isEditingLog && existingTemp ? 'Modify Record' : 'Record Temperature')}</span>
            <span className="hidden sm:inline"> - </span>
            <span>Room {selectedRoom?.roomNumber}</span>
          </DialogTitle>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          <div className="text-sm">
            <p className="font-medium text-lg">{selectedRoom?.patient?.patientName}</p>
            <p className="text-muted-foreground mt-1">
              {selectedRoom?.patient?.age}y • {selectedRoom?.patient?.gender} • Admitted {selectedRoom?.patient?.admissionDate ? format(new Date(selectedRoom.patient.admissionDate), 'MMM dd') : ''}
            </p>
          </div>
          
          {!isEditingLog && existingTemp ? (
            <>
              <div className="p-4 bg-muted rounded-md space-y-2 border">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground font-medium">Today's Temperature</span>
                  <span className={`font-bold text-lg ${getTempStatusInfo(existingTemp.temperature).text}`}>{existingTemp.temperature.toFixed(2)}°C</span>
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
                  <AlertCircle className="inline h-4 w-4 mr-2 -mt-0.5" />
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
                      onChange={e => {
                        setTempInput(e.target.value)
                        setTempError('')
                      }}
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

        <DialogFooter>
          <Button variant="outline" onClick={() => setSelectedRoom(null)}>
            {!isEditingLog && existingTemp ? 'Close' : 'Cancel'}
          </Button>
          {(!existingTemp || isEditingLog) && (
            <Button onClick={handleRecordSubmit}>{isEditingLog && existingTemp ? 'Modify Record' : 'Save Record'}</Button>
          )}
        </DialogFooter>
      </Dialog>
    </div>
  )
}
