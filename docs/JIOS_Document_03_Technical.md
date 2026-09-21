DOCUMENT 03 OF 03 — TECHNICAL SPECIFICATION 

**JIOS** 

Just Interiors Intelligent Operating System 

**The Technical Document** 

Complete architecture diagrams, database schema, API specification, AI pipeline, state machines, compliance requirements, and 16-sprint build timeline. Read in order — context and diagrams before specifications. 

SELECT p.\* FROM projects p 

JOIN project\_assignments pa ON pa.project\_id \= p.id 

WHERE p.org\_id \= auth.jwt()-\>\>'org\_id' 

AND pa.user\_id \= auth.uid() AND pa.removed\_at IS NULL; 

PREPARED BY 

Rachit Tomar — CPO, Treint   
VERSION 

1.0 — Phase 1   
DATE 

July 2026   
AUDIENCE 

Development Team Only  
JIOS — THE TECHNICAL DOCUMENT 

CONTENTS 

**What Is In This Document** 

Read this document in order. Every section builds on the previous one. Architecture diagrams come before database schemas. Context before specification. A developer who reads sections 1 through 4 will understand the system well enough to read any later section independently. 

**Section 1** Project Overview for Developers — What you are building and why 

**Section 2** System Architecture — Components, connections, and design decisions 

**Section 3** Data Flow Diagrams — How data moves through the system 

**Section 4** Permission System Architecture — From JWT to UI rendering 

**Section 5** State Machine Diagrams — Task, job, and delivery lifecycles 

**Section 6** AI Boss Busy Pipeline — Message classification to response 

**Section 7** Notification Architecture — Event to channel routing 

**Section 8** Offline Mode and Sync Engine — Capture, queue, sync, conflict 

**Section 9** Database Architecture — ERD and complete schema 

**Section 10** API Specification — Endpoints, auth, error handling 

**Section 11** Security and Compliance — RLS, POPIA, OHS Act, ECTA 

**Section 12** The 90 Implementation Enhancements — Figma Make decisions 

**Section 13** Development Environment Setup — Getting started 

**Section 14** Performance Requirements — Measurable targets 

**Section 15** Testing Strategy — What to test and how 

**Section 16** Build Timeline — 16 Sprints with dependencies

Confidential — Development Team Only Page 2   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 1 

**Project Overview for Developers** 

JIOS is a multi-role field operations platform for a South African construction and joinery company. It replaces WhatsApp-based team management with a structured, AI-assisted, offline-capable mobile application that serves five fundamentally different user experiences from a single codebase. 

**What You Are Building** 

One React Native application where the experience each user sees is determined entirely by their role and permission flags in the JWT. No separate apps. No separate builds. One app, five experiences, 168 screens. 

| User  | Screen  s | Primary Function |
| :---- | ----- | :---- |
| **Justin (Director)**  | 49  | Command centre. Morning digest. Live view of all sites, factory, delivery. Approvals. Boss Busy AI. |
| **David (Supervisor)**  | 43  | Site management \+ optional factory/delivery supervision. Tasks. Quality review. Auto-generated daily reports. |
| **Thabo (Field Staff)**  | 30  | Receive tasks. Clock in. Complete with photo evidence. Report issues. Ask AI questions. |
| **Sipho (Factory  Worker)** | 21  | Production job cards. 10-stage workflow with quality gates. Drawing viewer. Issue flagging. |
| **Moses (Driver)**  | 25  | Vehicle checks. QR loading scan. Driving mode (legally minimal). Delivery handover. Incidents. |

**Key Architectural Constraints** 

**South Africa first** 

Android 9, 2GB RAM minimum. Photos compressed under 500KB. All critical flows work offline. Load shedding causes sudden connectivity loss — zero data loss required.

Confidential — Development Team Only Page 3   
JIOS — THE TECHNICAL DOCUMENT 

**Legal compliance built in** 

Toolbox talk acknowledgements, PPE confirmations, and site inductions are OHS Act requirements — not optional features. Stored as immutable records. 

**Permission-adaptive UI** 

21 permission flags in JWT drive UI rendering. Navigation tabs show/hide. Home screen sections appear/disappear. Must update within 60 seconds without app restart. 

**Immutable audit trail** 

attendance\_events, task\_rework\_events, ai\_conversations, incidents — append-only. Never updated or deleted. These are the legal record. 

**Multi-tenant from day one** 

Every table has org\_id. Every query scoped by RLS. Adding a second organisation requires zero schema changes. 

**Driving mode constraint** 

Moses cannot use his phone while driving. MO08 shows only destination, ETA, and I Have Arrived. South African Road Traffic Act. Not a design choice.

Confidential — Development Team Only Page 4   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 2 

**System Architecture** 

JIOS uses a modular monolith on Cloudflare Workers with Supabase as the data layer. Edge functions execute within 50ms of South African users — critical for field staff on construction sites with marginal connectivity. 

**JIOS SYSTEM ARCHITECTURE — ALL COMPONENTS**   
CLIENT LAYER 

API LAYER   
**React Native** 

Expo — iOS \+ Android   
**Tablet View** Workshop Tablet 

**Hono Edge API** 

Cloudflare Workers — TypeScript — /v1/\* 

SERVICE LAYER 

**Supabase DB** PostgreSQL■PostGIS   
**Realtime** 

WebSocket■Subscriptions   
**Storage** 

Files \+ CDN■Presigned URLs   
**Claude API** 

Sonnet \+ Haiku■Boss Busy 

Auth/Notif AI calls EXTERNAL SERVICES 

**WhatsApp** OTP \+ L4■Notifs   
**FCM** 

Android■Push   
**APNS** iOS Push   
**Whisper** 

Voice■Transcription   
**pgvector** 

Phase 3■Embeddings 

Mobile/Client API/Logic Data/Storage AI/ML External 

**Technology Stack**

| Technology  | Layer  | Why This Choice |
| ----- | :---- | :---- |
| **React Native \+ Expo**  | Mobile  | Single codebase iOS \+ Android. Expo Updates for OTA patches bypassing App Store review. |
| **Hono on Cloudflare Workers**  | API  | Edge runtime. TypeScript. Modular by domain. Under 100ms p95 from South Africa. |
| **Supabase (PostgreSQL \+  PostGIS)** | Database  | Row Level Security. Real-time. Storage. Auth. PostGIS for geo-fence queries. |

Confidential — Development Team Only Page 5   
JIOS — THE TECHNICAL DOCUMENT 

| Claude Sonnet \+ Haiku  | AI  | Sonnet for Boss Busy responses. Haiku for fast classification and routing decisions. |
| :---- | ----- | :---- |
| **Supabase Realtime**  | Live updates  | WebSocket subscriptions. Justin dashboard updates in under 2 seconds from event. |
| **WhatsApp Business API**  | Notifications  | OTP delivery. Level 4 emergency notifications. More reliable than SMS in SA. |
| **Whisper API**  | Voice  | Server-side transcription of all voice notes. Audio stored separately from text. |
| **pgvector (installed day 1\)**  | Future AI  | knowledge\_embeddings table created now. Phase 3 populates it. Zero migration later. |

Confidential — Development Team Only Page 6  
JIOS — THE TECHNICAL DOCUMENT 

SECTION 3 

**Data Flow Diagrams** 

**Request Lifecycle — From User Tap to Data on Screen** 

Every action in JIOS follows this 7-step flow. Understanding it is essential before reading the API specification or database schema. 

**REQUEST LIFECYCLE — USER TAP TO DATA ON SCREEN** 

**1** 

**User Action** Tap/form fill   
**2** 

**Local State** Optimistic UI   
**3** 

**HTTP Request** Bearer JWT   
**4** 

**Auth \+ RLS** Verify JWT   
**5** 

**DB Query** PostgreSQL   
**6** 

**Realtime** WebSocket   
**7** 

**UI Update** All viewers sync 

OFFLINE MODE: Steps 1-2 complete locally. Steps 3-6 queued in AsyncStorage. Step 7 executes on reconnect. 

**Offline Sync Engine** 

Load shedding and weak site connectivity are real constraints in South Africa. The sync engine captures all critical actions locally and syncs on reconnect. 

