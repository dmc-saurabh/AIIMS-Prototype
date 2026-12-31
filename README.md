# AIIMS Rishikesh research portal: clickable prototype

Module 1, Student Thesis Management, and Module 2, Faculty Research (R-MID). Static HTML, CSS and JavaScript only, so it runs on GitHub Pages or by opening `index.html` through any static server. All data is sample data kept in the browser (localStorage).

| Path | What it is |
|---|---|
| `index.html` | Landing page with links to both apps |
| `student/` | Student portal (registration, submission, review answers, reports, final thesis, certificate) |
| `student-admin/` | Student admin (Dean Academics): student lists, protocol deadlines, extension requests, add student and bulk upload. One HTML page per section, opened from the student sign-in page |
| `research-admin/` | Research admin: inbox, under review, reviewed protocols, post presentation, final protocol, IEC certificate |
| `reviewer/` | Reviewer: pending review, reviewed protocols, total assigned, Yes/No review checklist |
| `admin/` | Staff console for both modules (switch between them in the sidebar) |
| `verify/?c=R4PX-7KQM` | Public certificate verification for project and thesis certificates |
| `student/#verify/K7Q2-M9XD` | Thesis certificate verification inside the student portal |

Both apps use the same storage key, so a step taken in one shows up in the other (open them in two tabs).

## Demo logins

Staff: password `admin123`, one-time code `246810`.

**Testing mode (on by default):** one-time codes are skipped everywhere: staff two-step sign-in, staff and student password reset codes, and the student email verification code. Turn it off with the "Testing mode: skip one-time codes" switch on the staff sign-in page, the student sign-in page, or Settings → Security. The switch is shared by both portals in the same browser.

| Role | Email |
|---|---|
| Research Cell Administrator | researchcell@aiims.example |
| RRB Administrator | rrb@aiims.example |
| Dean Research (read only) | dean.research@aiims.example |
| Head of Department (own department) | hod.medicine@aiims.example |
| Faculty: guide and PI (Dr. Meera Nair) | guide@aiims.example |
| Co-investigator | coi@aiims.example |
| Faculty Review Committee member (chair) | frc@aiims.example |
| Finance and grants officer | finance@aiims.example |
| Research support desk | support@aiims.example |
| Committee Reviewer (Committee B) | reviewer@aiims.example |
| IEC Coordinator | iec@aiims.example |
| System Administrator | sysadmin@aiims.example |

Every committee member and guide also has a login, for example `priya.sethi@aiims.example`.

Student: `student@hospital.example` / `student123`. Every student, including newly invited ones, can sign in with the common testing password `student123`. Student admin, same sign-in page: `admin@hospital.example` / `admin123`. Password reset code `112233`.

Also on the student sign-in page: Research admin `researcher@hospital.example` / `admin123`, and one reviewer account per committee member, password `review123`: `priya.sethi`, `vikram.rao`, `nisha.kapoor`, `farhan.ali`, `sunita.iyer`, `manoj.pillai`, `rekha.bose`, `anil.gupta`, `tara.singh`, all `@hospital.example`.

### Protocol flow

1. Student admin adds the student. The student signs in, completes the registration and submits the protocol.
2. Student admin assigns the protocol to the Research admin, who finds it in the Inbox and assigns one or more reviewers.
3. Each reviewer fills in the checklist (Yes or No, a comment for every No, a final remark).
4. Research admin finds the result under Under review and schedules the presentation, or asks the student for changes.
5. After the presentation, Research admin records the outcome, checks the final protocol and records the RRB and IEC approvals.

## Sending real emails

The portals send real emails when they run through the small local server:

1. Install Node.js 20.12 or later and run `npm install` once.
2. Copy `.env.example` to `.env` and fill in the mail account (for Gmail, an app password). `.env` is ignored by Git; never commit it.
3. Run `npm start` and open `http://localhost:3000`.

- Every email a portal writes to its outbox is sent to that person. Sample addresses ending in `.example` cannot receive mail, so theirs go to `ADMIN_EMAIL`.
- An action that has no email of its own (for example, a deleted student) is reported to `ADMIN_EMAIL`. Sign-ins, sign-outs and views are not reported.
- At most 100 emails are sent in 10 minutes. Data in the browser is kept per address, so `localhost:3000` starts with fresh sample data.
- On GitHub Pages, emails go through a Google Apps Script instead. Follow the steps in `server/google-apps-script.gs`, then enter its URL and key under Student admin → Email setup. They are kept in that browser only, because the site is public; never commit the key. After a change to the script, paste it again and choose Deploy → Manage deployments → Edit → New version.
- The local server has no sign-in and only listens on your own computer; add authentication before hosting it.

## Staff console features

