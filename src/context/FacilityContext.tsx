import React, { createContext, useContext, useState, useEffect } from 'react'
import { Room, Role, TemperatureRecord, Patient, DailyStatus } from '@/types'
import { format, subDays, addDays } from 'date-fns'
import { useToast } from '@/hooks/use-toast'

interface FacilityContextType {
  rooms: Room[]
  historicalRecords: { patient: Patient, roomNumber: number, timestamp: string }[]
  currentDate: string
  activeRole: Role
  setActiveRole: (role: Role) => void
  recordTemperature: (roomId: number, temp: number, by: string) => void
  markDoctorVisited: (roomId: number, by: string, notes: string) => void
  markReadyForDischarge: (roomId: number) => void
  markDeceased: (roomId: number, reason: string) => void
  markDoctorDischarged: (roomId: number) => void
  processDischarge: (roomId: number) => void
  admitPatient: (roomId: number, patient: Omit<Patient, 'tempHistory' | 'doctorVisits' | 'status' | 'admissionDate'>) => void
  simulateNextDay: () => void
  resetDemoData: () => void
  getDailyStatus: (room: Room) => DailyStatus | null
}

const FacilityContext = createContext<FacilityContextType | undefined>(undefined)

const INITIAL_DATE = format(new Date(), 'yyyy-MM-dd')

const MALE_FIRST_NAMES = ['Aarav', 'Vihaan', 'Aditya', 'Rohan', 'Rahul', 'Arjun', 'Vikram', 'Siddharth', 'Amit', 'Anil', 'Suresh', 'Ramesh', 'Karan', 'Raj', 'Rajesh', 'Sanjay', 'Sunil']
const FEMALE_FIRST_NAMES = ['Aanya', 'Diya', 'Riya', 'Ishita', 'Pooja', 'Neha', 'Sneha', 'Priya', 'Kavya', 'Aditi', 'Shreya', 'Anjali', 'Meera']
const LAST_NAMES = ['Sharma', 'Verma', 'Gupta', 'Patel', 'Singh', 'Kumar', 'Reddy', 'Rao', 'Iyer', 'Menon', 'Nair', 'Das', 'Roy', 'Sen', 'Kapoor', 'Malhotra', 'Mehta', 'Jain', 'Agarwal', 'Chatterjee', 'Bose', 'Deshmukh', 'Kulkarni', 'Joshi', 'Chauhan']

const getRandomPerson = (index: number) => {
  const isMale = index % 2 !== 0
  const first = isMale 
    ? MALE_FIRST_NAMES[Math.floor(Math.random() * MALE_FIRST_NAMES.length)]
    : FEMALE_FIRST_NAMES[Math.floor(Math.random() * FEMALE_FIRST_NAMES.length)]
  const last = LAST_NAMES[Math.floor(Math.random() * LAST_NAMES.length)]
  return { patientName: `${first} ${last}`, gender: isMale ? 'Male' : 'Female' } as const
}