**OFFLINE SYNC ENGINE — CAPTURE, QUEUE, RECONNECT, CONFLICT** 

**PHASE 1: OFFLINE** User performs action Local state updates Photo → device storage Voice note → device Action queued in 

AsyncStorage with endpoint \+ payload Sync indicator shown   
**PHASE 2: RECONNECT** Network detected 

Upload local files 

Replace paths with 

remote URLs 

Execute queue items in created\_at order 

On fail: backoff retry Max 5 attempts   
**PHASE 3: CONFLICT** Most fields: 

last-write-wins 

EXCEPTION: 

Quality gate approvals \= first-write-wins 

Cannot un-approve via late offline sync

Confidential — Development Team Only Page 7   
JIOS — THE TECHNICAL DOCUMENT 

SYNC QUEUE IMPLEMENTATION 

\-- AsyncStorage sync queue item structure 

{ 

 id: "uuid-v4", 

 endpoint: "/tasks/{id}/complete", 

 method: "POST", 

 payload: { photo\_urls: \["remote://..."\], voice\_note\_url: "remote://..." },  local\_files: \[{ local: "file:///photos/001.jpg", remote: null }\],  created\_at: "2026-07-14T07:23:00Z", 

 attempts: 0, \-- increments on failure, max 5 

 status: "pending" \-- pending|uploading|syncing|complete|failed } 

\-- Sync process (triggered by NetInfo connectivity event) 

1\. Filter queue: status \=== "pending", sort by created\_at ASC 2\. Upload local\_files to Supabase Storage first 

3\. Replace local file paths with remote URLs in payload 

4\. Execute queued API calls in chronological order 

5\. On success: remove from queue, update local state, emit sync\_complete 6\. On failure: increment attempts, exponential backoff 

7\. After 5 failures: mark failed, surface error to user

Confidential — Development Team Only Page 8   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 4 

**Permission System Architecture** 

Two independent layers: JWT payload drives UI rendering (application layer), RLS enforces data access (database layer). A UI bug cannot expose data to an unauthorised user because the database enforces access independently. 

**PERMISSION DECISION FLOW — LOGIN TO UI RENDER** 

**User Logs In** 

JWT issued: role \+ permissions\[\] array 

**Supabase RLS** 

org\_id enforced at DB level independently 

**App Reads JWT** 

role \+ permissions\[\] drives UI render 

**director** 

Full access■No flag checks   
**supervisor** 

Check P01-P21■Adaptive sections   
**field/factory**■**driver** Fixed simple■view 

**Home Screen Renders — Tabs \+ Sections visible based on P01 (Site) P08 (Factory) P14 (Delivery)** Permission change takes effect within 60 seconds — no app restart required

Confidential — Development Team Only Page 9   
JIOS — THE TECHNICAL DOCUMENT 

PERMISSION IMPLEMENTATION 

\-- JWT payload structure (built at login from permission\_flags table) { 

 "sub": "user-uuid", 

 "org\_id": "org-uuid", 

 "branch\_id": "branch-uuid", 

 "role": "supervisor", 

 "permissions": \["P01","P02","P03","P06","P07","P19","P20","P21"\], 

 "exp": 1720000000 

} 

\-- UI rendering logic (React Native) 

const { permissions } \= useAuth() 

const hasP \= (flag) \=\> permissions.includes(flag) 

\-- Home screen sections 

{hasP("P01") && \<SiteSection /\>} 

{hasP("P08") && \<FactorySection /\>} 

{hasP("P14") && \<DeliverySection /\>} 

\-- Navigation tabs 

{hasP("P08") && \<Tab name="Factory" component={FactoryDashboard} /\>} 

{hasP("P14") && \<Tab name="Delivery" component={DeliveryDashboard} /\>} 

**PERMISSION RULES** 

— Director role bypasses all permission checks. JWT contains role: "director" with no flags needed. — Permission changes take effect within 60 seconds via push signal triggering token refresh. — RLS policies enforce org\_id scope at DB level independently of application code. — The service role key (Hono API) bypasses RLS. Never expose to mobile client. 

— All permission changes logged to permission\_change\_logs (immutable) with who changed what and when.

Confidential — Development Team Only Page 10   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 5 

**State Machine Diagrams** 

**Task Lifecycle** 

**TASK STATE MACHINE** 

**Rework Complete** 

Staff resubmits Supervisor approves 

Supervisor returns 

**Awaiting Rev** 

Staff submits 

Start task Delivery confirmed David advises 

**Not S~~tarted Locked Quality Hold~~ In Progress Production Job Lifecycle**

Confidential — Development Team Only Page 11   
JIOS — THE TECHNICAL DOCUMENT 

**PRODUCTION JOB STATE MACHINE** 

Packing complete Moses collects 

**Packing Ready Dispatch Dispatched** 

Begin packing 

**Approved** 

Justin approves 

Start job Drawing issue   
Set out submitted 

**Not Started In Progress Quality Hold Set Out Review** 

**Delivery Lifecycle DELIVERY STATE MACHINE**   
Issue resolved   
Justin holds 

**Complete Failed** 

Major issue

Both parties confirm 

**Confirming** 

Handover begins 

Vehicle check done All packages scanned Moses taps arrived 

**Sche~~duled Loading In Transit~~ Arrived** 

Confidential — Development Team Only Page 12   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 6 

**AI Boss Busy Pipeline** 

When Boss Busy mode is active, every incoming staff message goes through classification and routing. Safety events bypass the AI entirely and escalate immediately regardless of configuration. 

**BOSS BUSY AI PIPELINE — MESSAGE CLASSIFICATION TO RESPONSE** 

**Staff Message** 

Chat or action trigger 

**Classify — Haiku** 

question|request|safety|variation 

**Route Decision** 

Select handling path 

**Safety Incident** 

Level 4 instant■no AI response   
**Variation** 

Hold for Justin■no AI response 

**Escalate** 

To supervisor   
**Question/Request** 

Claude Sonnet■project context 

**Confidence?** 

score \>= 0.75 

NO YES 

**Respond** 

With source citation 

**ALL decisions logged to ai\_conversations (immutable) — question, response, confidence, action, source, timestamp**

Confidential — Development Team Only Page 13   
JIOS — THE TECHNICAL DOCUMENT 

AI SYSTEM PROMPT TEMPLATE 

\-- System prompt built dynamically per project from ai\_project\_configs You are the AI assistant for Just Interiors on the {project\_name} project. Acting on behalf of Justin John (Director) who is currently unavailable. 

WHAT YOU KNOW: {task\_list} {materials} {client\_notes} {knowledge\_items} 

WHAT YOU CAN DO: 

\- Answer questions about tasks, materials, and project instructions \- Approve material requests IF amount \<= {approval\_limit\_amount} 

WHAT YOU MUST NEVER DO: 

\- Approve variations (always escalate) 

\- Handle safety incidents (immediately Level 4 escalate) 

\- Make commitments above {approval\_limit\_amount} 

RESPONSE FORMAT (always JSON): 

{ "response": "...", "confidence": 0.85, 

 "source": "project instructions", "action": "answered|escalated|approved" } 

CITATION RULE: Prefix every response with source. 

"Based on your project instructions for {project\_name}: \[response\]"

Confidential — Development Team Only Page 14   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 7 

**Notification Architecture** 

**NOTIFICATION ROUTING — EVENT TO CHANNEL SELECTION** 

**Event Occurs in JIOS** 

Any action — task, delivery, safety, AI... 

**Determine Priority Level** 

User prefs \+ event type mapping 

**L1 Info** 

Silent push■Grey dot only NOTIFICATION DISPATCH   
**L2 Action** 

Sound \+ push■Blue dot   
**L3 Critical** 

Loud push■Repeat if unacked 5min   
**L4 Emergency** 

Push \+ WhatsApp■+ SMS all at once 

Unacked 2 min:   
Alert secondary contact 

\-- Notification dispatch (Hono API) 

