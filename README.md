# Campus Care — Smart Campus Observation & Complaint Management System

**Institution:** JAIN (Deemed-to-be University)  
**Department:** Faculty of Engineering and Technology  
**Course:** B.Tech – Computer Science and Engineering (CTIS)  
**Academic Year:** 2026–27

---

## Project Overview
Campus Care is a full-stack web application built with **React**, **TypeScript**, **Tailwind CSS**, and **Node.js / Express** that enables college students to browse documented campus observations, report facility or IT problems with optional image evidence, and track complaint resolution status in real time. Campus administrators can log in to a separate dashboard to review all submitted complaints, update complaint statuses (`Submitted`, `Under Review`, `In Progress`, `Resolved`), respond to students, and manage campus observations.

> **Demonstration Notice:** This project uses a local demonstration authentication system and stores records locally in `data/campus-care-db.json`. Complaints are not transmitted to official university administrators.

---

## Demo Credentials

### Student Account
- **Student Name:** `Shivashankar` | **USN:** `26BTRCF048` | **Course:** `B.Tech CSE (CTIS)`
- Use the one-click **Shivashankar** quick login in the **Student Portal**, or register a new student account from the **Register New Student** tab.

### Administrator Account
- **Email:** `admin@jainuniversity.ac.in` | **Password:** `admin123`

---

## Local Installation & Execution Instructions

### Prerequisites
- **Node.js** v20+ (v22 recommended)
- **npm** v10+

### Steps
1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start the development server** (runs Express API + Vite frontend on port `3000`)
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

3. **Type-check & build for production**
   ```bash
   npm run lint
   npm run build
   ```

4. **Run the production server**
   ```bash
   NODE_ENV=production npm start
   ```
