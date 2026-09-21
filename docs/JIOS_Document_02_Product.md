DOCUMENT 02 OF 03 

**JIOS** 

Just Interiors Intelligent Operating System **The Product Document** 

A complete specification of every feature, every screen, every rule, and every user flow in Phase 1\. 

For product review and development reference. 

PREPARED BY 

Rachit Tomar — CPO, Treint   
VERSION 

1.0 — Phase 1   
DATE 

July 2026   
CLASSIFICATION Confidential  
JIOS — THE PRODUCT DOCUMENT 

CONTENTS 

**What Is In This Document** 

This document specifies every feature in JIOS Phase 1\. It covers what each feature does, the rules that govern it, what happens when things go wrong, and how features connect to each other. It is written so that Justin can verify the product matches his expectations and developers understand exactly what to build. 

**Section 1** The Global Rules — Standards That Apply to the Entire App 

**Section 2** User Roles and the Permission System 

**Section 3** Authentication — Getting Into the App 

**Section 4** The Daily Startup Sequence 

**Section 5** Attendance — Clock In, Clock Out, Breaks 

**Section 6** Projects — Creating and Managing Work 

**Section 7** The Template System 

**Section 8** Task Management — Assigning and Completing Work 

**Section 9** Quality Control — Reviews, Rework, and Snag Lists 

**Section 10** Issue and Variation Management 

**Section 11** Material and Tool Tracking 

**Section 12** Factory Production — From Job Card to Dispatch 

**Section 13** Delivery — Vehicle Checks, Loading, and Handover 

**Section 14** Chat and AI Communication 

**Section 15** Boss Busy Mode — AI Autonomous Operation 

**Section 16** The Daily Report 

**Section 17** Justin's Command Centre — Dashboard and Approvals 

**Section 18** Notifications — Four Priority Levels 

**Section 19** Project Handover, Warranty, and Closure 

**Section 20** Subcontractors 

**Section 21** Screen Inventory — All Users, All Screens

Confidential — Just Interiors and Treint Page 2   
JIOS — THE PRODUCT DOCUMENT 

SECTION 1 

**The Global Rules** 

These rules apply to every screen, every feature, and every user in JIOS. They are not repeated in individual feature specifications — they are assumed to be in effect everywhere. 

**Navigation** 

— Every screen that is not a root tab screen must have a back button in the top left corner. — Tapping the back button from any detail screen returns to the list or parent screen. — Navigation tabs that link to detail screens must have a list screen as an intermediary. — No tab should navigate directly to a detail screen without a list context. 

**Filters and Selections** 

— Every filter pill, toggle, or selector must be connected to a real filter function. 

— A filter that changes colour but does not change the displayed content is a broken feature. — Every selection grid (machines, issue types, roles) must show visual selection state when tapped. — An item in a grid that looks identical whether selected or not is not acceptable. 

**Legal Records** 

— Every button that captures a legally required record (toolbox talk, PPE confirmation, overtime) must update real application state and be stored in the database. 

— A visually tapped button that does not update state is not a legal record. 

— Toolbox talk and PPE confirmations cannot be undone or unchecked once confirmed. 

**State Management** 

— Full day state resets completely on clock out. No user should begin the next day in a mid-day state. 

— Counter state resets between repeated flows. Delivery scan counters reset to zero between separate deliveries. 

— When a permission is changed by Justin, the affected user's app updates within 60 seconds without reinstallation.

Confidential — Just Interiors and Treint Page 3   
JIOS — THE PRODUCT DOCUMENT 

**Safe Area and Layout** 

— Safe area padding (52px minimum) is applied once at the app wrapper level. 

— Individual screens must not add additional top padding on top of the wrapper padding. — All screens must be tested on the minimum supported device: Android 9, 2GB RAM. 

**Data Integrity** 

— No record is ever permanently deleted. Every table uses soft deletes (deleted\_at timestamp). — Every action is logged with the user who performed it and the timestamp. 

— Photos submitted as evidence must be taken fresh through the app camera. Gallery upload is not permitted for task completion, stage submission, or vehicle check photos. 

**Offline Behaviour** 

— The following must work without internet: task viewing, task completion with photo capture, clock in and out, drawing viewing (if cached), issue reporting. 

— Data captured offline queues locally and syncs automatically when connectivity returns. — The app must never show a blocking error screen due to connectivity loss. 

**Voice Input** 

— Voice note recording is the primary input method for all descriptive fields across all users. — Every field that accepts a description must offer voice as an alternative to typing. — Voice notes are stored as audio files and transcribed to text automatically.

Confidential — Just Interiors and Treint Page 4   
JIOS — THE PRODUCT DOCUMENT 

SECTION 2 

**User Roles and the Permission System** 

Every user in JIOS has a primary role and a set of permission flags. The role defines what the person does day to day. The permissions define what they can manage and oversee. These are separate — the same person can hold a Supervisor role with factory management permissions, or a Driver role with delivery supervision permissions. 

**Primary Roles** 

| Role  | Description  | Primary Interface |
| :---- | :---- | ----- |
| Director  | Justin only. Full access to everything. Hardcoded — cannot be changed. | Mobile App \+ Web (Phase 2\) |
| Supervisor  | Manages teams and projects. Access adapts based on permission flags. | Mobile App |
| Field Staff  | Works on site. Receives tasks, clocks in, completes work with photo evidence. | Mobile App |
| Factory Staff  | Works in workshop. Receives production job cards, works through stages. | Mobile App or Tablet |
| Driver  | Handles deliveries. Receives schedule, completes vehicle checks, confirms deliveries. | Mobile App |
| Subcontractor  | External specialist. Same access level as Field Staff for assigned projects only. | Mobile App |

**The 21 Permission Flags** 

Justin assigns permission flags individually per person. The app reads these flags on login and adapts the home screen, navigation, and available actions accordingly. Changing a permission takes effect within 60 seconds.

| Code  | Area  | What This Permission Allows |
| :---- | :---- | :---- |
| **P01**  | Site  | Supervise sites and teams — see site dashboard, team attendance, site task status |
| **P02**  | Site  | Create and assign site tasks |

Confidential — Just Interiors and Treint Page 5   
JIOS — THE PRODUCT DOCUMENT 

| P03  | Site  | Approve site quality — review completion photos, pass or return for rework |
| :---- | :---- | :---- |
| **P04**  | Site  | Log variations on site |
| **P05**  | Site  | Log client instructions on site |
| **P06**  | Site  | Confirm deliveries arriving on site |
| **P07**  | Site  | Submit daily site reports |
| **P08**  | Factory  | Supervise factory operations — see factory dashboard and production job status |
| **P09**  | Factory  | Create and assign factory tasks |
| **P10**  | Factory  | Approve factory quality gates — sign off each production stage |
| **P11**  | Factory  | Pre-approve factory set out before Justin sees it |
| **P12**  | Factory  | Flag drawing issues and missing materials on behalf of the factory |
| **P13**  | Factory  | Mark production jobs ready for dispatch |
| **P14**  | Delivery  | Supervise deliveries — see delivery dashboard and driver locations |
| **P15**  | Delivery  | Create and assign delivery tasks |
| **P16**  | Delivery  | Schedule deliveries — assign jobs to drivers, set dates |
| **P17**  | Delivery  | Confirm delivery receipt at any site |
| **P18**  | Delivery  | Complete vehicle checks (driver self-permission) |
| **P19**  | General  | Manage material requests — raise and approve under configured limit |
| **P20**  | General  | View reports for supervised areas |
| **P21**  | General  | Access team chat for supervised areas |

**PERMISSION RULES** 

— Only Justin can assign or change permissions. No one can change their own permissions. — When a permission is removed while the user is active, their screen updates within 60 seconds. — The Director role bypasses all permission checks — Justin sees everything without flags. — Default permission sets are pre-loaded when a role is selected but are fully customisable. — Supervisor home screen sections (Site, Factory, Delivery) show or hide based on P01, P08, P14. — Navigation tabs show or hide based on the same flags — no phantom tabs visible.

Confidential — Just Interiors and Treint Page 6   
JIOS — THE PRODUCT DOCUMENT 