async function dispatch(eventType, payload, recipientIds) { 

 const level \= await getLevel(eventType, recipientIds) 

 await supabase.from("notifications").insert({ 

 org\_id, recipient\_id, type: eventType, 

 priority\_level: level, title, body, data: payload 

 }) 

 await sendPush(recipientIds, { priority: toPriority(level) }) 

 if (level \>= 4\) { 

 await sendWhatsApp(recipientIds, buildMessage(payload)) 

 await sendSMS(recipientIds, buildSMS(payload)) 

 await scheduleSecondaryContactIfUnacked(notifId, 120\) \-- 2 minutes 

 } 

 if (level \>= 3\) { 

 await scheduleRepeatIfUnacked(notifId, 300\) \-- 5 minutes 

 } 

}

| Event  | Level  | Description |
| :---- | ----- | :---- |
| task\_completed  | **2**  | Task submitted for review. Sent to supervisor. |
| task\_rework\_requested  | **2**  | Task returned for rework. Sent to assigned staff. |
| variation\_logged  | **2**  | New variation. Sent to Justin for approval. |

Confidential — Development Team Only Page 15   
JIOS — THE TECHNICAL DOCUMENT 

| material\_request  | 2  | Material request pending. Sent to Justin. |
| :---- | :---- | :---- |
| daily\_report\_submitted  | **2**  | Report ready. Sent to Justin. |
| clock\_in  | **1**  | Staff clocked in. Sent to supervisor. |
| geo\_fence\_exception  | **2**  | Clock in outside geo-fence. Sent to supervisor and Justin. |
| staff\_missing  | **3**  | Staff not clocked in after threshold. Sent to Justin. |
| safety\_incident  | **3**  | Safety incident reported. Sent to Justin. |
| drawing\_issue\_flagged  | **2**  | Drawing issue. Sent to Justin. |
| factory\_set\_out\_submitted  | **2**  | Set out ready. Sent to factory supervisor and Justin. |
| delivery\_arrived  | **2**  | Moses arrived at site. Sent to site supervisor. |
| delivery\_damage  | **3**  | Package damage confirmed. Sent to Justin \+ supervisor \+ Moses. |
| vehicle\_stationary  | **3**  | Vehicle stopped unexpectedly 20+ min. Sent to Justin. |
| incident\_reported  | **4**  | Accident or major incident. All channels. Justin \+ secondary. |
| boss\_busy\_return  | **2**  | Boss Busy deactivated. Summary ready. Sent to Justin. |

Confidential — Development Team Only Page 16  
JIOS — THE TECHNICAL DOCUMENT 

SECTION 8 

**Offline Mode — What Works Without Internet** 

South Africa experiences load shedding lasting 2-6 hours. Mobile signal is unreliable on construction sites. Offline support is a core requirement, not a nice-to-have.

| Feature  | Offline?  | Behaviour |
| :---- | :---- | :---- |
| **Task viewing**  | YES  | Loaded from AsyncStorage on app open |
| **Task completion with photo**  | YES  | Photo stored locally, submission queued |
| **Clock in / out**  | YES  | GPS captured, attendance event queued |
| **Drawing viewing**  | YES  | Cached by react-native-fs on first load |
| **Issue reporting**  | YES  | Photo and voice queued, submits on reconnect |
| **Morning startup content**  | YES  (cached) | Previous session content served if offline |
| **Chat message sending**  | NO  | Input disabled with offline indicator shown |
| **Real-time dashboard updates**  | NO  | Cached last known state shown |
| **AI Boss Busy responses**  | NO  | Queued and responded when connectivity returns |
| **New drawing revisions**  | NO  | Cached version served, update on reconnect |

Confidential — Development Team Only Page 17   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 9 

**Database Architecture** 

**Entity Relationship Diagram** 

**DATABASE ENTITY RELATIONSHIPS — KEY TABLE CONNECTIONS** 

**organisations**   
**branches**   
**users**   
**permission\_flags**   
1:N 1:N 1:N 

id, name, slug 

**projects**   
id, org\_id, city 

1:N supervises 

**tasks**   
id, org\_id, phone, role   
id, user\_id, flag\_code **attendance\_events**   
id, org\_id, supervisor\_id 1:N 

**production\_jobs** 

id, project\_id 

1:1   
1:N 1:N 

id, project\_id, assigned\_to\[\] 

1:N   
**production\_stages**   
1:10 1:N 

id, job\_id, stage\_number 

id, user\_id, project\_id 

**factory\_packages** id, job\_id, qr\_code 

**deliveries** 

1:1 

id, job\_id, driver\_id 

**Design Principles** 

**Multi-tenant isolation**   
**delivery\_handovers** id, delivery\_id   
**ai\_conversations** id, project\_id, user\_id 

Every table: org\_id UUID NOT NULL. RLS filters by auth.jwt()-\>\>'org\_id'. Zero cross-org leakage even with application code bugs. 

**Soft deletes everywhere** 

deleted\_at TIMESTAMPTZ \+ deleted\_by on every table. All queries add WHERE deleted\_at IS NULL. Records preserved for audit indefinitely.

Confidential — Development Team Only Page 18   
JIOS — THE TECHNICAL DOCUMENT 

**Universal audit fields** 

Every table: id UUID DEFAULT gen\_random\_uuid(), created\_at, updated\_at, created\_by UUID, updated\_by UUID, deleted\_at, deleted\_by, org\_id, branch\_id. 

**Immutable event tables** 

attendance\_events, task\_rework\_events, task\_acknowledgements, ai\_conversations, incidents, vehicle\_gps\_events — append-only, never modified. 

**Enum types for status** 

PostgreSQL enum types for all status columns. Prevents invalid values at DB level. Defined in migrations. 

**PostGIS for geo** 

geography(POINT,4326) for all location columns. ST\_DWithin for geo-fence. Never float lat/lng — geography handles Earth curvature. 

**Key Table Schemas**

Confidential — Development Team Only Page 19   
JIOS — THE TECHNICAL DOCUMENT 

KEY TABLE SCHEMAS — ALL 19 GROUPS (ABBREVIATED) 

\-- Identity: organisations, branches, users, permission\_flags 

organisations: id, name, slug, country, currency, timezone, subscription\_plan users: id, org\_id, branch\_id, phone, first\_name, last\_name, role ENUM permission\_flags: id, user\_id, org\_id, flag\_code, granted\_by, granted\_at 

\-- Projects: projects, project\_assignments, payment\_milestones, project\_files projects: id, org\_id, branch\_id, name, client\_name, service\_type ENUM,  supervisor\_id, start\_date, geo\_fence\_radius\_m, status ENUM 

\-- Tasks: tasks, task\_completions, task\_rework\_events, snag\_items tasks: id, project\_id, org\_id, name, assigned\_to UUID\[\], priority ENUM,  status ENUM, delivery\_dependency\_id, linked\_package\_id 

task\_rework\_events: id, task\_id, returned\_by, reason\_voice\_url \[IMMUTABLE\] 

\-- Attendance: attendance\_events (IMMUTABLE), attendance\_daily\_summary attendance\_events: id, user\_id, project\_id, event\_type ENUM, 

 location geography(POINT,4326), recorded\_at 

\-- Factory: production\_jobs, production\_stages, factory\_packages, drawing\_issues production\_jobs: id, project\_id, job\_number, status ENUM, delivery\_date production\_stages: id, job\_id, stage\_number (1-10), status ENUM,  completion\_photos TEXT\[\], quality\_checklist\_items JSONB 

\-- Delivery: deliveries, vehicle\_checks, loading\_records, delivery\_handovers deliveries: id, org\_id, job\_id, driver\_id, status ENUM, arrived\_at vehicle\_checks: id, delivery\_id, check\_type ENUM, exterior\_photos TEXT\[\],  fuel\_level ENUM, odometer\_reading, is\_safe\_to\_drive BOOLEAN loading\_records: id, delivery\_id, scanned\_packages JSONB \[IMMUTABLE\] delivery\_handovers: id, delivery\_id, packages\_received JSONB, 

 damaged\_packages JSONB, both\_confirmed\_at \[IMMUTABLE\] 

