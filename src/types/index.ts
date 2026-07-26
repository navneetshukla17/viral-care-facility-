export type Role = 'NURSE' | 'DOCTOR' | 'ADMIN'

export type PatientStatus = 'ADMITTED' | 'READY_FOR_DISCHARGE' | 'DISCHARGED' | 'DECEASED'

export interface TemperatureEdit {
  previousTemp: number
  modifiedAt: string
  modifiedBy: string
}

export interface TemperatureRecord {
  date: string
  temperature: number
  recordedAt: string
  recordedBy: string
  editHistory?: TemperatureEdit[]
}

export interface DoctorVisit {
  date: string
  visitedAt: string
  visitedBy: string
  notes: string
}

export interface Patient {
  patientName: string
  age: number
  gender: 'Male' | 'Female' | 'Other'
  admissionDate: string
  status: PatientStatus
  tempHistory: TemperatureRecord[]
  doctorVisits: DoctorVisit[]
  timeOfDeath?: string
  reasonOfDeath?: string
  dischargeDate?: string
  doctorDischarged?: boolean
}

export interface Room {
  id: number
  roomNumber: number
  patient: Patient | null // null if bed is empty
}

// Derived states for today
export type DailyStatus = 'TEMP_PENDING' | 'TEMP_RECORDED' | 'DOCTOR_VISITED'