SECTION 3 

**Authentication — Getting Into the App** 

All users log in with their phone number. An OTP is sent via WhatsApp. There is no password. There is no email login. All accounts are pre-created by Justin or a supervisor — no self-registration is possible. 

**Login Flow** 

**Phone number entry** 

User enters their phone number. South Africa \+27 is pre-set. Numeric keyboard opens automatically. "Send OTP via WhatsApp" button sends the code. 

**OTP verification** 

Six individual digit boxes. Auto-advance per digit. Paste from clipboard works. Three wrong attempts locks the account and notifies the supervisor. OTP expires after 5 minutes with a live countdown. 

**First login — profile setup** 

User takes a mandatory profile photo. Name, role, and branch are pre-filled from account creation and cannot be edited by the user. 

**Biometric setup** 

User is offered fingerprint or Face ID setup after first OTP. Can be skipped and set up later. Once set, biometric login replaces OTP for returning sessions. 

**Onboarding walkthrough** 

Illustrated slides specific to each role. 3 to 7 slides depending on role complexity. Replayable from the Help screen at any time.

Confidential — Just Interiors and Treint Page 7   
JIOS — THE PRODUCT DOCUMENT 

**AUTHENTICATION RULES** 

— Phone number is the unique identifier — it becomes the login credential. 

— OTP is delivered via WhatsApp — not SMS. WhatsApp is more trusted and reliable for South African users. 

— Three consecutive wrong OTP attempts locks the account. Supervisor is notified. — Biometric login (fingerprint or Face ID) replaces OTP after first successful setup. — If biometric fails twice, the app falls back to OTP login. 

— Session remains active until the user explicitly logs out. App opens directly to home screen on relaunch.

Confidential — Just Interiors and Treint Page 8   
JIOS — THE PRODUCT DOCUMENT 

SECTION 4 

**The Daily Startup Sequence** 

After clocking in, every field staff member, factory staff member, and supervisor must complete a structured morning startup before accessing their task list. This sequence is legally required under the South African Occupational Health and Safety Act for toolbox talks, site inductions, and PPE verification. 

**Step 1 — Bible Verse and Welcome** 

| Description  | Applies To |
| :---- | :---- |
| Daily Bible verse displayed in large readable text. One line of encouragement below. Date and weather for the relevant location. This step cannot be skipped. | All field and factory staff. All  supervisors. |

**Step 2 — Safety Reminder** 

| Description  | Applies To |
| :---- | :---- |
| Today's safety focus configured by the supervisor for the specific tasks planned. A relevant safety illustration accompanies the text. User taps "I understand" to proceed. | All field and factory staff. |

**Step 3 — Toolbox Talk Acknowledgement** 

| Description  | Applies To |
| :---- | :---- |
| The toolbox talk topic recorded by the supervisor the night before. If the supervisor recorded a voice note, it plays here. User must tap "I have received and understood today's toolbox talk." This tap is the legal record — timestamped and stored permanently. Cannot proceed without tapping. | All field and factory staff. LEGALLY REQUIRED — OHS Act. |

**Step 4 — PPE Confirmation**

| Description  | Applies To |
| :---- | :---- |
| List of required PPE for today's tasks — configured by supervisor per task. Each item has an individual checkbox. User confirms each item separately. Cannot proceed until all items are confirmed. Confirmed items cannot be unchecked. This record is permanent. | All field and factory staff. LEGALLY REQUIRED — OHS Act. |

Confidential — Just Interiors and Treint Page 9   
JIOS — THE PRODUCT DOCUMENT 

**Step 5 — Tools and Equipment Check** 

| Description  | Applies To |
| :---- | :---- |
| List of tools required for today's tasks. Factory staff additionally confirm machine guards and equipment readiness. If a tool or machine has an issue, user can flag it immediately from this step. | All field and factory staff. |

**Step 6 — Today's Overview** 

| Description  | Applies To |
| :---- | :---- |
| Summary of today's jobs or tasks with priority and delivery dates. Any special client or site notices for today. "Ready to start" button completes startup and shows full task or job list. | All field and factory staff. |

**Site Induction — First Visit Only** 

The site induction is a separate flow that appears only on a worker's first visit to a new site. It covers site-specific hazards, emergency exits, site rules, and client requirements. The worker confirms completion before proceeding to the startup sequence. This record is permanent and site-specific — it does not repeat on subsequent visits to the same site.

Confidential — Just Interiors and Treint Page 10   
JIOS — THE PRODUCT DOCUMENT 

SECTION 5 

**Attendance — Clock In, Clock Out, Breaks** 

JIOS tracks attendance through GPS clock in and out, with QR code as a fallback when GPS is unavailable. Attendance records include clock in time, location, breaks, site transfers, overtime, and clock out. All records are permanent. 

**GPS Clock In** 

User taps Clock In. GPS location is captured silently. If within the site or workshop geo-fence, clock in succeeds normally. If outside the geo-fence, clock in STILL succeeds — the location discrepancy is flagged silently to the supervisor and Justin. The user never sees an error. One tap. Three seconds maximum. 

**QR Code Clock In** 

When GPS is unavailable, user scans a QR code displayed at the site entrance. The QR code is unique to each project and is generated by the supervisor. Scanning the correct code confirms attendance without GPS. 

**Geo-fence Rules** 

Geo-fence radius is configurable per project by Justin (50m to 500m, default 100m). Indoor sites or sites with poor GPS can be set to QR primary mode. Geo-fence exceptions are never shown to the worker — they are handled at management level. 

**Break Monitoring** 

Break button visible on home screen when clocked in. Tapping starts a break timer with a live countdown. The timer turns red after 30 minutes to flag extended breaks (South African labour law reference). Tapping again ends the break. Break duration is stored separately from working time. 

**Site Transfer** 

When a worker moves from one site to another mid-day, they tap Transfer to Another Site and select the new project. Both sites appear in their attendance record for that day with accurate time splits.

Confidential — Just Interiors and Treint Page 11   
JIOS — THE PRODUCT DOCUMENT 

**Overtime** 

When a worker clocks out past their normal hours, a prompt asks whether the overtime was approved. Both yes and no responses are accepted — the answer is stored as a flag on the attendance record. Overtime hours are calculated and stored separately for payroll reference. 

**Clock Out** 

Clock out captures GPS location, shows a daily summary (hours worked, breaks taken, tasks completed), and offers an optional voice note. The confirmation screen shows the daily summary one final time before the session ends.

Confidential — Just Interiors and Treint Page 12   
JIOS — THE PRODUCT DOCUMENT 

SECTION 6 

**Projects — Creating and Managing Work** 

A project is the central organising unit of JIOS. Every task, attendance record, material log, variation, delivery, and daily report belongs to a project. Projects are created by Justin and assigned to a supervisor. 

**Project Creation — 9 Steps** 

| Step  | What Happens |
| :---- | :---- |
| **1\. Project Basics**  | Project name (voice or type), client name, site address (map picker or type), project type (15 service types). |
| **2\. Team Assignment**  | Select supervisor from staff list. Select team members from staff list with photos. Branch auto-detected from address. |
| **3\. Timeline**  | Start date, estimated end date, working days selector, payment milestones (name, amount, trigger description). |
| **4\. Production Job**  | Appears for factory-relevant project types. Creates linked production job immediately or defers to later. Factory task template selection included. |
| **5\. Site Template**  | Smart template suggestion based on project type. Shows Justin's saved personal template first if available. Preview before selecting. Creates task list automatically. |
| **6\. Review Site Tasks**  | Generated task list shown for review. Edit name or duration inline, swipe to delete, drag to reorder, add custom tasks. Save-as-template prompt if changes were made. |
| **7\. Site Setup**  | Geo-fence radius slider with live map preview. Indoor site toggle to set QR as primary clock-in method. |
| **8\. Files and Drawings**  | Upload project drawings, client reference images, quotation document. All optional — can be added later from project detail. |
| **9\. Review and Create**  | Full summary of all configuration. Edit links per section. CREATE PROJECT button. Notifications sent to assigned supervisor and factory staff. |

**Project Detail — Six Tabs**