\-- AI: ai\_conversations (IMMUTABLE), ai\_project\_configs, knowledge\_embeddings ai\_conversations: id, project\_id, user\_id, question\_text, response\_text,  confidence\_score, action\_taken ENUM \[IMMUTABLE\] knowledge\_embeddings: id, knowledge\_item\_id, embedding vector(1536) \-- Phase 3 only — table created in Sprint 1, populated in Phase 3 

**Row Level Security**

Confidential — Development Team Only Page 20   
JIOS — THE TECHNICAL DOCUMENT 

RLS POLICY EXAMPLES 

ALTER TABLE projects ENABLE ROW LEVEL SECURITY; 

\-- Director: all projects in org 

CREATE POLICY director\_all ON projects FOR ALL USING (  org\_id \= (auth.jwt()-\>\>'org\_id')::UUID 

 AND (auth.jwt()-\>\>'role') \= 'director' 

); 

\-- Supervisor: only assigned projects 

CREATE POLICY supervisor\_assigned ON projects FOR SELECT USING (  org\_id \= (auth.jwt()-\>\>'org\_id')::UUID 

 AND (auth.jwt()-\>\>'role') \= 'supervisor' 

 AND id IN (SELECT project\_id FROM project\_assignments  WHERE user\_id \= auth.uid() AND removed\_at IS NULL) ); 

\-- Field staff: only their assigned tasks 

CREATE POLICY staff\_tasks ON tasks FOR SELECT USING (  org\_id \= (auth.jwt()-\>\>'org\_id')::UUID 

 AND auth.uid() \= ANY(assigned\_to) 

); 

\-- Factory staff: only their assigned production jobs CREATE POLICY factory\_staff\_jobs ON production\_jobs FOR SELECT USING (  org\_id \= (auth.jwt()-\>\>'org\_id')::UUID 

 AND assigned\_to \= auth.uid() 

);

Confidential — Development Team Only Page 21   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 10 

**API Specification** 

| Standard  | Value |
| :---- | :---- |
| **Base URL**  | https://api.jios.co.za/v1 |
| **Auth header**  | Authorization: Bearer {jwt} on all endpoints except /auth/\* |
| **Response format**  | { success: boolean, data: any, error: { code, message } | null } |
| **Pagination**  | Cursor-based: ?limit=20\&cursor;={last\_id}. Response includes next\_cursor. |
| **Timestamps**  | ISO 8601 UTC. Client converts to SAST (UTC+2) for display. |
| **Error codes**  | PERMISSION\_DENIED (403), NOT\_FOUND (404), VALIDATION\_ERROR (422), RATE\_LIMITED (429) |

**Auth** 

| Endpoint  | Specification |
| :---- | :---- |
| POST /auth/otp/send  | Body: {phone}. Rate limited 3/10min. |
| POST /auth/otp/verify  | Body: {phone, otp}. Returns JWT \+ refresh token. |
| POST /auth/refresh  | Body: {refresh\_token}. Access: 1hr, Refresh: 30d. |
| DELETE /auth/session  | Log out. Invalidates current session. |

**Users** 

| Endpoint  | Specification |
| :---- | :---- |
| GET /users  | List org users. Director only. ?role=\&branch;\_id=\&status;= |
| POST /users  | Create user. Director only. Body: {phone, first\_name, last\_name, role, branch\_id}. |
| GET /users/:id/permissions  | Get permission flags. |
| PUT /users/:id/permissions  | Set flags. Director only. Body: {flags: \["P01","P02",...\]}. |

**Projects**

Confidential — Development Team Only Page 22   
JIOS — THE TECHNICAL DOCUMENT 

| Endpoint  | Specification |
| :---- | :---- |
| GET /projects  | List. Filtered by RLS. ?status=\&branch;\_id= |
| POST /projects  | Create. Director only. Full 9-step payload. |
| GET /projects/:id  | Detail with all 6 tabs data. |
| GET /projects/:id/activity  | Live feed. Cursor paginated. |
| GET /projects/:id/health  | Score breakdown by 6 categories. |

**Tasks** 

| Endpoint  | Specification |
| :---- | :---- |
| GET /projects/:id/tasks  | ?date=\&assignee;=\&status;= |
| POST /projects/:id/tasks  | Create. Requires P02. |
| POST /projects/:id/tasks/batch  | Create multiple. Body: {tasks: Task\[\]}. |
| POST /tasks/:id/start  | Mark in progress. Assigned user only. |
| POST /tasks/:id/complete  | Body: {photo\_urls\[\], voice\_note\_url}. |
| POST /tasks/:id/review  | Body: {action: "pass"|"rework", reason\_voice\_url}. P03. |
| POST /tasks/:id/acknowledge  | Creates immutable acknowledgement record. |

**Attendance** 

| Endpoint  | Specification |
| :---- | :---- |
| POST /attendance/clock-in  | Body: {project\_id, location:{lat,lng}, method}. |
| POST /attendance/clock-out  | Body: {voice\_note\_url?}. |
| POST /attendance/break/start  | Records break start. |
| POST /attendance/break/end  | Calculates break duration. |
| POST /attendance/transfer  | Body: {to\_project\_id}. |

**Factory**

| Endpoint  | Specification |
| :---- | :---- |
| GET /factory/jobs  | List. Filtered by P08. |

Confidential — Development Team Only Page 23   
JIOS — THE TECHNICAL DOCUMENT 

| POST /factory/jobs  | Create. Director or P09 supervisor. |
| :---- | :---- |
| POST /factory/jobs/:id/stages/:num/submit  | Submit stage. Factory staff. |
| POST /factory/jobs/:id/stages/:num/review  | Approve or return. P10. |
| POST /factory/jobs/:id/drawing-issue  | Flag issue. Blocks stage. |
| POST  /factory/jobs/:id/drawing-issue/:id/resolve | Resolve. Director only. |
| POST /factory/jobs/:id/set-out/submit  | Min 4 photos required. |
| POST /factory/jobs/:id/set-out/approve  | Body: {action:"approve"|"hold", voice\_url?}. |

**Delivery** 

| Endpoint  | Specification |
| :---- | :---- |
| POST /deliveries  | Schedule. Director or P16. |
| POST /deliveries/:id/vehicle-check  | Submit check. Driver only. Blocks if unsafe. |
| POST /deliveries/:id/loading  | Submit scan record. Driver only. |
| POST /deliveries/:id/arrive  | GPS recorded. Supervisor notified. |
| POST /deliveries/:id/handover/driver  | Moses side. Damage photos attached. |
| POST /deliveries/:id/handover/supervisor  | David confirms. Quality hold triggered. |
| GET /vehicles/:id/gps/live  | Director and P14 supervisors only. |

**AI**

| Endpoint  | Specification |
| :---- | :---- |
| POST /ai/boss-busy/activate  | Director only. Returns session\_id. |
| POST /ai/boss-busy/deactivate  | Returns summary of actions taken. |
| GET /ai/conversations  | Full log. Director only. ?project\_id=\&action;= |
| POST /ai/chat  | Send message. Returns response, confidence, source, action. |
| PUT /projects/:id/ai-config  | Set config. Body: {system\_prompt, approval\_limit, escalation\_rules}. |

Confidential — Development Team Only Page 24   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 11 

**Security and Compliance** 

**Security Implementation** 

| Area  | Implementation |
| :---- | ----- |
| **API keys**  | Service role key in Cloudflare Worker env vars only. Never in client app. Never in version control. |
| **JWT expiry**  | Access tokens: 1 hour. Refresh tokens: 30 days. OTP re-auth required on refresh expiry. |
| **OTP security**  | Hashed with bcrypt before storage. Never logged. Rate limited: 3/10min. Locked after 3 wrong attempts. |
| **Photo integrity**  | Gallery upload blocked at API level for evidence photos. Server validates photo metadata. UI-only block is insufficient. |
| **Input validation**  | All inputs validated with Zod before processing. Parameterised queries prevent SQL injection. |
| **Audit logging**  | All mutations logged to audit\_logs (immutable). Permission changes to permission\_change\_logs (immutable). |

**South Africa Legal Compliance** 

**POPIA — Protection of Personal Information Act** 

— All personal data (phone, ID, GPS, biometric) collected under POPIA compliance. 