const generateMockData = (date: string): Room[] => {
  const rooms: Room[] = []
  
  for (let i = 1; i <= 74; i++) {
    const isDischarged = i === 71 || i === 72
    const isDeceased = i === 73 || i === 74
    
    let status: Patient['status'] = 'ADMITTED'
    if (i >= 1 && i <= 5) status = 'READY_FOR_DISCHARGE'
    if (isDischarged) status = 'DISCHARGED'
    if (isDeceased) status = 'DECEASED'

    const admissionDate = format(subDays(new Date(date), Math.floor(Math.random() * 10) + 4), 'yyyy-MM-dd')
    
    const person = getRandomPerson(i)
    
    const patient: Patient = {
      patientName: person.patientName,
      age: Math.floor(Math.random() * 60) + 20,
      gender: person.gender,
      admissionDate,
      status,
      tempHistory: [],
      doctorVisits: []
    }

    // Rooms 1-5: Ready for discharge (3 days fever free)
    if (i >= 1 && i <= 5) {
      for (let j = 3; j >= 1; j--) {
        patient.tempHistory.push({
          date: format(subDays(new Date(date), j), 'yyyy-MM-dd'),
          temperature: 36.5 + (Math.random() * 0.9), // 36.5 to 37.4
          recordedAt: '08:00 AM',
          recordedBy: 'Nurse A'
        })
      }
    }
    
    // Rooms 6-25: Temp Pending Today
    if (i >= 6 && i <= 25) {
      for (let j = 2; j >= 1; j--) {
        patient.tempHistory.push({
          date: format(subDays(new Date(date), j), 'yyyy-MM-dd'),
          temperature: 37.8 + (Math.random() * 1.2),
          recordedAt: '08:00 AM',
          recordedBy: 'Nurse A'
        })
      }
    }

    // Rooms 26-50: Temp Recorded Today (>37.5)
    if (i >= 26 && i <= 50) {
      for (let j = 2; j >= 1; j--) {
        patient.tempHistory.push({
          date: format(subDays(new Date(date), j), 'yyyy-MM-dd'),
          temperature: 38.5 + (Math.random() * 1.0),
          recordedAt: '08:30 AM',
          recordedBy: 'Nurse C'
        })
      }
      patient.tempHistory.push({
        date,
        temperature: 38.2 + (Math.random() * 1.5),
        recordedAt: '09:15 AM',
        recordedBy: 'Nurse B'
      })
    }

    // Rooms 51-70: Temp Recorded + Doctor Visited
    if (i >= 51 && i <= 70) {
      for (let j = 2; j >= 1; j--) {
        patient.tempHistory.push({
          date: format(subDays(new Date(date), j), 'yyyy-MM-dd'),
          temperature: 39.2 + (Math.random() * 0.8),
          recordedAt: '08:15 AM',
          recordedBy: 'Nurse B'
        })
      }
      patient.tempHistory.push({
        date,
        temperature: 39.5 + (Math.random() * 0.8),
        recordedAt: '10:30 AM',
        recordedBy: 'Nurse A'
      })
      patient.doctorVisits.push({
        date,
        visitedAt: '10:00 AM',
        visitedBy: 'Dr. Smith',
        notes: 'Continuing treatment.'
      })
    }

    rooms.push({
      id: i,
      roomNumber: i,
      patient: (isDischarged || isDeceased) && Math.random() > 0.5 ? null : patient // Keep historical but maybe free up beds 71-74
    })
    
    // If they were discharged/deceased, let's actually just keep the patient record in the room for analytics but mark bed empty in logic, 
    // or just leave them in the bed to show historical read-only logs as requested
    if (isDischarged || isDeceased) {
        rooms[i-1].patient = patient;
    }
  }
  
  return rooms
}