| Tab  | Content |
| :---- | :---- |

Confidential — Just Interiors and Treint Page 13   
JIOS — THE PRODUCT DOCUMENT 

| Overview  | Project type, client, address, timeline, progress percentage, health score, linked production job, payment milestone status. |
| :---- | :---- |
| **Team**  | All assigned staff with real-time status — clocked in, on break, clocked out, not arrived. GPS locations on a map. Attendance anomalies highlighted. Tap any person to see their profile. |
| **Tasks**  | All tasks for today grouped by assigned person. Completion photos as thumbnails. Delivery-locked tasks shown with lock icon. Quality hold tasks shown with amber warning. |
| **Activity**  | Live chronological feed of all events on this project — clock ins, task completions, issues, variations, delivery events, factory updates. Every event tappable for full detail. |
| **Delivery**  | Linked production job summary, delivery schedule, vehicle check status, delivery confirmation records, damage reports. |
| **Files**  | Project drawings, submitted daily reports, all site photos, client instructions, variations history, factory set out photos. |

Confidential — Just Interiors and Treint Page 14  
JIOS — THE PRODUCT DOCUMENT 

SECTION 7 

**The Template System** 

Templates save time and enforce standards. When a new project is created, JIOS suggests a task list based on the service type. Justin or David can customise the list and save their version for future use. Pre-built templates are permanent and cannot be deleted. 

**Three Levels of Templates** 

**Service Templates (Justin owns)** 

Pre-built task sequences for all 15 service types. Available as starting points for project creation. Justin can customise and save personal versions. The original pre-built is always preserved. 

**Project Templates (created during setup)** 

When Justin edits a generated task list during project setup and saves it, it becomes his personal template for that service type. Used by default on all future projects of that type. 

**Quick Task Templates (David uses)** 

When David creates individual tasks, a bottom sheet shows categorised task suggestions based on the project type and current stage. Tapping a suggestion pre-fills the task name and instructions. David edits specifics and saves. 

**The 15 Service Types with Pre-Built Templates** 

— Kitchen Renovation and Installation (factory \+ site) 

— Bedroom Cupboards and Wardrobes (factory \+ site) 

— Bathroom Renovation 

— Full Home Renovation (combines multiple sub-templates) 

— Painting 

— Waterproofing 

— Tiling 

— Roofing 

— Shopfitting and Office Fitout (factory \+ site) 

— Plumbing

Confidential — Just Interiors and Treint Page 15   
JIOS — THE PRODUCT DOCUMENT 

— Electrical (includes COC certificate tracking) 

— Rope Access and Facade Work 

— Steel Fabrication and Metalwork (factory \+ site) 

— Solar Installation 

— CCTV and Access Control 

**TEMPLATE RULES** 

— Pre-built templates cannot be deleted — they are always available as fallback. — Justin's personal templates are saved separately — editing one does not affect the pre-built. — The save-as-template prompt only appears if the task list was actually changed from the default. — Template smart suggestions are based on project type and current stage progress. 

— Tasks already created in previous sessions are shown as greyed out in the template browser to prevent duplication. 

— Four universal tasks are automatically included in every template and cannot be removed: site safety briefing, daily photo documentation, final quality inspection, client walkthrough and sign off.

Confidential — Just Interiors and Treint Page 16   
JIOS — THE PRODUCT DOCUMENT 

SECTION 8 

**Task Management — Assigning and Completing Work** 

Tasks are the core unit of work in JIOS. Every piece of work that needs to happen on site or in the factory is a task. Tasks are created by supervisors or Justin, assigned to staff, completed with photo evidence, and reviewed by supervisors before being marked as passed. 

**Task Creation** 

| Field  | Specification |
| :---- | :---- |
| **Task name**  | Voice PRIMARY or type. Template suggestion shown below field when editing begins. |
| **Assigned to**  | Select person or team from photo grid. Multiple people can be assigned the same task. |
| **Priority**  | Urgent (red border) / Normal (yellow) / Flexible (green). Visual indicator on task card. |
| **Estimated duration**  | Number input in hours. Used for daily planning and report generation. |
| **Instructions**  | Voice PRIMARY. Pre-filled from template if task was selected from browser. Always editable. |
| **Reference materials**  | Drawing photo, reference image from project files. Optional. |
| **Package link**  | Links task to a specific delivered package. Factory set out photos auto-pull when linked. |
| **Delivery dependency**  | Toggle: task stays locked for the assignee until a specified delivery is confirmed on site. |
| **Acknowledgement  required** | Toggle: assignee must tap confirm before they can start the task. Creates a digital instruction record. |
| **PPE required**  | Checklist of PPE items for this specific task. Shown during morning startup. |
| **Tools required**  | List of tools needed. Shown during morning startup equipment check. |

**Task Completion Flow — Sequential Steps** 

Task completion is a sequential flow — steps cannot be skipped. This ensures photo evidence and voice notes are always captured.

| Step  | Name  | Specification |
| :---- | :---- | :---- |

Confidential — Just Interiors and Treint Page 17   
JIOS — THE PRODUCT DOCUMENT 

| Step 1  | Quality checklist  | All checklist items must be individually ticked before the photo step is accessible. Submit button is absent (not just disabled) until all items are checked. |
| :---- | ----- | :---- |
| **Step 2**  | **Photo**  | Camera opens automatically. Photo must be taken fresh through the app camera. Gallery upload is not permitted for task completion photos. At least one photo required. |
| **Step 3**  | **Optional voice note**  | Voice note prompt is always presented. Not mandatory. If recorded, plays back for confirmation before submitting. |
| **Step 4**  | **Submit**  | Task status changes to Awaiting Review. Supervisor receives notification. Justin's dashboard updates in real time. |

**Task States** 

| State  | Meaning |
| :---- | :---- |
| **Not Started**  | Task assigned but not yet begun. Grey indicator. |
| **Locked**  | Task has a delivery dependency and the delivery has not yet been confirmed. Lock icon shown. Cannot be started. |
| **Quality Hold**  | Task is linked to a package that was flagged as damaged during delivery. Amber button with warning. Can be started after David sends an instruction. |
| **In Progress**  | Task has been started. Blue indicator. Timer running. |
| **Awaiting Review**  | Submitted by staff. Amber indicator. Supervisor has not yet reviewed. |
| **Rework Required**  | Supervisor returned the task. Red indicator. Supervisor's voice note and photo visible. |
| **Complete**  | Supervisor approved. Green tick. Permanent record. |

**Batch Task Creation** 

David can select multiple tasks from the template browser and assign them all at once using the Batch Task Assignment screen. Each task is shown as a row with person assignment, duration, and priority. All tasks are created simultaneously when David taps Confirm. This is significantly faster than creating tasks one at a time.

Confidential — Just Interiors and Treint Page 18   
JIOS — THE PRODUCT DOCUMENT 

SECTION 9 

**Quality Control — Reviews, Rework, and Snag Lists** 

Quality control in JIOS operates at three levels: task-level review by supervisors, production stage review for factory work, and snag list management at project completion. 

**Site Task Quality Review** 

When a field staff member submits a completed task, the supervisor receives a notification and opens the task detail. They see the completion photo alongside the factory reference photo (if the task is linked to a delivered package). The supervisor either approves the task or returns it for rework. 

**SITE QUALITY RULES** 

— Supervisor sees the staff member's completion photo and the factory set out reference photo side by side. — Supervisor can approve with one tap or return for rework. 

— Rework requires a voice note explaining what needs to change. A photo of the issue is optional but recommended. 

— Staff member receives rework notification with supervisor's voice note and photo. 

— Rework history is visible on the task — how many times it was returned. 

— Staff member must take a new photo to resubmit. Cannot resubmit with the original photo. 

**Factory Production Stage Quality Gates** 

Every production stage in the factory has a mandatory quality gate before the next stage can begin. Sipho cannot start Stage 3 until Stage 2 is approved. This enforces the correct production sequence and catches defects at the earliest possible point. 

The factory supervisor (or Justin directly if no supervisor is assigned) reviews each stage submission. They see Sipho's quality checklist and completion photo, with a comparison tool to view the drawing reference alongside the photo. 