— Data minimisation: collect only what is operationally necessary. 

— Staff informed of data collection at onboarding. Disclosure in walkthrough. 

— Right to access: staff view own attendance and task history in their profile screens. 

**OHS Act — Occupational Health and Safety Act** 

— Toolbox talk acknowledgements stored as immutable records. Timestamped. User identity confirmed. — PPE confirmations stored per user per day. Once confirmed, cannot be undone. Legal record. — Site induction required before first task per project. Completion record immutable. 

— Incident reports GPS-located at moment of creation. Admissible for COID claims. 

**ECTA — Electronic Communications and Transactions Act** 

— Toolbox talks, variation approvals, warranty activations meet ECTA Section 13 e-signature requirements. — Record includes: user identity (authenticated JWT), timestamp, device, content agreed to.

Confidential — Development Team Only Page 25   
JIOS — THE TECHNICAL DOCUMENT 

**Road Traffic Act** 

— Moses driving mode (MO08) shows only destination, ETA, and I Have Arrived. — No scrolling, no typing, no complex interaction while vehicle is in motion. — This is a legal requirement, not a design preference.

Confidential — Development Team Only Page 26   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 12 

**The 90 Implementation Enhancements** 

These items were identified during the Figma Make build phase. Each represents an implementation decision beyond the written screen specifications. Every developer must understand all of them before writing a line of code. 

**Authentication — all users** 

— OTP: otpDigits\[\] array, digit-by-digit state, auto-advance, backspace handling, Verify button absent until all 6 filled. 

— OTP resend: live countdown timer per second. Resend link disabled until zero. Prevents OTP endpoint spam. 

— Profile photo: 3-state flow (none | capturing | captured). Cannot proceed until captured. — Biometric: 3-state animation (idle | scanning | success/fail). 

— Biometric fallback to OTP login after 2 consecutive failures. 

**Daily Startup — all field and factory users** 

— Multi-step with explicit step counter driving 6 separate sub-screens. Not one long scroll. — PPE items once confirmed cannot be unchecked. Enforced in state. OHS Act legal requirement. 

— Toolbox talk acknowledgement captured in state. A visually tapped button that does not update state is not a legal record. 

— Each step is a gate — cannot proceed to step N+1 without completing step N. 

**Task Management — Thabo and David** 

— Task completion is a sequential 4-step flow: checklist, photo, voice note, submit. Steps cannot be skipped. — Submit button is absent (not just disabled) until all checklist items are ticked. 

— Break timer: live useEffect ticker with overdue warning turning red after 30 minutes (SA labour law). 

— Task history filter tabs (week/month/all) must be connected to real .filter() calls. Visual-only filters are broken.

Confidential — Development Team Only Page 27   
JIOS — THE TECHNICAL DOCUMENT 

**Chat — all users** 

— Every user has a New Chat button with a role-filtered contact list. Not a company-wide directory. — Thabo contacts: supervisor, Justin, JIOS AI only. 

— David contacts: Justin, factory supervisor, subcontractors on his projects, Moses, JIOS AI. — Sipho contacts: factory supervisor, Justin, JIOS AI. 

— Moses contacts: Justin, delivery supervisor, JIOS AI. 

— AI typing indicator shown while response is generating. Chat must not appear frozen. — Voice note play state: only one note plays at a time. Multiple cannot play simultaneously. 

**Permission System — supervisors** 

— Permissions implemented as a Set of flag codes with hasP() check function. 

— UI sections, navigation tabs, and quick actions all conditional on permission flags. 

— Permission changes take effect within 60 seconds without app restart. 

— All 21 flags stored in JWT payload as a string array. 

**Delivery Flow — David and Moses** 

— Delivery scan counter resets to zero between separate deliveries. Delivery 2 cannot inherit Delivery 1 scan state. 

— Loading COMPLETE button is absent (not just disabled) until all packages scanned. — I Have Arrived button inactive until GPS confirms Moses is within range of destination. — Quality hold triggers automatically when David marks a package as damaged during D31. — Full day state resets on clock out. Next morning starts from zero. 

— Moses driving mode: no complex interaction possible. SA Road Traffic Act. 

**Factory Flow — Sipho** 

— Machine selection grid requires selection state. Tapping machine must visually highlight it. — Missing material tracked as an array of individual items, not a single flag. 

— Stage submitted state updates timeline node from in-progress to awaiting-review. 

— Drawing page navigator requires page state. Next/previous must actually change the displayed page. — Stage quality checklist counter gates submission. Submit button absent until all items ticked. — Sipho jobs list screen must exist before jobs detail. Nav tab cannot go directly to detail. — Sipho chat list screen must exist before chat detail. Same list-before-detail rule.

Confidential — Development Team Only Page 28   
JIOS — THE TECHNICAL DOCUMENT 

**Navigation — all users** 

— Every non-root screen must have a back button. No dead ends. 

— Navigation tabs must never link directly to detail screens. List screens must exist first. — Safe area padding (52px) applied once at wrapper level. Individual screens must not add top padding. — Overtime YES/NO buttons must update state. A button that does not update state captures nothing. — All filter pills must be connected to real filter functions. Colour-only filters are broken features. — Every selection grid must show visual selection state when tapped.

Confidential — Development Team Only Page 29   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 13 

**Development Environment Setup** 

| Tool  | Requirement |
| :---- | :---- |
| **Node.js**  | 18.x or higher. Use nvm for version management. |
| **Expo CLI**  | npm install \-g expo-cli. EAS CLI: npm install \-g eas-cli. |
| **Supabase CLI**  | brew install supabase/tap/supabase. For local development. |
| **Wrangler**  | npm install \-g wrangler. For Cloudflare Workers local dev. |
| **Android Studio**  | API level 28 (Android 9\) emulator required for minimum spec testing. |
| **Xcode**  | macOS only. For iOS simulator. |

FIRST RUN SETUP 

\# 1\. Clone and install 

git clone https://github.com/treint/jios.git && cd jios 

npm install && cd apps/mobile && npm install && cd ../api && npm install 

\# 2\. Start Supabase locally 

supabase start \-- gives local DB URL, anon key, service role key 

supabase db reset \-- runs all migrations and seeds 

\# 3\. Environment variables 

cp .env.example .env.local 

\# Fill: SUPABASE\_URL, SUPABASE\_ANON\_KEY, SUPABASE\_SERVICE\_ROLE\_KEY 

\# ANTHROPIC\_API\_KEY, WHATSAPP\_API\_TOKEN, CLOUDFLARE\_ACCOUNT\_ID 

\# OPENAI\_API\_KEY (Whisper), GOOGLE\_MAPS\_API\_KEY 

\# 4\. Start API and app 

cd apps/api && npm run dev \-- Hono on :8787 

cd apps/mobile && npx expo start \-- scan QR with Expo Go 

\# Press A for Android emulator, I for iOS simulator 

\# 5\. Seed test data 

npm run seed:test-data 

\# Creates: Just Interiors org, Justin, David, Thabo, Sipho, Moses accounts

Confidential — Development Team Only Page 30   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 14 

**Performance Requirements**

| Metric  | Target  | Context |
| :---- | :---- | :---- |
| **App cold start**  | Under 3 seconds  | Android 9, 2GB RAM device — minimum spec |
| **API read response**  | Under 500ms p95  | Task list, project detail, dashboard data |
| **API write response**  | Under 800ms p95  | Clock in, task complete, delivery confirm |
| **Real-time update**  | Under 2 seconds  | From event to Justin dashboard visible update |
| **Photo compression**  | Under 2 seconds \+ under  500KB | Capture to upload-ready |
| **Drawing first load**  | Under 3 seconds (low-res)  | Full res under 8 seconds |
| **Offline sync start**  | Within 5 seconds  | Of connectivity restoration |
| **Full day sync**  | Under 30 seconds  | Typical 20-item offline queue |
| **Daily data usage**  | Under 50MB  | Field staff. Factory under 100MB (drawings) |
| **App download size**  | Under 50MB  | Initial install on limited storage |
| **Background GPS**  | Under 5% battery/hour  | Use significant location change mode |
| **Permission update**  | Under 60 seconds  | From Justin changes flag to UI update |

