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

## 👥 Trial Accounts

| Role | Name | Identifier / Email | Password | Batch |
| :--- | :--- | :--- | :--- | :--- |
| **Student 1** | Anurag Sutar | PRN: `112103060` (Roll `C60`, `student@itvertex.edu`) | `Student@2026` | 2026-27 SY IT (Div C) |
| **Student 2** | Priya Sharma | PRN: `112103061` (Roll `C61`, `student2@itvertex.edu`) | `Student2@2026` | 2026-27 SY IT (Div C) |
| **Student 3** | Rohan Patil | PRN: `112103062` (Roll `C62`, `student3@itvertex.edu`) | `Student3@2026` | 2026-27 SY IT (Div C) |
| **Student 4** | Sneha Kulkarni | PRN: `112103063` (Roll `C63`, `student4@itvertex.edu`) | `Student4@2026` | 2026-27 TY IT |
| **Staff 1** | Dr. P. K. Deshmukh | `staff@itvertex.edu` | `Staff@2026` | 2026-27 SY IT (Div C) |
| **Staff 2** | Prof. Neha Joshi | `staff2@itvertex.edu` | `Staff2@2026` | 2026-27 TY IT |
| **Admin** | System Administrator | `admin@itvertex.edu` | `Admin@2026` | All Batches |

---

## 🔐 Role Authorities & Certificate Visibility
- **Certificate Visibility Rule:** Certificates are strictly hidden from everyone until approved (`Verified`) by the designated approving authority (Batch Staff for student submissions; Admin for staff submissions).
- **Staff Authorities:** Approve/reject student certificates against verification criteria, ban/unban/delete/add students in their assigned batch, and submit certificates for Admin approval.
- **Admin Authorities:** Allot staff to batches and switch batch access between staff members, directly delete any certificate or student, and approve/reject staff-submitted certificates.