**Snag List Management**

Confidential — Just Interiors and Treint Page 19   
JIOS — THE PRODUCT DOCUMENT 

| Stage  | Specification |
| :---- | :---- |
| **Creation**  | Supervisor creates snag item with defect description (voice), photo of the defect, assigned staff member, deadline, and severity (Minor/Major/Critical). |
| **Assignment**  | Assigned staff member receives notification. Snag appears in their task list as a distinct item (different from regular tasks). |
| **Resolution**  | Staff member fixes the issue, takes a photo of the fix, and submits. Supervisor reviews and either approves (closes snag) or returns for further correction. |
| **Record**  | Snag history is permanent. Every snag created, every rework, and every closure is stored against the project record. |
| **Handover gate**  | Project handover flow checks snag list status. If outstanding snags remain, Justin is notified and must explicitly override to proceed. |

Confidential — Just Interiors and Treint Page 20  
JIOS — THE PRODUCT DOCUMENT 

SECTION 10 

**Issue and Variation Management** 

**Issue Types** 

| Type  | Specification |
| :---- | :---- |
| **Material Damage**  | Product or material arrived or was found damaged. Photo mandatory. Links to supplier damage claim if delivery-related. |
| **Missing Material**  | Required material is not available on site or at workshop. Specific item and quantity flagged. Supervisor and Justin notified immediately. |
| **Drawing Problem**  | Drawing is unclear, incorrect, or conflicts with physical conditions. Voice note and photo of the relevant drawing section. Designer and Justin notified. |
| **Equipment Problem**  | Tool or machine is not functioning correctly. Machine type selected from grid. Severity determines notification level. |
| **Safety Concern**  | Any safety hazard identified on site or in workshop. Photo optional if hazard is unsafe to photograph. Level 3 alert sent to Justin immediately. |
| **Delivery Damage**  | Package arrived damaged. Specific package selected from delivered package list. Links automatically to Moses's delivery record and Sipho's production record. |
| **Client Request**  | Client has made a verbal request that is not yet a formal variation. Logged for reference. |
| **Other**  | Any other issue not covered by the above types. |

**Variation Management Flow**

| Step  | What Happens |
| ----- | :---- |
| **1\. David logs variation on site**  | Voice description, area selection, photo, rough cost estimate (optional). Submitted to Justin. |
| **2\. Factory impact flag**  | David toggles YES if the variation affects what was manufactured. Justin sees this flag prominently in his approval screen. |
| **3\. Justin reviews and approves**  | Justin sees photo, description, and client name. Adds cost. Taps Approve. Takes under 45 seconds. |
| **4\. Client notification**  | David is notified to inform the client verbally (Phase 1). Client portal notification comes in Phase 2\. |

Confidential — Just Interiors and Treint Page 21   
JIOS — THE PRODUCT DOCUMENT 

| 5\. Factory response  | If factory impact was flagged and Justin approved, Justin is prompted to create a new production job for the variation. |
| :---- | :---- |
| **6\. Work proceeds**  | No variation work begins until Justin's approval is recorded. This is enforced in the task system. |

Confidential — Just Interiors and Treint Page 22  
JIOS — THE PRODUCT DOCUMENT 

SECTION 11 

**Material and Tool Tracking** 

Phase 1 material tracking is designed to create accountability without requiring complex inventory management. Materials and tools are assigned to projects, usage is logged per task, and discrepancies trigger alerts. 

**Assign materials to project** 

Supervisor or Justin assigns materials at project start. Material name, quantity, and unit (sheets, metres, litres, pieces). This becomes the baseline for tracking. 

**Log material usage** 

During or after a task, supervisor logs which materials were used and in what quantity. Linked to the specific task for traceability. 

**Discrepancy detection** 

When logged usage significantly exceeds the assigned quantity, a discrepancy alert is generated for Justin. Threshold is configurable. 

**Tool assignment and return** 

Tools are signed out to a project and must be returned. Condition is logged on both issue and return. 

**Material requests** 

When materials run low, David submits a material request with item, quantity, and urgency. Justin approves or rejects. Approved requests are tracked against the project. 

**Usage history** 

Every material log entry shows who logged it, when, for which task, and how much. This creates a complete usage audit trail per project.

Confidential — Just Interiors and Treint Page 23   
JIOS — THE PRODUCT DOCUMENT 

SECTION 12 

**Factory Production — From Job Card to Dispatch** 

Factory production in JIOS follows a structured 10-stage workflow. Each stage has a mandatory quality gate. No stage can begin until the previous one is approved. This enforces production sequence and catches defects at the earliest possible point. 

**The 10 Production Stages**

| Stag  e | Name  | Key Quality Requirements |
| ----- | ----- | :---- |
| **1**  | **Material Check**  | Every board, hardware item, and consumable confirmed present. Missing items flagged before cutting begins. |
| **2**  | **Cutting**  | All panels cut to specification. Quality checklist: dimensions, edge quality, panel labels, count. |
| **3**  | **Edge Banding**  | All panels edge banded to specification. Checklist: correct spec, glue bond, trimming, finish. |
| **4**  | **Drilling and Boring**  | All hardware holes drilled. Checklist: hinge positions, shelf pin spacing, drawer runner positions. |
| **5**  | **Hardware Preparation**  | All hinges, runners, handles, LED strips prepared per unit. |
| **6**  | **Assembly**  | All carcasses assembled. Checklist: square and flat, joints tight, doors fitted and aligned within 1mm, drawers smooth. |
| **7**  | **Internal Quality  Check** | Full inspection. Door alignment, drawer alignment, handle positions, edge defects, missing hardware. |
| **8**  | **Factory Set Out**  | Complete product assembled in factory floor to verify all units fit together before packing. Minimum 4 photos required from different angles. Requires supervisor or Justin approval before packing can begin. |
| **9**  | **Packing**  | Each unit wrapped, QR code label applied linking to project and unit position. Packing checklist completed. |
| **10**  | **Ready for Dispatch**  | Final confirmation. Delivery supervisor or Moses notified. |

Confidential — Just Interiors and Treint Page 24   
JIOS — THE PRODUCT DOCUMENT 

**Drawing Issue Flow** 

When Sipho identifies a problem with a drawing, he flags it from any stage. The flag includes a voice note, photo of the problem, and the specific drawing page and section affected. The affected stage is put on hold. Sipho can continue other stages that do not depend on the unclear instruction. Justin records a voice correction and optionally uploads a revised drawing page. Sipho is notified immediately and production resumes. 

**Factory Set Out Approval Chain**

| Step  | What Happens |
| :---- | :---- |
| **Sipho submits Stage 8**  | Minimum 4 photos from different angles. Factory supervisor (if assigned) notified. |
| **Factory supervisor  pre-approves (P11)** | Supervisor reviews photos. Can pre-approve (sends to Justin) or return to Sipho for correction. |
| **Justin gives final approval**  | Justin reviews factory set out photos. Can approve for packing or hold with voice note correction. |
| **Packing begins**  | Stage 9 unlocks only after Justin's approval. David and the site team receive the factory set out photos as installation reference. |

Confidential — Just Interiors and Treint Page 25   
JIOS — THE PRODUCT DOCUMENT 

SECTION 13 

**Delivery — Vehicle Checks, Loading, and Handover** 

The delivery workflow creates a permanent, verifiable record of every delivery from departure to site confirmation. Both Moses (driver) and David (site supervisor) have identical copies of every delivery record. Disputes about what was delivered and in what condition are eliminated. 

**Pre-departure vehicle check** 

Mandatory before every departure. Four exterior photos (all sides). Mechanical checks (tyres, lights, brakes, oil). Fuel level and odometer recorded. If a fault is found, Moses rates it as safe to drive (continues with fault logged) or unsafe (departure blocked until Justin approves). 

**Loading verification** 

QR code on each package scanned as it is loaded. App verifies against delivery note. If a package cannot be found, loading cannot be completed without resolving the discrepancy. Photo of loaded truck taken before departure. 

**Driving mode** 

Minimal screen: destination address in large text, ETA, one large I Have Arrived button. No scrolling, no typing. One-tap hands-free call to site contact. ETA updates automatically when traffic changes — site supervisor notified automatically. 