Confidential — Development Team Only Page 31   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 15 

**Testing Strategy** 

**Unit tests — Vitest** 

— All business logic functions in Hono API. 

— Permission checks: every flag combination tested. 

— Geo-fence calculations: inside, outside, edge cases. 

— Notification routing: every event type to correct level and channels. 

— Sync conflict resolution: last-write-wins vs first-write-wins rules. 

— Target coverage: 80% of API business logic. 

**Integration tests — Vitest \+ Supertest** 

— Complete user flows against test Supabase project with seeded data. — RLS validation: every role attempting data outside scope returns 403\. — Critical flows: OTP login, project creation, task completion, delivery handover, Boss Busy. — All 16 notification event types trigger correct level and channels. 

**End-to-end tests — Detox** 

— Thabo: clock in, startup sequence, task completion with photo, issue report. — David: create tasks from template, quality review, daily report submission. — Justin: morning digest review, variation approval, Boss Busy activate and return. — Moses: vehicle check, loading scan, delivery handover. 

— Sipho: stage submission with quality checklist, drawing issue flag. 

**South Africa field testing — mandatory before launch** 

— All critical flows on Android 9, 2GB RAM physical device. 

— Airplane mode during task completion, clock in, issue report. Verify sync on reconnect. — Geo-fence tested on actual construction sites, not office WiFi. 

— Load shedding simulation: disconnect power mid-sync. Verify zero data loss. — Measure actual MB consumed per role per day during testing week.

Confidential — Development Team Only Page 32   
JIOS — THE TECHNICAL DOCUMENT 

**User acceptance testing — Justin and team** 

— Justin reads morning digest and understands full business status in under 90 seconds. — Thabo completes a task without any assistance on first attempt. 

— David creates 5 tasks in under 3 minutes using template browser. 

— Moses completes delivery handover with all packages scanned correctly. — Sipho submits production stage with quality checklist and photo.

Confidential — Development Team Only Page 33   
JIOS — THE TECHNICAL DOCUMENT 

SECTION 16 

**Build Timeline — 16 Sprints** 

16 two-week sprints. 32 weeks total. Do not begin a sprint until all listed dependencies are complete and tested. Each sprint has a deliverable that can be reviewed independently. 

**Important note on this timeline** 

This timeline was developed based on call discussions between Rachit Tomar and Justin John as a structured reference for scope and sequencing. The actual timeline will vary — most likely reduce — based on the budget confirmed and the size of the development team allocated to the project. A larger team working in parallel can compress multiple sprints. A phased budget may extend certain sprints or defer non-critical sections. This document reflects the full Phase 1 scope in a single-team sequential delivery model. 

**Foundation — Database and Auth** 

— PostgreSQL schema — all 19 table groups with universal audit fields 

— Row Level Security policies on all tables — org\_id isolation enforced 

— Multi-tenant structure verified — cross-org query returns zero results 

**S01** Wk 1-2 

**S02** Wk 3-4   
— WhatsApp OTP authentication flow end to end 

— JWT with role and permissions\[\] payload built from permission\_flags table — Biometric login — fingerprint and Face ID via Expo LocalAuthentication — User creation with pre-built account model (no self-registration) — Permission flag assignment by Justin and JWT rebuild trigger 

**Projects and Templates** 

Requires: Sprint 1 

— Project creation — all 9 steps including team assignment and geo-fence — Branch management — Johannesburg and Cape Town with RLS scoping — PostGIS geo-fence: ST\_DWithin for clock-in verification — Payment milestones with trigger descriptions 

— All 15 service templates seeded as pre-built tasks in template\_tasks table — All 4 factory templates seeded 

— Template selection and task list auto-generation on project creation — Project file upload — drawings, references, quotation documents

Confidential — Development Team Only Page 34   
JIOS — THE TECHNICAL DOCUMENT 

**S03** Wk 5-6 

**S04** Wk 7-8 

**S05** Wk 9-10   
**Attendance and Daily Startup** 

Requires: Sprint 1, Sprint 2 

— GPS clock in with geo-fence verification — silent exception flagging to supervisor — QR code generation per project and QR clock-in alternative 

— Break monitoring with live timer and overdue warning at 30 minutes — Site transfer with attendance split between projects 

— Overtime tracking with separate payroll flag 

— Daily startup sequence — all 6 steps as separate gated sub-screens — Site induction — first-visit-only per user per project 

— Toolbox talk creation and acknowledgement stored as immutable legal record — PPE checklist confirmation — cannot uncheck once confirmed 

**Task Management** 

Requires: Sprint 2, Sprint 3 

— Task creation with all 11 fields including delivery dependency 

— Template browser with smart stage-aware suggestions (D33) 

— Batch task assignment screen (D34) 

— Task completion as sequential 4-step flow — checklist, photo, voice, submit — Submit button absent until all checklist items ticked 

— Quality review by supervisor — pass or rework with voice note 

— Rework: new photo required for resubmission, cannot use original — Digital instruction acknowledgement — immutable record 

— Snag list — creation, assignment, fix submission, closure 

— All task states — locked, quality hold, in progress, awaiting review, rework, complete 

**Factory Production** 

Requires: Sprint 2, Sprint 4 

— Production job creation — all 7 steps with factory template selection — Production job card for Sipho — drawings cached offline, component list, hardware list — All 10 production stages with individual quality checklists 

— Stage submission gated — all checklist items must be ticked 

— Quality gate review by factory supervisor — approve or return 

— Drawing viewer — multi-page, zoomable, cached offline by react-native-fs — Drawing page navigator — page state, next/previous actually changes displayed page — Drawing issue flag — hold stage, continue others, resolve flow 

— Missing material and machine breakdown reporting 

— Factory set out submission with minimum 4 photos and approval chain — QR package labelling and ready-for-dispatch marking

Confidential — Development Team Only Page 35   
JIOS — THE TECHNICAL DOCUMENT 

**S06** 

Wk 11-12 

**S07** 

Wk 13-14 

**S08** 

Wk 15-16   
**Delivery and Logistics** 

Requires: Sprint 2, Sprint 5 

— Vehicle check — 4-side photos mandatory, mechanical checks, fuel, odometer — Departure blocked if vehicle marked unsafe until Justin approves — Loading verification — QR scan primary, manual fallback, both update same counter — COMPLETE button absent until all packages scanned 

— Driving mode (MO08) — ultra-minimal, SA Road Traffic Act compliant — Automatic ETA updates to site supervisor when traffic changes — I Have Arrived inactive until GPS confirms proximity to destination — Delivery handover scan counter resets between separate deliveries — Quality hold triggers automatically on damaged package confirmation — Supplier collection — items individually toggleable against PO lines — Return vehicle check with comparison to departure photos 

**Chat and AI Assistant** 

Requires: Sprint 1, Sprint 4 

— Project chat with all system message types 

— Role-filtered New Chat contact lists for all 5 user roles 

— Voice note recording, playback, per-message play state (one at a time) — AI typing indicator while response is generating 

— Claude Sonnet integration with project context 

— Source citation in every AI response 

— Confidence-based escalation when below 0.75 

— ai\_conversations immutable logging 

— Boss Busy Mode — activate, system prompt builder, deactivate with summary — AI config per project — knowledge items, approval limits, escalation rules 

**Justin Command Centre Part 1** 

Requires: Sprint 2, Sprint 4, Sprint 6, Sprint 7 

— Morning Digest — health score, site cards, factory cards, delivery card — Health score breakdown by 6 categories with 7-day trend 

— Live View with branch filter — sites, factory, logistics sections 

— Project Detail — all 6 tabs including live activity feed 

— Approvals — variations, material requests, other tab 

— Variation approval under 45 seconds — photo, description, cost, approve — Material request with current stock context 

— Factory set out approval from mobile with photo gallery

Confidential — Development Team Only Page 36   
JIOS — THE TECHNICAL DOCUMENT 

**S09** 

Wk 17-18 

**S10** 

Wk 19-20 

**S11** 

Wk 21-22   
**Justin Command Centre Part 2** 

