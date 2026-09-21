# JIOS UAT Runbook — Sprint 14

This document outlines the exact steps to physically verify the Just Interiors Operating System (JIOS) against the Sprint 14 technical requirements. 

## 1. End-to-End Role Simulation
Assign 5 testing devices to team members. Each must log in as a specific persona and execute a "full working day".

### Persona A: Justin (Director)
- **Login:** Log in with Director credentials.
- **Morning Digest:** Verify the digest screen loads in under 3 seconds. Check project status indicators.
- **Approvals:** Go to 'Approvals' and approve one Task, one Leave Request, and one Delivery.
- **Handover:** Navigate to a completed Project, enter the Handover Wizard, check all 6 steps, and submit for signing.
- **Target:** Complete all actions in under 5 minutes without encountering an error.

### Persona B: David (Supervisor - Site)
- **Login:** Log in with Supervisor credentials (P01-P05 permissions).
- **Task Creation:** Tap '+ New Task', select a template, assign it to a Field Worker, and dispatch it. 
  - *Target:* Under 3 minutes.
- **Snagging:** Take a photo of an issue, annotate it with drawing tools, and log a Snag.
- **Deliveries:** Navigate to Deliveries, scan a mockup QR code, mark 1 package as damaged, and sign off the delivery. Check that a "Quality Hold" notification is triggered.

### Persona C: Thabo (Field Worker)
- **Login:** Log in with Field credentials.
- **Attendance:** Tap 'Clock In'. Ensure location permission prompts are handled gracefully.
- **Task Execution:** Open David's assigned task. Submit a "Before" photo, mark as "In Progress", submit an "After" photo, and mark as "Complete".
- **Target:** Thabo must be able to complete this on the first attempt without assistance.

### Persona D: Sipho (Factory Worker)
- **Login:** Log in with Factory credentials.
- **Stage Progression:** Open a Job Stage (e.g., "Cutting"). Mark as "In Progress", check off 2 items on the Quality Checklist, and submit for "Review".

### Persona E: Moses (Delivery Driver)
- **Login:** Log in with Driver credentials.
- **Vehicle Check:** Perform a pre-trip inspection, failing one item (e.g., "Tires"). Check if supervisor is alerted.
- **Live Load:** Navigate to active delivery map and hit "Arrived". Handover scanning to David.

---

## 2. Hardening & Edge Case Testing

### Test 2A: Airplane Mode (Offline Sync)
1. Log in as David (Supervisor).
2. Wait for the initial sync to finish (green indicator).
3. **Turn ON Airplane Mode** (disable WiFi and Cellular data).
4. Create a new Task and a new Snag. Both should display a "Pending Sync" icon.
5. **Turn OFF Airplane Mode.**
6. Wait 30 seconds. Verify the pending icons disappear and the data appears on Justin's (Director) device.

### Test 2B: Load Shedding (Power/Network Drop Simulation)
1. Log in as Thabo (Field).
2. Begin uploading a task completion photo.
3. Mid-upload, **force quit the application** (swipe up / kill process) to simulate a sudden device shutdown.
4. Re-open the app. 
5. The background sync worker should automatically resume the upload. Verify the photo is not lost.

### Test 2C: Minimum Spec Device Verification
1. Procure an Android device running **Android 9** with **2GB RAM** (e.g., older Samsung Galaxy A-series).
2. Log in as David.
3. Open the Camera to take a Snag photo.
4. Draw on the photo.
5. **Pass condition:** The app does not crash out of memory (OOM), and the camera launches within 4 seconds.

### Test 2D: Data Usage Measurement
1. Reset cellular data statistics on all 5 testing devices.
2. Execute the entire "End-to-End Role Simulation" (Section 1).
3. Check cellular data usage.
4. **Target:** Less than 15MB used per role per day (excluding initial photo downloads).

---

## 3. Security & RLS Validation
*Note: Automated tests cover the DB level, but UI boundaries must be checked.*
1. Log in as Thabo (Field).
2. Attempt to navigate to `/(app)/(director)/approvals` by modifying a deep link or utilizing any hidden UI. The router must bounce the user back.
3. Verify Thabo cannot see Financials or Project overview data anywhere in his UI.