**Site arrival** 

Moses taps I Have Arrived. GPS confirms location. Supervisor notified. Delivery handover screen opens. 

**Delivery handover** 

Packages scanned or manually confirmed as unloaded. Damage photographed immediately if found with which package identified. Missing packages flagged before Moses leaves. Supervisor confirms receipt on their app (D31). Both parties have permanent identical record.

Confidential — Just Interiors and Treint Page 26   
JIOS — THE PRODUCT DOCUMENT 

**Supplier collection** 

Items listed individually from purchase order. Each confirmed separately on collection. Receipt photographed. Unavailable items flagged immediately — Justin notified while Moses is still at the supplier. 

**Return vehicle check** 

Same structure as pre-departure check. Return photos compared to departure photos. New damage documented with timestamp showing it occurred during the day's operations. 

**CRITICAL DELIVERY RULES** 

— Driving mode screen must show only destination, ETA, and I Have Arrived button. This is a South African Road Traffic Act compliance requirement. 

— I Have Arrived button is inactive until GPS confirms Moses is within range of destination. 

— Handover scan counter resets to zero between separate deliveries. Delivery 2 cannot inherit Delivery 1's scan state. 

— David's confirmation on D31 is required to close a delivery. Moses cannot close it unilaterally. — Damage must be photographed before the package is moved from the unloading area. 

— The quality hold system is triggered automatically when David marks a package as damaged during D31 — it locks the task linked to that package for the field staff member.

Confidential — Just Interiors and Treint Page 27   
JIOS — THE PRODUCT DOCUMENT 

SECTION 14 

**Chat and AI Communication** 

Chat in JIOS is per-project for site and factory users, and a single thread for drivers. Every user can initiate a new chat from a role-filtered contact list — they only see people relevant to their role. Chat history is permanent and cannot be deleted by any user. 

**Role-Filtered Contact Lists** 

When a user taps New Chat, they see a filtered list based on their role. This prevents noise and confusion from a company-wide contact list. 

| User  | Can Initiate Chat With |
| :---- | ----- |
| **Thabo (Field Staff)**  | Supervisor (David), Justin, JIOS AI Assistant |
| **David (Site Supervisor)**  | Justin, Factory Supervisor, other Supervisors, Subcontractors on his projects, JIOS AI |
| **Justin (Director)**  | All supervisors, all drivers, Sipho, subcontractors, JIOS AI |
| **Sipho (Factory Worker)**  | Factory Supervisor, Justin, JIOS AI |
| **Moses (Driver)**  | Justin, Delivery Supervisor, JIOS AI |

**System Messages in Chat** 

System messages are automatically posted to the project chat when key events occur. They keep everyone informed without anyone having to type updates. 

— Clock in and clock out events for all team members 

— Task started, task submitted, task approved, task returned for rework 

— Issue raised with type and brief description 

— Moses approaching with delivery — 30 minutes away 

— Moses arrived at site 

— Delivery confirmed — package count and condition summary 

— Delivery damage reported — which package 

— Quality hold applied to a task linked to a damaged package 

— Factory stage approved or returned for rework 

— Drawing issue flagged and drawing issue resolved

Confidential — Just Interiors and Treint Page 28   
JIOS — THE PRODUCT DOCUMENT 

— Variation logged and variation approved 

— Tasks created for tomorrow from template — count and assignees 

**Voice Note Input** 

Voice note recording is the primary input in all chat interfaces. The microphone button is large and requires hold-to-record. The voice note plays back before sending for confirmation. Voice notes are stored as audio files and transcribed to text automatically for searchability.

Confidential — Just Interiors and Treint Page 29   
JIOS — THE PRODUCT DOCUMENT 

SECTION 15 

**Boss Busy Mode — AI Autonomous Operation** 

Boss Busy Mode activates an AI agent that handles staff communications on Justin's behalf while he is unavailable. The AI operates within rules Justin has configured per project. Every AI action is permanently logged. 

**Activation** 

Justin taps the Boss Busy toggle visible at the top of every screen. A quick confirmation sheet shows the current AI configuration. Justin confirms or adjusts settings before activating. The toggle turns blue and all screens show the Boss Busy indicator. 

**AI Configuration Per Project** 

| Configuration Item  | Description |
| :---- | :---- |
| **System prompt**  | Justin's instructions for the AI on this project. What it knows, what it is responsible for, what it must escalate. |
| **Knowledge scope**  | The project's task list, drawing descriptions, material specifications, client notes, and any SOPs Justin uploaded. |
| **Escalation rules**  | Explicit conditions under which AI stops responding and notifies the supervisor or Justin. Examples: safety incidents, variation requests, requests above cost limit. |
| **Approval limits**  | Maximum cost value the AI can auto-approve for material requests. Configurable per project. |
| **Tone**  | Professional but conversational South African English. |

**What AI Can and Cannot Do**

Confidential — Just Interiors and Treint Page 30   
JIOS — THE PRODUCT DOCUMENT 

**AI Can Do** 

— Answer staff questions about tasks based on project instructions 

— Answer staff questions about materials 

— Approve material requests below configured cost limit 

— Acknowledge routine site updates 

— Send standard responses to non-urgent queries **BOSS BUSY MODE RULES**   
**AI Cannot Do** 

— Approve variations — always held for Justin 

— Make financial commitments above configured limit 

— Handle safety incidents — always escalates at Level 4 

— Make design or quality decisions 

— Change task assignments or project plans 

— Every AI response cites its source: "Based on your project instructions for \[project name\]:" — If AI confidence is below threshold, it escalates to the supervisor rather than guessing. — Safety incidents always escalate immediately regardless of Boss Busy mode being active. 

— Every AI conversation is permanently logged with question, response, source, confidence score, and outcome. 

— Justin can review every AI interaction from the AI Conversation Log screen. — Justin can flag any AI response as incorrect — this updates the knowledge configuration. 

— On deactivation, Justin sees a summary of everything AI handled and a list of held items awaiting his review.

Confidential — Just Interiors and Treint Page 31   
JIOS — THE PRODUCT DOCUMENT 

SECTION 16 

**The Daily Report** 

The daily report is compiled automatically by JIOS from everything that happened during the day. David does not write a report — he reviews and approves one that has already been built. This is one of the highest-value features in the product. 

| Section  | Content and Source |
| ----- | :---- |
| **Team Attendance**  | Each staff member, clock in time, clock out time, total hours, break duration, any anomalies. Auto-filled from attendance records. |
| **Tasks Completed**  | Each completed task with the completion photo thumbnail, who completed it, and what time. Supervisor quality approval status. Auto-filled from task records. |
| **Tasks Incomplete**  | Tasks that were assigned but not completed, with reason if one was provided. |
| **Rework Items**  | Any tasks returned for rework, David's reason, and resubmission status. |
| **Issues**  | All issues raised during the day. Type, who raised it, time, current status. |
| **Variations**  | Any variations logged during the day. Status of each. |
| **Delivery Events**  | Deliveries received, package counts, damage reports if any. |
| **Materials Used**  | Materials logged as used during the day, per task. |
| **Client Instructions**  | Any instructions received from the client and logged. |
| **Safety**  | Toolbox talk conducted — yes or no. Any safety observations or incidents. |
| **Factory Update (conditional)**  | Production stages completed, quality gates reviewed. Only shown if David has factory permissions. |
| **David's Voice Summary**  | Optional 30-60 second voice note from David. His personal assessment of the day. Plays first when Justin opens the report. |

**What changes for David** 

David receives a notification at 4:45pm: "Your daily report is being prepared." By the time he is ready to leave the site, the report is compiled. He reviews it in 60 seconds, records an optional voice note summary, and submits. The entire process takes under 2 minutes. Previously it took 30 minutes of typing WhatsApp messages.

Confidential — Just Interiors and Treint Page 32   
JIOS — THE PRODUCT DOCUMENT 

SECTION 17 

**Justin's Command Centre — Dashboard and Approvals** 

**The Morning Digest** 

Justin's home screen. Full business status in under 90 seconds. Opens every morning before Justin leaves his home. 

