<div align="center">
  <h1>🏥 ViralCare Facility Management</h1>
  <p><strong>A modern, responsive, and seamless hospital management dashboard designed to track patient temperature logs, manage doctor checkups, and automate the discharge workflow.</strong></p>
</div>

---

## 🌟 Overview

ViralCare is a complete end-to-end clinical workflow platform built to digitize hospital ward management. It replaces manual clipboards with an intuitive, real-time interface tailored for the specific needs of **Nurses**, **Doctors**, and **Administrators**.

With automated status tracking and a beautiful UI, ViralCare ensures that patients move efficiently from admission to discharge without any clinical steps falling through the cracks.

---

## 👥 User Roles & Journeys

The platform features three dedicated, specialized views optimized for different devices and workflows:

### 🧑‍⚕️ 1. The Nurse (Ward Management)
*Designed for quick, on-the-go data entry (optimized for mobile/tablets).*
- **The Workflow:** Nurses monitor the "Total Active Rooms" and specifically target patients in the "Temps Pending" queue.
- **Key Action:** They tap a patient's card, open their historical temperature log, and record today's body temperature.
- **The Result:** The patient automatically moves out of the pending queue and is sent to the Doctor's queue.

### 🩺 2. The Doctor (Clinical Review)
*Designed for deep clinical analysis (optimized for tablets/laptops).*
- **The Workflow:** Doctors monitor the "Ready for Checkup" queue to see patients who have received their daily temperature check.
- **Key Action:** They review a patient's 3-Day Temperature Trend. If the patient has been fever-free (normal temperature) for 3 consecutive days, the system automatically flags them. The Doctor performs a checkup and marks them as **Visited**.
- **The Result:** Patients meeting the clinical criteria are automatically sent to the Admin queue as "Eligible for Discharge".

### 👔 3. The Admin (Facility Operations)
*Designed for bird's-eye monitoring (optimized for desktops/laptops).*
- **The Workflow:** Administrators monitor hospital capacity, occupancy benchmarks, and overall mortality/success rates.
- **Key Action:** They review the "Pending Official Discharges" queue containing patients cleared by Doctors, and officially discharge them to free up the bed. They also admit new patients into empty beds.
- **The Result:** The hospital bed is marked available, and the cycle continues.

---

## ✨ Key Features & Use Cases

- **Automated Clinical Logic:** The system automatically calculates 3-day fever-free streaks to recommend discharges, reducing human error.
- **Role-Based Smart Queuing:** Patients dynamically move between queues (Temp Pending → Ready for Checkup → Pending Discharge) based on real-time actions.
- **Built-in End-to-End Tour:** First-time users are greeted with an interactive 14-step guided tour that physically walks them through the platform's capabilities across all three roles.
- **Time Simulation Engine:** Includes a robust "Simulate Date" developer tool that advances the hospital's internal clock by 24 hours, allowing immediate testing of patient progression and fever streaks.

---

## 🚀 Getting Started

The application is built with **React**, **TypeScript**, **Tailwind CSS**, and **Vite**.

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone the repository and install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open `http://localhost:5173` in your browser.

### Build for Production
```bash
npm run build
```
This generates a highly optimized static bundle in the `dist/` directory, ready to be deployed instantly on Vercel or Netlify.