Requires: Sprint 8 

— Production job creation from mobile — all 7 steps (J19) 

— Drawing issue resolution with voice note and drawing upload (J18A) — Schedule delivery from mobile (J20B) with auto task generation — Live vehicle tracking screen with real-time Moses GPS (J20A) 

— Boss Busy full configuration UI — J21A knowledge items, J21B per project — AI conversation log review and flag incorrect (J21D) 

— Justin team management — J15, J15A, J15B, J15C permission editor, J15D, J15E 

**Reports and Templates** 

Requires: Sprint 4, Sprint 8 

— Daily report auto-compilation from all day events 

— Report submission with voice summary from David 

— Report history list and full report detail view 

— Attendance summary report with anomaly flags 

— Material usage vs assigned with discrepancy detection 

— Template management screens — J22, J22A, J22B 

— Personal template saving — prompt only when changes made 

— David template browser D33 with stage-aware suggestions 

— Batch task assignment D34 with confirm all button 

**Permissions and Supervisor Screens** 

Requires: Sprint 1, Sprint 4, Sprint 6 

— Permission-adaptive supervisor home D03 — site, factory, delivery sections — Permission-adaptive navigation tabs — show/hide based on flags — Factory supervisor screens FS01 through FS05 

— Delivery supervisor screens DS01 through DS04 

— Factory status read-only view for David (D32) 

— Delivery confirmation for David (D31) with package scanning and quality hold trigger

Confidential — Development Team Only Page 37   
JIOS — THE TECHNICAL DOCUMENT 

**S12** 

Wk 23-24 

**S13** 

Wk 25-26 

**S14** 

Wk 27-28   
**Subcontractors and Handover** 

Requires: Sprint 2, Sprint 8 

— Subcontractor management — J15D, J15E with CIDB tracking — Compliance document upload and 60-day expiry alerts — Leave request submission for all staff roles 

— Leave approval flow for Justin from J15A staff profile 

— Project handover flow — J04A all 6 steps 

— Warranty activation and warranty record creation 

— Warranty view in J08 Tab 3 with claim management 

**Notifications Full Implementation** 

Requires: Sprint 1, Sprint 7, Sprint 8 

— All 16 notification event types implemented 

— Level 1-4 push notification dispatch via FCM and APNS — WhatsApp notification for Level 4 events 

— SMS for Level 4 events 

— Secondary contact notification if Level 4 unacknowledged after 2 minutes — L3 and L4 acknowledgement requirement with repeat until acknowledged — System messages in project chat for all automated event types 

**Integration Testing** 

Requires: All previous 

— End-to-end flow testing — complete working day for each of 5 user roles — RLS validation — every role tested against data they must not access — Offline mode — airplane mode during all critical flows, verify sync — Load shedding simulation — power cut mid-sync, verify zero data loss — Minimum spec device — Android 9, 2GB RAM, all flows tested — Data usage measurement per role per day — verify under targets — All 90 implementation enhancements verified against specification

Confidential — Development Team Only Page 38   
JIOS — THE TECHNICAL DOCUMENT 

**S15** 

Wk 29-30 

**S16** 

Wk 31-32   
**UAT and Fixes** 

Requires: Sprint 14 

— Justin morning digest under 90 seconds 

— Thabo completes task first attempt without assistance — David creates 5 tasks under 3 minutes from template — Moses completes full delivery handover with package scanning — Sipho submits stage with quality checklist 

— Critical bug fixes from UAT feedback 

— Security audit of all API endpoints 

**Deployment and Soft Launch** 

Requires: Sprint 15 

— Production Supabase environment setup and migration — Cloudflare Worker production deployment 

— iOS App Store submission and approval 

— Android Play Store submission and approval 

— Sentry error tracking configured 

— Soft launch: one active Just Interiors project for 2 weeks — Daily monitoring and fast patch via Expo Updates — Full company rollout after 2-week soft launch with no critical issues 

**Post-Sprint 16 Plan** 

After Sprint 16 soft launch: 2 weeks on one active project. Issues fixed via Expo Updates (no App Store review). Full company rollout when no critical issues remain. Phase 2 planning begins immediately — client portal, estimating, finance, ArchiWood integration.

Confidential — Development Team Only Page 39   
JIOS — THE TECHNICAL DOCUMENT 

ADDENDUM 

**New Module Database Tables** 

Three new modules added to Phase 1: Drawing Manager, Procurement, and Inventory. These add 3 new table groups (20, 21, 22), 4 new permission flags (P22, P23, P23S, P24), one new user role (Drawing Manager), and 41 new screens across all users. 

**New Permission Flags** 

| Flag  | Name  | Capability |
| :---- | ----- | :---- |
| **P22**  | **Manage Drawings**  | Upload drawings, create revisions, assign to projects and jobs, resolve drawing issues. Justin default. Assign to Drawing Manager role. |
| **P23**  | **Manage Procurement**  | Create requirements, create and edit POs, manage suppliers, confirm receipt, manage inventory. Justin default. |
| **P23S**  | **Send Purchase  Orders** | Send POs directly to suppliers without Justin approval. Only assign to fully trusted procurement managers. |
| **P24**  | **Record Stock  Movements** | Log materials taken from inventory for job use. Default for Sipho. Assign to supervisors who collect materials. |

**Group 20 — Drawing Management**

Confidential — Development Team Only Page 40   
JIOS — THE TECHNICAL DOCUMENT 

GROUP 20 — DRAWING MANAGEMENT 

\-- drawings 

id, org\_id, name, category ENUM, description, 

current\_revision INTEGER, status ENUM, 

\[universal audit fields\] 

\-- drawing\_revisions 

id, drawing\_id, org\_id, revision\_number, file\_url, 

file\_name, revision\_note, is\_current BOOLEAN, 

status ENUM, uploaded\_by, uploaded\_at 

\-- drawing\_assignments 

id, drawing\_id, revision\_id, org\_id, 

assignment\_type (project|production\_job|subcontractor|user), 

project\_id, production\_job\_id, subcontractor\_id, user\_id, 

note\_to\_recipients, note\_voice\_url, 

assigned\_by, assigned\_at, revoked\_at, 

last\_viewed\_by JSONB 

\-- drawing\_issues (existing table — new columns added): 

ALTER TABLE drawing\_issues ADD COLUMN drawing\_id UUID REFERENCES drawings(id); ALTER TABLE drawing\_issues ADD COLUMN resolved\_by\_drawing\_manager BOOLEAN; ALTER TABLE drawing\_issues ADD COLUMN resolution\_uploaded\_revision\_id UUID; 

**Group 21 — Procurement**

Confidential — Development Team Only Page 41   
JIOS — THE TECHNICAL DOCUMENT 

GROUP 21 — PROCUREMENT 

\-- suppliers 

id, org\_id, name, contact\_name, whatsapp\_number, 

email, account\_number, payment\_terms, 

supply\_categories TEXT\[\], notes, is\_active, 

\[universal audit fields\] 

\-- requirements (the Requirements Pool) 

id, org\_id, item\_name, quantity\_needed, unit, 

urgency ENUM (urgent|normal|planned), 

source ENUM (staff\_raised|template\_suggestion|inventory\_alert|justin\_direct), status ENUM (pending|added\_to\_po|ordered|received|cancelled), project\_id, production\_job\_id, raised\_by, 

purchase\_order\_id, preferred\_supplier\_id, 

notes, notes\_voice\_url, 

\[universal audit fields\] 

\-- purchase\_orders 

id, org\_id, po\_number (auto: PO-2024-001), supplier\_id, 

status ENUM (draft|pending\_approval|approved|sent| 

 partially\_received|complete|cancelled), 

delivery\_address, required\_by\_date, 

notes\_to\_supplier, notes\_internal, 

subtotal, vat\_amount, total\_amount, 

sent\_at, sent\_via TEXT\[\], sent\_by, 

approved\_by, approved\_at, 

\[universal audit fields\] 

\-- po\_line\_items 

id, purchase\_order\_id, org\_id, requirement\_id, 

item\_description, quantity\_ordered, quantity\_received, 

unit, unit\_price, total\_price, 

