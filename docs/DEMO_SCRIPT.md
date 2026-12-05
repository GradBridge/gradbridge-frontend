# Demo script (about 12 minutes)

**Before you start**
1. Backend: `npm run seed` in `gradbridge-api`, then `npm start` (port 3000, `DEV_FIXED_OTP=true`: the code is always **123456**).
2. Frontend: `VITE_USE_MOCK=false VITE_API_URL=http://localhost:3000/api npm run dev` (or `VITE_USE_MOCK=true` for a backend-free demo).
3. Open the app in a desktop window at 1280 px. Keep a second window (or devtools) ready for 768 px and 390 px.
Re-seed before every run: the journey creates a project, a student and a company request.

## Part A: the public site (visitor, 2 min)
- Home: "Real graduation projects, verified by doctors". Type **clinic** in the search box: one result, CareConnect AI, with the *Verified by supervisor* mark. Filters live in the URL.
- Open the project: Problem, Solution, Results, team (names only, never contact details), evidence links. The call to action says *Log in to show interest*.
- Challenges: open challenges from companies, a read-only detail. About: how it works and the contact block.

## The main journey (6 min). Log in with the OTP **123456** each time
1. **Student (Yara, `student2@fci.kfs.edu.eg`)**: *Create a project* "Room Finder", Dr. Dalia as supervisor. Show the team code.
2. **New student** (register with any `@fci.kfs.edu.eg` email): join with the code. Back as Yara: *Team*, accept the request.
3. Yara: *Tasks*, add a task, mark it done with a note. *Weekly report*: send it.
4. **Doctor (`doctor@fci.kfs.edu.eg`)**: *Supervision requests*, accept. (Back in Yara's window) *Final submission*.
5. Doctor: *Defense results*, record the defense (Passed).
6. Yara: *Publish*: the 4-step wizard (information, files, privacy = Public, review and consent), submit.
7. Doctor: *Project reviews*, approve and publish. Visitor window: the project is now found by search.
8. **Company (`company@nilehealth.example`)**: open the project, *I'm interested*, send the request. Say it aloud: the company never sees student contact details; the college relays.
9. Yara: *Opportunities > Company interest*, accept contact. **Admin (`admin@fci.kfs.edu.eg`)**: *Requests*, approve. Company: *Requests* shows **Approved**.

## Doctor participation screen (2 min)
Log in as the doctor: *Assigned Projects > Team 04*. The participation view shows an uneven split (Nour 37%, Omar 25%, Youssef 23%,
Mariam 15%): the doctor sees who is carrying the team. The dashboard orders teams by risk (late first). Mention how progress and
health are computed (done tasks / all tasks; any overdue task means Late).

## Tablet and mobile sets (2 min)
- Tablet (768 px): the sidebar becomes an icon rail with tooltips; card grids become 2 columns.
- Phone (390 px): drawer menu, tables turn into cards, the project page gets a sticky *I'm interested* bar, the wizard shows one step label.
- Open the accessibility button in the top bar: **larger text** and **high contrast** apply instantly on every screen.

## If something goes wrong
- A page shows "Something went wrong": press *Try again*; if the backend is down start it and retry.
- Login says "too many wrong codes": wait 5 minutes or re-seed.
- State looks stale: stop both servers, `npm run seed`, start again.