| Element  | Specification |
| ----- | :---- |
| **Bible verse**  | One verse, dignified, below the greeting. Non-negotiable — reflects Justin's values and company culture. |
| **Business Health Score**  | Single number 0-100 with colour. Green (75-100): all good. Amber (50-74): attention needed. Red (0-49): immediate action. Tap to see breakdown by category. |
| **Site project cards**  | Horizontal scroll. Each card: supervisor, staff count, progress bar, last photo thumbnail, status dot, alert badge, delivery status if applicable today. |
| **Factory job cards**  | Horizontal scroll. Each card: job number, stage progress, delivery countdown, status dot, alert badge. |
| **Deliveries card**  | Moses summary: current status, today's delivery count progress, Track button. |
| **Urgent items**  | Anything requiring Justin's decision. Variation requests, material approvals, factory set out approvals, drawing issues, damage reports. Each as an action card. |
| **Yesterday's AI summary**  | One paragraph generated by AI covering all sites, factory, and delivery. Plain English. Maximum 4 lines. |

**Approvals** 

Three-tab screen: Variations, Material Requests, Other. Each item has enough context for Justin to decide without navigating away. Variation approvals include photo, description, client name, and cost input. Material requests include current stock status and David's reason. Other includes factory set out, drawing issues, damage reports, and safety incidents. 

**Business Health Detail**

Confidential — Just Interiors and Treint Page 33   
JIOS — THE PRODUCT DOCUMENT 

Tapping the health score circle opens a breakdown by six categories: Sites, Factory, Deliveries, Attendance, Safety, and Variations. Each category has its own score and a one-line explanation. A 7-day trend line shows movement. One AI recommendation appears if any category is below 90\.

Confidential — Just Interiors and Treint Page 34   
JIOS — THE PRODUCT DOCUMENT 

SECTION 18 

**Notifications — Four Priority Levels** 

JIOS uses four notification priority levels. Justin configures which event types belong to which level. Levels 3 and 4 cannot be turned off.

| Level  | Name  | Alert Style  | Example Events  | Can Turn Off? |
| ----- | ----- | ----- | :---- | :---- |
| **Level 1**  | **Information**  | Silent. No buzz.  Grey dot. | Task completions, clock ins, factory stage completions, delivery confirmations. | Can be turned off by Justin. |
| **Level 2**  | **Action  Required** | Standard sound.  Blue dot. | Variation requests, material requests, factory set out approvals, daily reports submitted. | Cannot be turned off. |
| **Level 3**  | **Critical**  | Loud sound.  Repeats if not  acknowledged.  Red pulsing card. | Safety incidents, staff missing from site, vehicle stationary unexpectedly, drawing issues blocking production. | Cannot be turned off. |
| **Level 4**  | **Emergency**  | Simultaneous:  loud push  notification \+  WhatsApp  message \+ SMS. | Site accidents, vehicle accidents, fire, theft, personal injury. | Cannot be turned off. Second-in-co  mmand is notified if Justin does not  acknowledge  within 2 minutes. |

Confidential — Just Interiors and Treint Page 35   
JIOS — THE PRODUCT DOCUMENT 

SECTION 19 

**Project Handover, Warranty, and Closure** 

When all tasks and snags are complete, Justin initiates the handover flow. This structured process closes the project cleanly, creates a permanent record of the handover, and activates the warranty. 

| Step  | Name  | Specification |
| :---- | :---- | :---- |
| **Step 1**  | **Snag list verification**  | All snag items confirmed resolved. If outstanding snags remain, Justin is shown the list and must explicitly override to proceed. |
| **Step 2**  | **Client sign off**  | Justin records how the client accepted the work (in person, WhatsApp, etc.) and records a voice note capturing the client's acceptance. |
| **Step 3**  | **Final payment**  | Records whether final payment was received. If pending, expected date is set and a reminder is scheduled. |
| **Step 4**  | **Warranty activation**  | Duration set (default 12 months). Coverage described by voice note. Individual items can have different durations. |
| **Step 5**  | **Lessons learned**  | Four voice note prompts: what went well, what could be better, supplier feedback, client feedback. All optional but encouraged. |
| **Step 6**  | **Project closure**  | Project archived. Warranty record activated. Team notified. Project removed from active dashboards. |

**Warranty Management** 

All active warranties are visible in the Warranty tab of the Projects screen. Each warranty card shows expiry date, coverage summary, and any open claims. Warranties expiring within 60 days are flagged amber. When a client reports a warranty issue, Justin logs a claim, assigns a supervisor, and tracks it to resolution.

Confidential — Just Interiors and Treint Page 36   
JIOS — THE PRODUCT DOCUMENT 

SECTION 20 

**Subcontractors** 

Subcontractors are external specialists (plumbers, electricians, tilers, painters) who work on Just Interiors projects. They are managed separately from employees in a dedicated Subcontractors section of Team Management. 

**Profile** 

Company or individual name, trade specialty, contact details, CIDB registration number and expiry, banking details indicator, payment terms, service areas. 

**Compliance documents** 

CIDB certificate, tax clearance, public liability insurance — each with upload date and expiry tracking. Amber alerts when documents expire within 60 days. 

**Project assignment** 

Assigned to specific projects for specific trades with start and end dates. Receive task assignments like field staff but only for their assigned project. 

**Performance tracking** 

Rated per project across: quality, reliability, communication, value, safety. Overall star rating calculated from all projects. 

**App access** 

If phone number provided, receive WhatsApp invitation to download JIOS and access their assigned tasks. Same app as field staff but filtered to their project only.

Confidential — Just Interiors and Treint Page 37   
JIOS — THE PRODUCT DOCUMENT 

SECTION 21 

**Screen Inventory — All Users, All Screens** Complete list of all screens in JIOS Phase 1 across all user roles. Total: 168 screens. 

**Thabo — Field Staff (30 screens)** 

| Code  | Screen Name  | Code  | Screen Name |
| :---- | :---- | :---- | :---- |
| **SP01**  | Splash  | **SP02**  | Login |
| **SP02A**  | OTP Verification  | **SP02B**  | Profile Setup |
| **SP02C**  | Biometric Setup  | **SP02D**  | Onboarding Walkthrough |
| **SP03**  | Biometric Login  | **SP04**  | Home Screen (4 states) |
| **SP05**  | Clock In Processing  | **SP05A**  | QR Code Clock In |
| **SP06**  | Morning Startup Sequence  | **SP07**  | Break |
| **SP08**  | My Tasks  | **SP09**  | Task Detail |
| **SP10**  | Task Completion  | **SP11**  | Full Screen Drawing |
| **SP12**  | Snag Item Detail  | **SP13**  | Issue Reporting |
| **SP14**  | Project Chat  | **SP15**  | Notifications |
| **SP16**  | Help  | **SP17**  | Profile |
| **SP18**  | Attendance History  | **SP19**  | Task History |
| **SP20**  | Task History Detail  | **SP21**  | Break Screen |
| **SP22**  | Site Transfer  | **SP23**  | Clock Out |
| **SP24**  | Clock Out Confirmation  | **SP25**  | Leave Request |

**David — Supervisor (34 screens \+ 9 supervisor screens)**

| Code  | Screen Name  | Code  | Screen Name |
| :---- | :---- | :---- | :---- |
| **D01**  | Home Not Clocked In  | **D02**  | Clock In |

Confidential — Just Interiors and Treint Page 38   
JIOS — THE PRODUCT DOCUMENT 