- **Student enrolment**: enrol students one by one or from Excel (enrolment number, name, email, mobile, department, batch). Each student gets an invitation email with a temporary password, valid 14 days. The enrolment page shows all, active and inactive students; resend an invitation from Edit. The student signs in to the student portal with that email and the temporary password and lands straight on the dashboard, where an "Initial account setup" card asks them to change the temporary password and complete their profile (mobile, date of birth, gender, medical council registration, address, emergency contact). Both can be changed any time later under My profile.
- **Role-based dashboards**: each role opens its own dashboard in both modules (Research Cell office, RRB, Dean/Director, HOD, faculty guide/PI, reviewer, IEC, finance, support desk, system admin). Pick the view for any role under Roles and permissions → Dashboard view; a new role left on Automatic gets one from its permissions and scope.
- **Live sync with the student portal**: open `student/` and `admin/` in two tabs of the same browser. Whatever one side saves appears in the other at once, without reloading, and a form being filled in keeps its values when the other side saves.
- Role-based access with **dynamic roles**: create, duplicate and delete roles; set permissions per area and action (view, create, edit, verify, review, approve, export, archive, administer), data scope (all, department, assigned students, assigned committee) and two-step sign-in.
- Users and access: create, edit, deactivate, reset password and two-step, "view as" another user. Student accounts.
- Full workflow: committee assignment (single and bulk), conflict-of-interest declarations, version-linked checklists, comments and decisions, presentation scheduling and outcome, revised protocol check with countdown and extensions, RRB and IEC approvals, guide approval of progress reports, hard-copy receipt with countdown, IEC approval of completion, certificate with QR code, revoke and archive.
- Reviewer identities hidden from anyone without the "see reviewer identities" permission.
- Master data: departments, faculty, Committees A/B/C (and more), checklist, email templates with live preview, Dean's list, venues and comment sections.
- Bulk Excel import (Dean's list, faculty, staff users) with column mapping, validation report, duplicate detection, error report and history.
- Emails outbox, one-way messages, reminder engine (reviewer days 4, 6, 7; student idle 15 days; hard-copy alerts; reports; presentations).
- Dashboards with drill-down, action queue, reports, audit log, Excel and PDF export, backup and restore.

"Demo only" boxes on a thesis record move the student's own steps forward, so every record can reach the certificate from the staff console alone.

## Module 2: Faculty Research (R-MID)

- Every project shows three separate statuses: **workflow status** (Initiated, Under Review, Presentation, Approved, Ongoing, Completed), **research stage** (12 stages from Idea to Closed) and **RAG status**.
- Project register with the permanent ID `AIIMS-R/RES/YYYY/####`, filters by department, status, stage, RAG, type, agency, category and date, Excel and PDF export.
- Guided submission in five steps: details, team, five digital forms, documents, review and submit. Drafts are saved at each step. Co-investigators sign with their own account; the PI can name one as delegate for updates, otherwise co-investigators are read-only.
- Faculty Review Committee: member assignment (project team excluded), conflict of interest first, version-linked checklist and comments, decisions (approve, revise, presentation), presentation scheduling and outcome, revised versions with the PI's response.
- Research stages move when an approval is recorded, when the Research Cell validates a quarterly update, or by a Research Cell move with a reason. After approval, ethics, sanction and registration can be recorded in any order.
- Monitoring: the Research Cell sets RAG (Green, Amber, Red) when it validates an update; completed projects are Grey. Separately, the portal flags a project **At risk** for an overdue milestone or no update for 60 days. Limits, and the HOD step, are set under Monitoring rules. Interventions carry owner, reason, corrective action, due date, escalation and closure note.
- Action-required queue with project ID, PI, department, issue, priority, responsible person, due date, current action and status.
- Milestones with delay days, reasons, corrective actions, history and verification. Quarterly updates: PI submits, HOD verifies, Research Cell validates or returns.
- Ethics approvals, renewals and amendments (IEC and IAEC), CTRI or PROSPERO registration, recruitment and data-collection progress.
- Funding: sanction with budget heads and instalments, releases, expenditure and commitments by head, unspent and yet-to-be-released amounts, utilisation, UC/SE submission and acceptance.
- Publications (journal, status, DOI, indexing) and IPR (patents, designs, innovation) with verification. Research support desk (Open, In progress, Closed): the Research Cell assigns each request to support staff.
- Closure: PI request, HOD verification, Research Cell closure and a completion certificate with a QR code checked on `verify/`.
- Research dashboard that adapts to the role and scope (Director/Dean, Research Cell, HOD, PI, committee), research reports and the quarterly institutional report (PDF).
- R-MID data migration: upload, column mapping, validation, trial run (nothing saved), final migration, reconciliation report and sign-off.
- Reminders for quarterly updates, ethics renewals, UC/SE, overdue milestones and pending HOD verifications go through the same reminder engine as Module 1.

"Prototype demo" boxes on a project act for the PI, HOD or committee members, so every project can be taken to closure from the staff console.

## Deploy on GitHub Pages

Push to GitHub, then Settings → Pages → deploy from the `main` branch, root folder. `.nojekyll` is included.

## Code layout

```
assets/css/admin.css        theme and components
server/server.js            local web server that sends the emails
assets/js/mail-template.js  design of the emails
assets/js/mailer.js         hands new outbox emails to the server
assets/js/core.js           helpers, state, permissions, export
assets/js/data.js           sample data, default roles and users
assets/js/workflow.js       every workflow transition, action queue, reminders
assets/js/ui.js             shell, router, sign-in with MFA, modals, tables, search
assets/js/pages/*.js        one file per area of the console (Module 1 and shared pages)
assets/js/research/app.js   Research admin and reviewer dashboards
assets/js/m2/data2.js       Module 2 master data, forms, roles and sample projects
assets/js/m2/engine2.js     lifecycle, RAG rules, action queue, funding, transitions, reminders
assets/js/m2/pages-*.js     Module 2 pages (projects, working lists, reports, migration)
assets/js/m2/dash2.js       Module 2 role dashboards
assets/js/m2/shell2.js      Module 2 menu, user menu and collapsible sidebar (Module 2 only)
assets/css/m2.css           Module 2 look, applied only while Module 2 is open
verify/index.html           public certificate verification
```
