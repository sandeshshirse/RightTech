# Right Tech Solutions — Admin Portal

> Private business management portal for **Right Tech Solutions**, a 3D automobile design company providing CAD services using CATIA V5 and AutoCAD.

🌐 **Live at:** [right-tech-solutions.web.app](https://right-tech-solutions.web.app)

---

## About the Company

**Right Tech Solutions** is a design services company founded by **Dnyanoba Shirse**, providing 3D CAD designs to the automobile industry.

### Services
- Die Design
- Punch Design
- Assembly Modelling
- Fixtures & Jig Design
- Surface & Solid Modelling

### Tools Used
- **CATIA V5** — Primary 3D design tool
- **AutoCAD** — 2D drafting and documentation

---

## About This Portal

A full-stack private admin web portal to manage business operations including documentation tracking, financial analytics, and data backup.

### Features

#### 📁 Documentation Management
- Add and manage **Customer companies**, **Manufacturer companies**, and **Retainer clients**
- Full **5-stage order tracking** per customer order (Enquiry → Quotation → PO → Sale Report → GST Report)
- Additional **5-stage manufacturer tracking** per Type 1 order
- File uploads (screenshots & PDFs) per stage
- Date tracking (start & end) per stage
- Progress indicator per order

#### 📊 Analytics & Finance
- Revenue vs Profit charts (monthly & yearly)
- Company-wise revenue breakdown
- Full **GST calculation with Input Tax Credit (ITC)**
  - Output GST collected from customers
  - Input GST paid to manufacturers
  - Input GST on material purchases
  - Net GST payable to government
- Net profit per order (with zero/loss order highlighting)
- Manufacturer payment tracking
- Retainer monthly billing entries

#### 💾 Export & Backup
- **Excel Export** — 5 sheets: Cover, Orders Summary, Stage Timeline, GST Breakdown, Company Summary
- **ZIP Download** — All uploaded files organized in nested folders by company → order → stage
- **Order Summary PDF** — Single page PDF per order with all details, dates, financials
- Filters for all exports — by company, type, and time period

#### 🔔 Reminders
- Task reminders with due dates
- Link reminders to specific companies and stages
- Overdue alerts

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React + Vite |
| Styling | Tailwind CSS |
| Authentication | Firebase Auth (Google Sign-In) |
| Database | Supabase (PostgreSQL) |
| File Storage | Supabase Storage |
| Charts | Recharts |
| PDF Generation | jsPDF |
| Excel Export | SheetJS (xlsx) |
| ZIP Download | JSZip |
| Hosting | Firebase Hosting |

---

## Business Logic

### Company Types
| Type | Role | Description |
|------|------|-------------|
| Customer | Company A | Gives enquiry, receives quotation & GST report |
| Manufacturer | Company B | Receives PO, delivers sale report |
| Retainer | Direct | Fixed monthly billing, no middleman |

### Type 1 Order Flow (With Manufacturer)
```
Customer → Enquiry → You
You → Quotation → Customer
Customer → PO → You
You → Enquiry → Manufacturer
Manufacturer → Quotation → You
You → PO → Manufacturer
Manufacturer → Sale Report → You
You → Sale Report → Customer
Customer → Payment + GST → You
You → Payment + GST → Manufacturer
Net GST to Government = Output GST - Input GST
```

### GST Calculation (18%)
```
Output GST  = Customer Amount × 18%
Input GST   = Manufacturer Amount × 18% + Material GST
Net to Govt = Output GST - Input GST
Net Profit  = Customer Amount - Manufacturer Amount - Material Cost - Net GST
```

---

## Setup (For Reference)

### Prerequisites
- Node.js 18+
- Firebase account
- Supabase account

### Environment Variables
Create a `.env` file in the root:
```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_SUPABASE_URL=
VITE_SUPABASE_KEY=
VITE_ALLOWED_EMAIL=
```

### Install & Run
```bash
npm install
npm run dev
```

### Deploy
```bash
npm run build
firebase deploy
```

---

## Access

This portal is **private** — only the authorized Google account can log in. All data is secured behind Firebase Authentication.

---

*© 2025 Right Tech Solutions. Founded by Dnyanoba Shirse.*