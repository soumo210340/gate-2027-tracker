# GATE 2027 CS Study Companion

A local-first, responsive study tracker for the GATE 2027 CS preparation period (Dec 1, 2026–Feb 5, 2027). It uses the syllabus and supplementary planning notes provided with the request.

## One-click Windows launch

Double-click **GATE 2027 Study Tracker.vbs** on your Desktop. It starts the local tracker server invisibly when needed and opens the app in your default browser. Node.js must be installed (it is already available on this computer). The project-folder copy is `Open GATE Tracker.vbs`. The server listens only on this computer at `127.0.0.1:4173`. Keep the project folder in place because the desktop launcher points to it.

## Run

Use a local static web server from this folder (the app fetches `syllabus.json`, so opening `index.html` directly as a `file://` URL may be blocked by the browser):

```powershell
npx serve .
```

Then open the local URL printed by the server. No account, cloud service, paid API, or build step is required. Google Fonts are optional; the browser falls back to system fonts if offline.

## Features

- Today view with a dated next mission, independent checklist items, topic progress, question count and accuracy.
- 67 dated missions, seven progressive milestones, rest-day recovery, focus and low-energy modes.
- Syllabus map for the ten supplied CS sections plus a separate GA planning track. Topic confidence, search/filter and coverage counts.
- Local persistence in browser storage; JSON backup and restore.
- +1/+3/+7 day revision queue; PYQ log with MCQ/MSQ/NAT, timing, difficulty and error categories.
- Mock history, progress analytics, light/dark themes and adjustable study preferences.

## Planning assumptions and limitations

- The exact CS examination date/session was not stated in supplied materials. Exam window: Feb 6–21, 2027; verify the official timetable when published.
- Supplementary research describes 65 questions/100 marks, GA 15 marks and technical CS 85 marks. Topic weight ranges are clearly presented as historical estimates, not guarantees.
- The prompt asks to include General Aptitude, but its detailed official syllabus was not in the pasted CS syllabus. The app keeps GA separate and its two broad groupings should be checked against the official GA syllabus.
- The research calendar included weekday/date mismatches and stopped Jan 30. This app generates a calendar-aligned Dec 1–Feb 5 plan. Weekly subject rotation and the 10-day milestone framework are planning aids; adjust them to your available hours.
- Topic coverage is counted in grouped topic clusters; the detail text retains the listed subtopics. “Complete” requires the learner to check a group.
- Data is stored in this browser's localStorage. Clearing site data removes it unless you export a backup. Keep backups private; they contain your study logs.
- The timer runs while the page is open. Low-energy mode offers the 5/15/5 sequence as guidance; completing the 15-minute minimum records a 25-minute supportive session. It does not schedule operating-system notifications.

## Files

- `index.html` – app shell
- `styles.css` – responsive light/dark interface
- `app.js` – app interactions and storage
- `syllabus.json` – syllabus, missions, blocks and historical estimates
