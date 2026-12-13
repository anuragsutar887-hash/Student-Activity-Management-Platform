# IT VERTEX • IT Pulse — Student Activity Management Platform

> **Department of Information Technology**  
> *Student Activity & Achievement Platform*  
> **TRACK • VERIFY • GROW**

🌐 **Live URL:** [https://itvertex.vercel.app](https://itvertex.vercel.app)

---

## 📁 Repository Structure

```text
student-activity-mangement-main/
├── docs/                                      # Project documentation & printable summary
│   ├── PROJECT_SUMMARY.md
│   └── PROJECT_SUMMARY.html
├── supabase/                                  # PostgreSQL schema & authorization migrations
│   ├── schema.sql
│   └── migration_v2_staff_authorization.sql
├── frontend/                                  # React 19 + Vite 8 + Tailwind CSS v4 app
│   ├── public/                                # Static icon & hosted summary docs
│   ├── src/
│   │   ├── assets/                            # Brand emblem image
│   │   ├── components/
│   │   │   ├── ui/                            # Reusable UI primitives (Button, Card, Modal, etc.)
│   │   │   ├── layout/                        # Header & ITPulseLogo
│   │   │   └── activities/                    # ActivityBrowser, ActivityTable, CertificateModal, etc.
│   │   ├── context/                           # Auth & Theme providers
│   │   ├── data/                              # Seed categories & departments
│   │   ├── hooks/                             # Custom React hooks
│   │   ├── layouts/                           # Student, Staff & Admin layouts
│   │   ├── lib/                               # Supabase client
│   │   ├── pages/                             # Landing, Login, Student, Staff & Admin portals
│   │   └── services/                          # Auth, activity, student, academic & report services
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── eslint.config.js
│   └── vercel.json
├── package.json                               # Root npm scripts
├── vercel.json                                # Vercel build & SPA rewrite config
└── README.md
```

---

## 🚀 Getting Started

### 1. Run Locally

```bash
# Install frontend dependencies
npm --prefix frontend install

# Start development server (http://localhost:5173)
npm run dev
```

### 2. Production Build & Preview

```bash
npm run build
npm run preview
```

---

## 👥 Portals & Access

| Portal | Route | Access Method |
| :--- | :--- | :--- |
| **Splash Screen** | `/` | Animated loading screen |
| **Login** | `/login` | Role switcher (Student, Staff, Admin) |
| **Student** | `/student/dashboard` | Search student name/Roll No (`C01`–`C68`) + PRN + Password |
| **Staff** | `/staff/dashboard` | `faculty@itpulse.edu` / `staff@itpulse.edu` |
| **Admin** | `/admin/dashboard` | `admin@itpulse.edu` |