export const FacilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rooms, setRooms] = useState<Room[]>([])
  const [historicalRecords, setHistoricalRecords] = useState<{ patient: Patient, roomNumber: number, timestamp: string }[]>([])
  const [currentDate, setCurrentDate] = useState<string>(INITIAL_DATE)
  const [activeRole, setActiveRole] = useState<Role>('NURSE')
  const { toast } = useToast()

  useEffect(() => {
    const savedRooms = localStorage.getItem('virus-app-rooms')
    const savedHistory = localStorage.getItem('virus-app-history')
    const savedDate = localStorage.getItem('virus-app-date')
    
    if (savedRooms && savedDate) {
      setRooms(JSON.parse(savedRooms))
      if (savedHistory) setHistoricalRecords(JSON.parse(savedHistory))
      setCurrentDate(savedDate)
    } else {
      const initialRooms = generateMockData(INITIAL_DATE)
      // Extract already discharged/deceased patients into historical array for demo
      const initialHistory: { patient: Patient, roomNumber: number, timestamp: string }[] = []
      const processedRooms = initialRooms.map(room => {
        if (room.patient && (room.patient.status === 'DISCHARGED' || room.patient.status === 'DECEASED')) {
          initialHistory.push({ patient: room.patient, roomNumber: room.roomNumber, timestamp: currentDate })
          return { ...room, patient: null } // Free up the bed
        }
        return room
      })
      
      setRooms(processedRooms)
      setHistoricalRecords(initialHistory)
      localStorage.setItem('virus-app-rooms', JSON.stringify(processedRooms))
      localStorage.setItem('virus-app-history', JSON.stringify(initialHistory))
      localStorage.setItem('virus-app-date', INITIAL_DATE)
    }
  }, [])

  const saveState = (newRooms: Room[], newHistory: { patient: Patient, roomNumber: number, timestamp: string }[] = historicalRecords, newDate: string = currentDate) => {
    setRooms(newRooms)
    setHistoricalRecords(newHistory)
    setCurrentDate(newDate)
    localStorage.setItem('virus-app-rooms', JSON.stringify(newRooms))
    localStorage.setItem('virus-app-history', JSON.stringify(newHistory))
    localStorage.setItem('virus-app-date', newDate)
  }

  const getDailyStatus = (room: Room): DailyStatus | null => {
    if (!room.patient || room.patient.status === 'DISCHARGED' || room.patient.status === 'DECEASED') return null
    
    const hasTempToday = room.patient.tempHistory.some(t => t.date === currentDate)
    const hasDoctorVisitToday = room.patient.doctorVisits.some(v => v.date === currentDate)
    
    if (hasDoctorVisitToday) return 'DOCTOR_VISITED'
    if (hasTempToday) return 'TEMP_RECORDED'
    return 'TEMP_PENDING'
  }

  const recordTemperature = (roomId: number, temp: number, by: string) => {
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        const history = [...room.patient.tempHistory]
        const todayIndex = history.findIndex(t => t.date === currentDate)
        
        const newRecord = {
          date: currentDate,
          temperature: temp,
          recordedAt: format(new Date(), 'hh:mm a'),
          recordedBy: by
        }

        if (todayIndex >= 0) {
          const existing = history[todayIndex]
          history[todayIndex] = {
            ...newRecord,
            recordedAt: existing.recordedAt, // Preserve original timestamp
            recordedBy: existing.recordedBy, // Preserve original author
            editHistory: [
              ...(existing.editHistory || []),
              {
                previousTemp: existing.temperature,
                modifiedAt: format(new Date(), 'hh:mm a'),
                modifiedBy: by
              }
            ]
          }
        } else {
          history.push(newRecord)
        }

        return {
          ...room,
          patient: { ...room.patient, tempHistory: history }
        }
      }
      return room
    })
    saveState(newRooms)
    toast({ title: "Success", description: `Room ${roomId} temperature saved successfully.`, type: 'success' })
  }

  const markDoctorVisited = (roomId: number, by: string, notes: string) => {
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        return {
          ...room,
          patient: {
            ...room.patient,
            doctorVisits: [...room.patient.doctorVisits, {
              date: currentDate,
              visitedAt: format(new Date(), 'hh:mm a'),
              visitedBy: by,
              notes
            }]
          }
        }
      }
      return room
    })
    saveState(newRooms)
    toast({ title: "Visit Recorded", description: `Doctor visit logged for Room ${roomId}.`, type: 'success' })
  }

  const markReadyForDischarge = (roomId: number) => {
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        return { 
          ...room, 
          patient: { 
            ...room.patient, 
            status: 'READY_FOR_DISCHARGE' as Patient['status'],
            doctorVisits: [...room.patient.doctorVisits, {
              date: currentDate,
              visitedAt: format(new Date(), 'hh:mm a'),
              visitedBy: 'Doctor on Duty',
              notes: 'Patient marked as Cured and ready for discharge.'
            }]
          } 
        }
      }
      return room
    })
    saveState(newRooms)
    toast({ title: "Status Updated", description: `Room ${roomId} marked as Cured.`, type: 'success' })
  }

  const markDeceased = (roomId: number, reason: string) => {
    let deceasedPatient: Patient | null = null
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        deceasedPatient = {
          ...room.patient,
          status: 'DECEASED' as Patient['status'],
          timeOfDeath: format(new Date(), 'hh:mm a'),
          reasonOfDeath: reason,
          doctorVisits: [...room.patient.doctorVisits, {
            date: currentDate,
            visitedAt: format(new Date(), 'hh:mm a'),
            visitedBy: 'Doctor on Duty',
            notes: 'Patient marked as Deceased.'
          }]
        }
        return { ...room, patient: null }
      }
      return room
    })
    
    if (deceasedPatient) {
      const newHistory = [...historicalRecords, { patient: deceasedPatient, roomNumber: roomId, timestamp: currentDate }]
      saveState(newRooms, newHistory)
      toast({ title: "Status Updated", description: `Patient marked as Deceased and bed cleared.`, type: 'error' })
    }
  }

  const markDoctorDischarged = (roomId: number) => {
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        return {
          ...room,
          patient: {
            ...room.patient,
            doctorDischarged: true
          }
        }
      }
      return room
    })
    saveState(newRooms)
    toast({ title: "Sent to Admin", description: `Patient moved to Outcomes and is waiting for official Admin discharge.`, type: 'success' })
  }

  const processDischarge = (roomId: number) => {
    let dischargedPatient: Patient | null = null
    const newRooms = rooms.map(room => {
      if (room.id === roomId && room.patient) {
        dischargedPatient = {
          ...room.patient,
          status: 'DISCHARGED' as Patient['status'],
          dischargeDate: currentDate
        }
        return { ...room, patient: null }
      }
      return room
    })
    
    if (dischargedPatient) {
      const newHistory = [...historicalRecords, { patient: dischargedPatient, roomNumber: roomId, timestamp: currentDate }]
      saveState(newRooms, newHistory)
      toast({ title: "Patient Discharged", description: `Patient officially discharged and bed cleared.`, type: 'success' })
    }
  }

  const admitPatient = (roomId: number, patient: Omit<Patient, 'tempHistory' | 'doctorVisits' | 'status' | 'admissionDate'>) => {
    const roomIndex = rooms.findIndex(r => r.id === roomId)
    const room = rooms[roomIndex]
    const isOccupied = room && room.patient && room.patient.status !== 'DISCHARGED' && room.patient.status !== 'DECEASED'
    
    if (roomIndex === -1 || isOccupied) {
      toast({ title: "Admission Failed", description: "Selected bed is not empty.", type: 'error' })
      return
    }

    const newRooms = [...rooms]
    newRooms[roomIndex] = {
      ...newRooms[roomIndex],
      patient: {
        ...patient,
        status: 'ADMITTED',
        admissionDate: currentDate,
        tempHistory: [],
        doctorVisits: []
      }
    }
    saveState(newRooms)
    toast({ title: "Patient Admitted", description: `Patient admitted to Room ${newRooms[roomIndex].roomNumber}.`, type: 'success' })
  }

  const simulateNextDay = () => {
    const next = format(addDays(new Date(currentDate), 1), 'yyyy-MM-dd')
    saveState(rooms, historicalRecords, next)
    toast({ title: "Day Advanced", description: `Simulated date is now ${next}.` })
  }

  const resetDemoData = () => {
    const initialRooms = generateMockData(INITIAL_DATE)
    saveState(initialRooms, [], INITIAL_DATE)
    toast({ title: "Data Reset", description: "Restored to initial demo state.", type: 'warning' })
  }

  return (
    <FacilityContext.Provider value={{
      rooms, historicalRecords, currentDate, activeRole, setActiveRole,
      recordTemperature, markDoctorVisited, markReadyForDischarge, markDeceased,
      markDoctorDischarged, processDischarge, admitPatient, simulateNextDay, resetDemoData, getDailyStatus
    }}>
      {children}
    </FacilityContext.Provider>
  )
}

export const useFacility = () => {
  const context = useContext(FacilityContext)
  if (!context) throw new Error("useFacility must be used within FacilityProvider")
  return context
}