\-- internal tracking (not printed on PO): 

project\_id, production\_job\_id, sort\_order, 

received\_at, received\_by, receipt\_condition, 

receipt\_photo\_url, shortage\_flagged BOOLEAN, 

\[universal audit fields\] 

**Group 22 — Inventory**

Confidential — Development Team Only Page 42   
JIOS — THE TECHNICAL DOCUMENT 

GROUP 22 — INVENTORY 

\-- stock\_items 

id, org\_id, branch\_id, name, 

category (hardware|consumables|boards|other), unit, current\_quantity, minimum\_quantity, 

reorder\_quantity, preferred\_supplier\_id, 

last\_purchase\_price, status ENUM (ok|low|critical|zero), is\_project\_specific BOOLEAN, 

\[universal audit fields\] 

\-- stock\_movements \[IMMUTABLE — append only\] 

id, stock\_item\_id, org\_id, branch\_id, 

movement\_type ENUM (in|out|adjustment), 

quantity, quantity\_before, quantity\_after, 

\-- links to origin: 

project\_id, production\_job\_id, 

purchase\_order\_id, po\_line\_item\_id, 

recorded\_by, notes, recorded\_at 

\-- stocktakes 

id, org\_id, branch\_id, conducted\_by, 

started\_at, completed\_at, notes 

\-- stocktake\_items 

id, stocktake\_id, stock\_item\_id, org\_id, 

system\_quantity, counted\_quantity, variance, notes **Auto-trigger Business Logic**

Confidential — Development Team Only Page 43   
JIOS — THE TECHNICAL DOCUMENT 

EDGE FUNCTION AUTO-TRIGGERS 

\-- When stock falls below minimum\_quantity: 

\-- Auto-create requirement (source=inventory\_alert) 

\-- Notify Justin \+ P23 holders at Level 2 

\-- When stock reaches zero: 

\-- Same but urgency=urgent, Level 3 notification 

\-- When material\_request approved (David D21, toggle=ON): 

\-- Auto-create requirement (source=staff\_raised) 

\-- When SP13 missing material submitted (Sipho): 

\-- Auto-create requirement (source=staff\_raised, urgency=urgent) 

\-- When po\_line\_items marked received: 

\-- If linked stock\_item: create stock\_movement type=in 

\-- Update stock\_items.current\_quantity 

\-- Recalculate stock\_items.status 

\-- When stock\_movements type=out recorded: 

\-- Deduct from stock\_items.current\_quantity 

\-- Recalculate status, check minimum 

\-- PO number auto-generation: 

\-- 'PO-' || YEAR || '-' || LPAD(nextval('po\_sequence'), 3, '0') 

**Additional Technical Specifications From Build Phase** 

The following technical requirements were identified during the frontend build phase and must be implemented in the backend. 

**Toolbox Acknowledgements Table**

Confidential — Development Team Only Page 44   
JIOS — THE TECHNICAL DOCUMENT 

TOOLBOX ACKNOWLEDGEMENTS — IMMUTABLE PER-WORKER RECORDS 

\-- toolbox\_acknowledgements \[IMMUTABLE\] 

\-- Each worker acknowledges on their own device. 

\-- One row per worker per talk — legally strongest approach. CREATE TABLE toolbox\_acknowledgements ( 

 id UUID PRIMARY KEY DEFAULT gen\_random\_uuid(),  talk\_id UUID NOT NULL REFERENCES toolbox\_talks(id),  user\_id UUID NOT NULL REFERENCES users(id), 

 org\_id UUID NOT NULL REFERENCES organisations(id),  acknowledged\_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),  device\_id TEXT, 

 UNIQUE(talk\_id, user\_id) 

); 

\-- David sees acknowledgement count in real time: 

\-- SELECT COUNT(\*) FROM toolbox\_acknowledgements WHERE talk\_id \= $1 \-- Compared against assigned workers count for that project 

**Attendance Colour Logic — Edge Function Implementation**

Confidential — Development Team Only Page 45   
JIOS — THE TECHNICAL DOCUMENT 

ATTENDANCE COLOUR LOGIC — EDGE FUNCTION 

\-- Attendance colour calculation (run per user per day) 

\-- Returns: green | amber | red | white 

FUNCTION calculate\_attendance\_colour(user\_id, work\_date, org\_id): 

 \-- Check for approved leave or weekend 

 IF is\_weekend(work\_date) OR has\_approved\_leave(user\_id, work\_date):  RETURN "white" 

 \-- Get all attendance events for this user on this date 

 events \= attendance\_events WHERE user\_id AND DATE(recorded\_at) \= work\_date 

 \-- No events \= absent 

 IF events is empty: RETURN "red" 

 clock\_in \= first event WHERE event\_type \= clock\_in 

 clock\_out \= last event WHERE event\_type \= clock\_out 

 scheduled\_start \= get\_scheduled\_start(user\_id, work\_date) 

 \-- Check for any exception conditions 

 late \= clock\_in.recorded\_at \> scheduled\_start \+ 15 minutes  early\_departure \= clock\_out exists AND clock\_out before end of shift  geo\_fail \= any event WHERE geo\_fence\_compliant \= false 

 override \= any event WHERE clock\_in\_method \= manual\_override  no\_clockout \= clock\_out does not exist (inferred) 

 IF late OR early\_departure OR geo\_fail OR override OR no\_clockout:  RETURN "amber" 

 RETURN "green" 

\-- Threshold: 15 minutes. Not configurable in Phase 1\. 

\-- Blue dot: separate flag, not part of colour calculation. \-- site\_transfer event on same day \= blue\_dot \= true 

**Clock-Out Report Check — Edge Function**

Confidential — Development Team Only Page 46   
JIOS — THE TECHNICAL DOCUMENT 

CLOCK-OUT WITHOUT REPORT — NOTIFICATION TRIGGER 

\-- POST /attendance/clock-out 

\-- After recording clock-out event, check daily report status 

IF user.role IN \["supervisor"\] AND has\_permission(P07): 

 report \= daily\_reports WHERE project\_id AND work\_date \= today 

 IF report does not exist OR report.status \= "draft": 

 send\_notification( 

 recipient: Justin, 

 type: "supervisor\_clocked\_out\_no\_report", 

 level: 2, 

 message: "{supervisor\_name} clocked out without submitting 

 today report for {project\_name}" 

 ) 

\-- This is the davidClockOutConfirm backend trigger. 

\-- The screen is advisory — clock-out proceeds regardless. 

\-- Justin notification fires only if report not submitted. 

**Updated Sprint Timeline — New Module Sprints** 

The 16-sprint timeline remains. The three new modules are distributed across existing sprints as follows:

| Sprint  | Theme  | New Module Work Added |
| :---- | ----- | :---- |
| **Sprint 2**  | **Projects and Templates**  | Add drawing management tables to initial migration. Set up  drawing\_revisions and drawing\_assignments. |
| **Sprint 4**  | **Task Management**  | Connect drawing\_issues (SP12) to Drawing Manager queue. Add drawing revision awareness to task completion flow. |
| **Sprint 5**  | **Factory Production**  | Build Drawing Manager app (DM01-DM15). Connect SP08 and SP09 drawing tabs to drawing\_revisions table. |
| **Sprint 7**  | **Chat and AI**  | Add procurement tables (suppliers, requirements, purchase\_orders, po\_line\_items). Build PC01-PC12. |
| **Sprint 9**  | **Justin Part 2**  | Add inventory tables (stock\_items, stock\_movements). Build IN01-IN07 and SP-STOCK. |
| **Sprint 10**  | **Reports and Templates**  | Connect D21 material requests and SP13 missing materials to requirements pool auto-triggers. |
| **Sprint 11**  | **Permissions**  | Add P22, P23, P23S, P24 to permission system. Add Drawing Manager role to user creation. |

Confidential — Development Team Only Page 47   
JIOS — THE TECHNICAL DOCUMENT 

Document 3 of 3 — The Technical Document. Read together with The Business Document and The Product Document for full project context. 

Development questions: Rachit Tomar — \+91 92175 46565 — Treint.

Confidential — Development Team Only Page 48 