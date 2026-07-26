import React, { useState } from 'react'
import { useFacility } from '@/context/FacilityContext'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Users, TrendingUp, AlertTriangle, UserPlus, LogOut } from 'lucide-react'
import { Patient } from '@/types'
import { format } from 'date-fns'

export function AdminDashboard() {
  const { rooms, processDischarge, admitPatient, historicalRecords } = useFacility()
  const [admitModalOpen, setAdmitModalOpen] = useState(false)
  const [selectedEmptyRoom, setSelectedEmptyRoom] = useState<number | null>(null)
  const [newPatient, setNewPatient] = useState({ name: '', age: '', gender: 'Male' })

  const activePatients = rooms.filter(r => r.patient && r.patient.status !== 'DISCHARGED' && r.patient.status !== 'DECEASED')
  const occupancyRate = (activePatients.length / 74) * 100

  // Calculate Success Rate
  // Find all historical outcomes (Cured vs Deceased). 
  // In our system: 'DISCHARGED' means cured and sent home. 'DECEASED' is mortality.
  const dischargedCount = historicalRecords.filter(r => r.patient.status === 'DISCHARGED').length
  const deceasedCount = historicalRecords.filter(r => r.patient.status === 'DECEASED').length
  const totalOutcomes = dischargedCount + deceasedCount
  const successRate = totalOutcomes === 0 ? 100 : (dischargedCount / totalOutcomes) * 100
  const isMortalityAlert = successRate < 85

  const pendingDischarges = rooms.filter(r => r.patient?.status === 'READY_FOR_DISCHARGE')
  const outcomeRooms = historicalRecords

  const handleAdmit = () => {
    if (!newPatient.name || !newPatient.age || selectedEmptyRoom === null) return
    admitPatient(selectedEmptyRoom, {
      patientName: newPatient.name,
      age: parseInt(newPatient.age) || 30,
      gender: newPatient.gender as Patient['gender']
    })
    setAdmitModalOpen(false)
    setNewPatient({ name: '', age: '', gender: 'Male' })
    setSelectedEmptyRoom(null)
  }

  const handleProcessDischarge = (roomId: number) => {
    processDischarge(roomId)
  }

  return (
    <div className="space-y-6">
      {isMortalityAlert && (
        <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-[12px] flex items-center shadow-sm animate-in slide-in-from-top-2">
          <AlertTriangle className="w-5 h-5 mr-3 flex-shrink-0 text-red-600" />
          <div className="font-semibold tracking-wide">
            🚨 ALERT: Mortality Rate is {(100 - successRate).toFixed(1)}% - Exceeds 15% Threshold. Review Treatment Protocol!
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Card id="tour-admin-occupancy" className="rounded-[16px] shadow-sm border-slate-200/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Occupancy Rate</CardTitle>
            <Users className="h-5 w-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-slate-800">{occupancyRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {activePatients.length} / 74 Beds Occupied
            </p>
            <div className="w-full bg-slate-100 h-2.5 rounded-full mt-4 overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${occupancyRate > 90 ? 'bg-red-500' : 'bg-blue-500'}`} 
                style={{ width: `${occupancyRate}%` }} 
              />
            </div>
          </CardContent>
        </Card>
        
        <Card className="rounded-[16px] shadow-sm border-slate-200/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Success Rate Benchmark</CardTitle>
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${isMortalityAlert ? 'text-red-600' : 'text-emerald-600'}`}>
              {successRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {dischargedCount} Cured / {totalOutcomes} Total Outcomes
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[16px] shadow-sm border-slate-200/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Total Discharged</CardTitle>
            <LogOut className="h-5 w-5 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{dischargedCount}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              Successfully cured patients
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-[16px] shadow-sm border-slate-200/60">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Total Deceased</CardTitle>
            <AlertTriangle className="h-5 w-5 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{deceasedCount}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              Recorded mortalities
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between items-center pt-4">
        <h2 className="text-lg font-bold text-slate-800 tracking-tight">Patient Management</h2>
        <Button 
          id="tour-admin-admit"
          onClick={() => setAdmitModalOpen(true)}
          disabled={activePatients.length >= 74}
          className="rounded-[12px] font-bold shadow-sm"
        >
          <UserPlus className="w-4 h-4 mr-2" />
          Admit New Patient
        </Button>
      </div>

      <Card id="tour-admin-discharge" className="rounded-[16px] shadow-sm border-slate-200/60 overflow-hidden">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-bold text-slate-800">Pending Official Discharges ({pendingDischarges.length})</CardTitle>
          <CardDescription className="text-slate-500 font-medium mt-1">Patients marked as Ready for Discharge by clinical staff.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {pendingDischarges.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground bg-slate-50/30">
              <p className="font-medium">No pending discharges.</p>
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-slate-100/50 text-slate-500 font-semibold tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Room</th>
                    <th className="px-6 py-4">Patient Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingDischarges.map(room => (
                    <tr key={room.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-700">{room.roomNumber}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{room.patient?.patientName}</td>
                      <td className="px-6 py-4">
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 shadow-none">
                          Ready for Discharge
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button size="sm" variant="outline" className="font-bold text-slate-700 hover:text-slate-900 shadow-sm" onClick={() => handleProcessDischarge(room.id)}>
                          <LogOut className="w-4 h-4 mr-2 opacity-70" /> Process Discharge
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-[16px] shadow-sm border-slate-200/60 overflow-hidden mt-6">
        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
          <CardTitle className="text-lg font-bold text-slate-800">Historical Outcomes Log ({outcomeRooms.length})</CardTitle>
          <CardDescription className="text-slate-500 font-medium mt-1">Patients who have been fully discharged or marked as deceased.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {outcomeRooms.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground bg-slate-50/30">
              <p className="font-medium">No historical outcomes yet.</p>
            </div>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-slate-100/50 text-slate-500 font-semibold tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Room</th>
                    <th className="px-6 py-4">Patient Name</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {outcomeRooms.map((room, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-700">{room.roomNumber}</td>
                      <td className="px-6 py-4 font-medium text-slate-900">{room.patient?.patientName}</td>
                      <td className="px-6 py-4">
                        {room.patient?.status === 'DECEASED' ? (
                          <Badge className="bg-red-50 text-red-700 border-red-200 hover:bg-red-100 shadow-none">
                            Deceased
                          </Badge>
                        ) : (
                          <Badge className="bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100 shadow-none">
                            Discharged
                          </Badge>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {room.patient?.status === 'DECEASED' ? (
                          <div className="text-xs text-muted-foreground">
                            <span className="font-semibold text-slate-700">Time:</span> {room.patient.timeOfDeath}<br/>
                            <span className="font-semibold text-slate-700">Reason:</span> {room.patient.reasonOfDeath}
                          </div>
                        ) : (
                          <div className="text-xs text-muted-foreground">
                            <span className="font-semibold text-slate-700">Discharged:</span> {room.patient?.dischargeDate ? format(new Date(room.patient.dischargeDate), 'MMM dd, yyyy') : 'Unknown'}<br/>
                            <span className="text-emerald-600 font-medium">Met 3-day criteria</span>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={admitModalOpen} onOpenChange={setAdmitModalOpen}>
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Admit New Patient</DialogTitle>
        </DialogHeader>
        
        <div className="py-4 space-y-4">
          {activePatients.length >= 74 && (
             <div className="p-3 bg-red-50 text-red-800 border border-red-200 rounded-md text-sm mb-4">
               Facility at Full Capacity (74/74 Beds Occupied). Cannot admit.
             </div>
          )}
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Patient Name</label>
            <Input 
              value={newPatient.name}
              onChange={e => setNewPatient({ ...newPatient, name: e.target.value })}
              placeholder="e.g. John Doe"
              className="rounded-[8px]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Age</label>
              <Input 
                type="number"
                value={newPatient.age}
                onChange={e => setNewPatient({ ...newPatient, age: e.target.value })}
                placeholder="e.g. 45"
                className="rounded-[8px]"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Gender</label>
              <Select 
                value={newPatient.gender}
                onChange={e => setNewPatient({ ...newPatient, gender: e.target.value })}
                className="rounded-[8px]"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div className="space-y-2 col-span-2">
              <label className="text-sm font-medium text-slate-700">Select Available Room No.</label>
              <div className="grid grid-cols-7 sm:grid-cols-10 gap-2 p-3 bg-slate-50 border rounded-lg max-h-[160px] overflow-y-auto">
                {rooms.filter(r => !r.patient || r.patient.status === 'DISCHARGED' || r.patient.status === 'DECEASED').map(room => {
                   return (
                     <button
                       key={room.id}
                       onClick={() => setSelectedEmptyRoom(room.id)}
                       className={`h-8 w-8 rounded text-xs font-bold transition-colors flex items-center justify-center ${selectedEmptyRoom === room.id ? 'bg-blue-600 text-white ring-2 ring-blue-300 ring-offset-1' : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-400 hover:bg-blue-50'}`}
                       title={`Room ${room.roomNumber} (Available)`}
                     >
                       {room.roomNumber}
                     </button>
                   )
                })}
                {rooms.filter(r => !r.patient || r.patient.status === 'DISCHARGED' || r.patient.status === 'DECEASED').length === 0 && (
                  <div className="col-span-full text-center text-sm text-slate-500 py-4">
                    No beds available
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setAdmitModalOpen(false)}>Cancel</Button>
          <Button onClick={handleAdmit} disabled={!newPatient.name || selectedEmptyRoom === null || activePatients.length >= 74} className="font-bold">Admit Patient</Button>
        </DialogFooter>
      </Dialog>
    </div>
  )
}