| D03  | Home Day Active  | D04  | Morning Checklist |
| :---- | :---- | :---- | :---- |
| **D05**  | Onboarding  | **D06**  | Team |
| **D07**  | Team Member Detail  | **D08**  | Tasks |
| **D09**  | Create Task  | **D10**  | Task Detail |
| **D11**  | Snag List  | **D12**  | Create Snag |
| **D13**  | Snag Detail  | **D14**  | Issues |
| **D15**  | Issue Detail  | **D16**  | Log Variation |
| **D17**  | Log Client Instruction  | **D18**  | Materials |
| **D19**  | Add Material  | **D20**  | Log Material Usage |
| **D21**  | Material Request  | **D22**  | Safety |
| **D23**  | Log Observation  | **D24**  | Log Incident |
| **D25**  | Daily Report  | **D26**  | Chat |
| **D27**  | Notifications  | **D28**  | Help |
| **D29**  | Profile  | **D30**  | Clock Out |
| **D31**  | Delivery Confirmation  | **D32**  | Factory Status |
| **D33**  | Template Browser  | **D34**  | Batch Task Assignment |
| **FS01**  | Factory Dashboard  | **FS02**  | Production Job Detail |
| **FS03**  | Create Factory Task  | **FS04**  | Quality Gate Review |
| **FS05**  | Factory Set Out Pre-Approval  | **DS01**  | Delivery Dashboard |
| **DS02**  | Schedule Delivery  | **DS03**  | Create Delivery Task |
| **DS04**  | Driver Detail |  |  |

Confidential — Just Interiors and Treint Page 39  
JIOS — THE PRODUCT DOCUMENT 

**Justin — Director (49 screens)**

| Code  | Screen Name  | Code  | Screen Name |
| :---- | :---- | :---- | :---- |
| **J01**  | Splash  | **J02**  | Login |
| **J02A**  | OTP Verification  | **J02B**  | Biometric Setup |
| **J02C**  | Biometric Login  | **J02D**  | Onboarding Walkthrough |
| **J03**  | Executive Home — Morning Digest  | **J04**  | Project Detail (6 tabs) |
| **J05**  | Live View  | **J06**  | Approvals |
| **J06A**  | Variation Approval  | **J06B**  | Material Request Detail |
| **J07**  | More Tab  | **J08**  | Projects List |
| **J09**  | Project Setup (9 steps)  | **J11**  | Notifications |
| **J12**  | Notification Settings  | **J13**  | Financial Overview |
| **J14**  | Reports  | **J14A**  | Full Daily Report |
| **J15**  | Team Management  | **J15A**  | Staff Profile |
| **J15B**  | Add Staff Member  | **J15C**  | Edit Staff Permissions |
| **J15D**  | Subcontractor Profile  | **J15E**  | Add Subcontractor |
| **J16**  | Business Health Detail  | **J17**  | Factory Overview |
| **J18**  | Production Job Detail  | **J18A**  | Drawing Issue Resolution |
| **J18B**  | Hold Job with Correction  | **J18C**  | Factory Task Detail |
| **J18D**  | Create Factory Task  | **J19**  | Create Production Job (7 steps) |
| **J20**  | Logistics and Delivery  | **J20A**  | Live Vehicle Tracking |
| **J20B**  | Schedule Delivery  | **J20C**  | Create Delivery Task |
| **J21**  | Boss Busy Screen  | **J21A**  | AI Configuration |
| **J21B**  | Project AI Knowledge  | **J21C**  | Boss Busy Summary |
| **J21D**  | AI Conversation Log  | **J22**  | Template Management |
| **J22A**  | Edit Template  | **J22B**  | Template Preview |
| **J23**  | Justin Profile  | **J24**  | Help |
| **J04A**  | Project Handover Flow |  |  |

Confidential — Just Interiors and Treint Page 40   
JIOS — THE PRODUCT DOCUMENT 

**Sipho — Factory Worker (21 screens)** 

| Code  | Screen Name  | Code  | Screen Name |
| :---- | :---- | :---- | :---- |
| **SP01**  | Splash  | **SP02**  | Login |
| **SP02A**  | OTP Verification  | **SP02B**  | Profile Setup |
| **SP02C**  | Biometric Setup  | **SP02D**  | Onboarding Walkthrough |
| **SP03**  | Biometric Login  | **SP04**  | Home Screen |
| **SP05**  | Clock In Processing  | **SP05A**  | QR Code Clock In |
| **SP06**  | Morning Startup Sequence  | **SP07**  | Break |
| **SP08**  | Production Job Detail  | **SP09**  | Full Screen Drawing |
| **SP10**  | Stage Detail and Submission  | **SP11**  | Rework Handling |
| **SP12**  | Drawing Issue Report  | **SP13**  | Missing Material Report |
| **SP14**  | Supplier Damage Report  | **SP15**  | Machine Breakdown Report |
| **SP16**  | Project Chat  | **SP17**  | Notifications |
| **SP18**  | Help  | **SP19**  | Profile |
| **SP20**  | Clock Out  | **SP21**  | Clock Out Confirmation |

**Moses — Driver (25 screens)**

| Code  | Screen Name  | Code  | Screen Name |
| :---- | :---- | :---- | :---- |
| **MO01**  | Splash  | **MO02**  | Login |
| **MO02A**  | OTP Verification  | **MO02B**  | Profile Setup |
| **MO02C**  | Biometric Setup  | **MO02D**  | Onboarding Walkthrough |
| **MO03**  | Biometric Login  | **MO04**  | Home Screen (4 states) |
| **MO04A**  | Clock Out Confirmation  | **MO05**  | Clock In Processing |
| **MO05A**  | QR Code Clock In  | **MO06**  | Vehicle Check Pre-Departure |
| **MO07**  | Loading Verification  | **MO08**  | Driving Mode |

Confidential — Just Interiors and Treint Page 41   
JIOS — THE PRODUCT DOCUMENT 

| MO09  | Delivery Handover  | MO10  | Supplier Collection |
| :---- | :---- | :---- | :---- |
| **MO11**  | Tasks  | **MO12**  | Chat |
| **MO13**  | Incident Report  | **MO14**  | Fuel Log |
| **MO15**  | Return Vehicle Check  | **MO16**  | Clock Out |
| **MO17**  | Profile  | **MO18**  | Notifications |
| **MO19**  | Help |  |  |

| User  | Role  | Screen Count |
| :---- | :---- | :---- |
| Thabo  | Field Staff  | 30 |
| David  | Site Supervisor \+ Factory and Delivery Supervisor screens  | 43 |
| Justin  | Director  | 49 |
| Sipho  | Factory Worker  | 21 |
| Moses  | Driver  | 25 |
| **Total**  |  | 168 |

Confidential — Just Interiors and Treint Page 42  
JIOS — THE PRODUCT DOCUMENT 

SECTION 22 

**Drawing Manager** 

The Drawing Manager is a new role in JIOS. Justin and his wife currently manage drawings. The Drawing Manager controls the upload, versioning, and distribution of technical drawings to the right people at the right time. 

**Who Uses Drawing Manager** 

| Role  | Access and Capability |
| :---- | :---- |
| **Drawing Manager (Justin wife or P22 holder)** | 15 dedicated screens. Upload drawings, manage revisions, assign to projects and jobs, resolve drawing issues. Does not see projects, tasks, attendance, or financials. |
| **Justin (Director)**  | 6 drawing screens added to his existing More menu. Full access identical to Drawing Manager. Can also assign the Drawing Manager role to others. |
| **David (Site Supervisor)**  | Receives drawings assigned to his projects. Sees revision numbers and NEW badges. No upload capability. D26 Chat shows new drawing system messages. |
| **Sipho (Factory Worker)**  | Receives drawings assigned to his production jobs. SP08 Tab 2 and SP09 show revision badges and superseded labels. SP12 drawing issue goes to Drawing Manager queue. |
| **Subcontractors**  | Receive drawings assigned to their trade. View only. |

**Drawing Management Features**

| Feature  | Specification |
| :---- | :---- |
| **Upload and versioning**  | Upload as New Drawing (Rev 1\) or New Revision of existing. Each new revision automatically supersedes previous. Previous revisions archived and accessible. |
| **Assignment**  | Assign to projects (all project staff notified), production jobs (factory staff notified), or specific subcontractors. Multiple assignments in one action. |
| **Revision notifications**  | All assigned recipients automatically notified when new revision uploaded. Notification states which revision is now current. |
| **Drawing status**  | Draft / Issued / Superseded / On Hold (when issue open) / Archived. |

Confidential — Just Interiors and Treint Page 43   
JIOS — THE PRODUCT DOCUMENT 

