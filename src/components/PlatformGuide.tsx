import React, { useState, useEffect } from 'react'
import { Joyride, EventData, STATUS, Step } from 'react-joyride'
import { useFacility } from '@/context/FacilityContext'

export function PlatformGuide() {
  const { setActiveRole } = useFacility()
  const [run, setRun] = useState(true)
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const steps: Step[] = [
    {
      target: 'body',
      content: (
        <div className="text-left">
          <h2 className="text-xl font-bold mb-2 text-slate-800">Welcome to ViralCare! 👋</h2>
          <p className="text-slate-600">This complete tour will show you every major feature of the platform across all three roles.</p>
        </div>
      ),
      placement: 'center',
    },
    {
      target: isMobile ? '#tour-mobile-switcher' : '#tour-role-switcher',
      content: 'Switch between Nurse, Doctor, and Admin roles here. Let\'s start with the Nurse role!',
      placement: isMobile ? 'top' : 'bottom',
    },
    {
      target: '#tour-nurse-active',
      content: '"Total Active Rooms" shows the current occupancy at a glance.',
      placement: 'bottom',
    },
    {
      target: '#tour-nurse-pending',
      content: '"Temps Pending" shows how many patients still need their daily temperature recorded.',
      placement: 'bottom',
    },
    {
      target: '#tour-nurse-search',
      content: 'Use this search bar to quickly find a patient by name or room number.',
      placement: 'bottom',
    },
    {
      target: '#tour-nurse-card',
      content: 'Click on any patient card to open their history and log a new temperature. Let\'s move to the Doctor\'s view!',
      placement: 'bottom',
    },
    {
      target: '#tour-doctor-ready',
      content: 'After a nurse records a temperature, the patient moves to the "Ready for Checkup" queue for doctors to review.',
      placement: 'bottom',
    },
    {
      target: '#tour-doctor-eligible',
      content: 'Patients fever-free for 3 consecutive days are marked "Eligible for Discharge" automatically!',
      placement: 'bottom',
    },
    {
      target: '#tour-doctor-card',
      content: 'Click a card to perform a checkup or mark the patient for discharge. The 3-dot menu also allows you to mark a patient as deceased if necessary. Next, the Admin view!',
      placement: 'bottom',
    },
    {
      target: '#tour-admin-occupancy',
      content: 'Admins monitor total hospital capacity and available beds here.',
      placement: 'bottom',
    },
    {
      target: '#tour-admin-discharge',
      content: 'Admins process official discharges for eligible patients in the "Pending Discharge" list.',
      placement: 'top',
    },
    {
      target: '#tour-admin-admit',
      content: 'Click an empty room to admit a new patient.',
      placement: isMobile ? 'bottom' : 'left',
    },
    {
      target: '#tour-simulate-date',
      content: 'Need to test patient progression? "Simulate" instantly advances the system clock by 1 day!',
      placement: 'bottom',
    },
    {
      target: '#tour-reset-data',
      content: 'Finally, use "Reset Data" to wipe all changes and restore the system to its initial state. That concludes the tour!',
      placement: 'bottom-end',
    }
  ]

  const handleJoyrideCallback = (data: EventData) => {
    const { status, index, type, action } = data

    if (([STATUS.FINISHED, STATUS.SKIPPED] as string[]).includes(status)) {
      setRun(false)
    }
    
    // Auto switch roles based on the upcoming step index
    // react-joyride triggers 'step:after' when a step finishes
    if (type === 'step:after' && action === 'next') {
      if (index === 5) {
        setActiveRole('DOCTOR')
      } else if (index === 8) {
        setActiveRole('ADMIN')
      }
    } else if (type === 'step:after' && action === 'prev') {
      if (index === 6) {
        setActiveRole('NURSE')
      } else if (index === 9) {
        setActiveRole('DOCTOR')
      }
    }
  }

  // Ensure we start on NURSE view when the tour starts
  useEffect(() => {
    if (run) {
      setActiveRole('NURSE')
    }
  }, [run, setActiveRole])

  return (
    <Joyride
      steps={steps}
      run={run}
      continuous
      scrollToFirstStep
      locale={{ skip: 'Skip Tour' }}
      onEvent={handleJoyrideCallback}
      options={{
        primaryColor: '#059669',
        zIndex: 100000,
        overlayClickAction: false,
        showProgress: true,
        scrollOffset: 100,
        buttons: ['back', 'skip', 'primary']
      }}
      styles={{
        tooltipContainer: {
          textAlign: 'left',
          fontSize: '14px',
        },
        buttonPrimary: {
          backgroundColor: '#059669',
          fontWeight: 'bold',
          borderRadius: '8px',
        },
        buttonBack: {
          marginRight: 10,
          color: '#64748b'
        },
        buttonSkip: {
          color: '#64748b'
        }
      }}
    />
  )
}