| Issue resolution  | When Sipho or David flags a drawing issue, it appears in Drawing Manager issues queue. Manager uploads correction (new revision) or records clarification. Sipho notified. Stage unlocked automatically. |
| :---- | :---- |
| **Categories**  | Floor Plan / Elevation / Section / Hardware Schedule / Cutting List / Electrical / Plumbing / Detail / Other. |

**Drawing Manager Screen List**

| Code  | Screen  | Purpose |
| :---- | :---- | :---- |
| **DM06**  | **Home Dashboard**  | Pending issues, recent activity, quick stats |
| **DM07**  | **Drawing Library**  | All drawings — filterable by project, job, status |
| **DM08**  | **Upload Drawing**  | New drawing or new revision upload |
| **DM09**  | **Drawing Detail**  | Full info, revision history, assignments, issues |
| **DM10**  | **Assign Drawing**  | Assign to projects, jobs, subcontractors |
| **DM11**  | **Drawing Issues Queue**  | All open issues needing resolution |
| **DM12**  | **Resolve Drawing Issue**  | Upload correction or send clarification to Sipho |
| **DM13**  | **Project Drawings**  | All drawings for one specific project |
| **DM14**  | **Notifications**  | New issues and drawing requests |
| **DM15**  | **Help**  | Tutorials |

Confidential — Just Interiors and Treint Page 44   
JIOS — THE PRODUCT DOCUMENT 

SECTION 23 

**Procurement** 

The procurement module consolidates material requirements from all sources across all projects into one Requirements Pool, groups them by supplier, and creates bulk purchase orders that Justin reviews and sends via WhatsApp or email. Justin does not order per project — he orders in bulk once across all running projects. 

**The Requirements Pool** 

Material requirements reach the pool from five sources automatically: 

— David material request (D21): When approved by Justin, auto-enters pool if toggle is ON — Sipho missing material flag (SP13): Auto-enters pool as urgent on submission 

— Inventory alert: Auto-enters pool when stock falls below minimum 

— Template suggestion: When new project created, system suggests typical materials for that service type — Justin direct entry: Justin or procurement manager adds requirement manually 

**Purchase Order Flow**

| Stage  | What Happens |
| :---- | :---- |
| **Requirements Pool**  | All pending needs visible in one screen. Filter by urgency, project, supplier, factory, site. |
| **Create Purchase  Orders** | System auto-groups requirements by supplier. Creates one draft PO per supplier. |
| **Review and Edit**  | Justin reviews each draft PO. Fully editable: add items, remove items, change quantities, change supplier, add notes, change delivery address. |
| **Approval gate**  | P23 holders without P23S submit for Justin approval. P23S holders can send directly. Justin always approves before sending unless he granted P23S. |
| **Send**  | Justin taps Send. WhatsApp formatted message AND email sent simultaneously to supplier. PO marked Sent with timestamp. |
| **Receive**  | When materials arrive, David or Sipho confirms receipt per line item. PO updates to Partially Received or Complete. Stock inventory updates automatically. |

Confidential — Just Interiors and Treint Page 45   
JIOS — THE PRODUCT DOCUMENT 

**Permissions for Procurement** 

| Permission  | Capability |
| :---- | :---- |
| **P23**  | Create requirements, create and edit POs, manage suppliers, confirm receipt, manage inventory. Cannot send POs to suppliers. |
| **P23S**  | Send purchase orders directly to suppliers without Justin reviewing first. Only assign to fully trusted people. |
| **P24**  | Record stock movements — log materials taken from inventory for use on a job. Default for Sipho and any supervisor who collects materials. |

**Procurement Screen List**

| Code  | Screen  | Purpose |
| :---- | :---- | :---- |
| **PC01**  | **Procurement Home**  | Requirements pending, active POs, quick stats |
| **PC02**  | **Requirements Pool**  | All pending needs from all sources — multi-select to create PO |
| **PC03**  | **Add Requirement**  | Manually add requirement to pool |
| **PC04**  | **Purchase Orders List**  | All POs by status |
| **PC05**  | **Create Purchase Order**  | Auto-groups requirements by supplier into draft POs |
| **PC06**  | **Purchase Order Detail**  | Fully editable when Draft — line items, supplier, notes |
| **PC07**  | **Send Purchase Order**  | Final review, WhatsApp preview, Send button |
| **PC08**  | **Receive Order**  | Confirm items received per line — updates inventory and project materials |
| **PC09**  | **Supplier List**  | All suppliers with contact details |
| **PC10**  | **Supplier Detail**  | History, items supplied, notes, contact |
| **PC11**  | **Add Supplier**  | Add or edit supplier |
| **PC12**  | **Procurement Reports**  | Spend by supplier, by project, outstanding orders |

Confidential — Just Interiors and Treint Page 46   
JIOS — THE PRODUCT DOCUMENT 

SECTION 24 

**Inventory Management** 

Inventory tracks physical stock held at the Johannesburg and Cape Town workshops. Hardware and consumables are tracked as ongoing stock. Project-specific boards are ordered per project and not tracked as inventory. 

**Stock Movement Types** 

| Type  | When and How |
| ----- | :---- |
| **IN**  | Materials received from supplier — linked to a purchase order receipt. Stock increases automatically. |
| **OUT**  | Materials taken for use on a project or production job. Logged by Sipho or David. Stock decreases automatically. |
| **ADJUSTMEN  T** | Manual correction from a stocktake. Records variance between system count and actual physical count. |

**Reorder Alert Flow** 

When stock falls below the minimum level Justin has set, an amber alert fires automatically. A single tap on ORDER NOW creates a requirement in the procurement pool pre-filled with the item, preferred supplier, and suggested reorder quantity. The requirement joins the pool alongside all other pending needs and is included in the next bulk purchase order. 

**Who Logs Stock Out**

| Who  | How |
| :---- | :---- |
| **Sipho (P24)**  | Takes hardware from workshop shelf for production job. Logs via SP-STOCK screen accessible from SP04 Home quick actions. One tap: item, quantity, job link. |
| **David or supervisor (P24 if granted)** | Takes consumables from workshop for site use. Same simplified SP-STOCK screen accessible from D03 Home quick actions. |
| **Justin or P23 holder**  | Can also record movements via full IN04 screen with complete inventory access. |

Confidential — Just Interiors and Treint Page 47   
JIOS — THE PRODUCT DOCUMENT 

**Inventory Screen List** 

| Code  | Screen  | Purpose |
| :---- | :---- | ----- |
| **IN01**  | **Inventory Dashboard**  | Live stock levels — both branches — alerts for low and zero stock |
| **IN02**  | **Stock Item Detail**  | Current level, movement history, settings (minimum and reorder quantities) |
| **IN03**  | **Add Stock Item**  | Create new item in catalogue |
| **IN04**  | **Record Movement**  | Log stock in, stock out, or stocktake adjustment |
| **IN05**  | **Stocktake**  | Physical count entry — all items — variances calculated automatically |
| **IN06**  | **Low Stock Alerts**  | Expanded view of all items below minimum with ORDER NOW buttons |
| **IN07**  | **Stock Reports**  | Usage by project, consumption rate, reorder history |
| **SP-STOCK**  | **Take from Stock  (Sipho/David)** | Simplified stock-out screen — item, quantity, job link — accessible from home quick actions |

**Updated Screen Inventory — All Users** 

| User  | Role  | Screens  | Changes |
| :---- | :---- | :---- | :---- |
| **Thabo**  | Field Staff  | 30  | No changes |
| **David**  | Site Supervisor  | 43-44  | 4 screens modified, 1 new if P24 granted |
| **Justin**  | Director  | 74  | 25 new screens added (6 drawing, 12 procurement, 7 inventory) |
| **Sipho**  | Factory Worker  | 22  | 1 new screen (SP-STOCK), 2 screens modified |
| **Moses**  | Driver  | 25  | No changes |
| **Drawing Manager**  | New Role  | 15  | Complete new dedicated experience |
| **Total**  |  | 209  | Up from 168 |

This is Document 2 of 3\. Document 3 — The Technical Document — covers the complete database schema, API specification, architecture decisions, and build timeline for the development team. 

Questions about this document: Rachit Tomar — \+91 92175 46565\.

Confidential — Just Interiors and Treint Page 48 