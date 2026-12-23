# রোল অনুযায়ী ফিচার লিস্ট

প্রতিটা ফিচারের সাথে লেখা আছে:
- **ডাটা** — কোন এন্টিটি লাগবে ([02-data-models.md](02-data-models.md))
- **API** — কোন এন্ডপয়েন্ট লাগবে ([04-api-endpoints.md](04-api-endpoints.md))
- **কোড** — ফ্রন্টএন্ডে কোথায় আছে

> নোট: প্রতিটা পরিবর্তন (তৈরি/এডিট/স্ট্যাটাস বদল) অডিট লগে যায়। ব্যাকএন্ডেও প্রতিটা write অপারেশনে `audit_logs`-এ এন্ট্রি দিতে হবে।

---

## ০. সবার জন্য কমন (Auth)

| ফিচার | বিবরণ | ডাটা | API | কোড |
| --- | --- | --- | --- | --- |
| লগইন | ইমেইল + পাসওয়ার্ড + রোল সিলেক্ট, "remember me"। এখন শুধু ফরম্যাট চেক হয় (ভ্যালিড ইমেইল, পাসওয়ার্ড ≥ ৬ অক্ষর) — আসল যাচাই হয় না। ব্যাকএন্ডে রোল ইউজার রেকর্ড থেকে আসবে, লগইন ফর্ম থেকে না | `users` | `POST /auth/login` | `features/auth/LoginScreen.tsx` |
| লগইনের পর রোল অনুযায়ী ভিউ | Admin/Office → CRM, বাকিরা → নিজের পোর্টাল | `users.role` | `GET /auth/me` | `App.tsx` |
| ডেমো অ্যাকাউন্ট | লগইন পেজে ডেমো অ্যাকাউন্টের বাটন — **প্রোডাকশনে বাদ দিতে হবে** | — | — | `features/auth/demoAccounts.tsx` |
| লগআউট | — | — | `POST /auth/logout` | — |

---

## ১. অ্যাডমিন / ম্যানেজমেন্ট (`Admin / Management`)

সব ফিচার পায়। নিচের **[শুধু অ্যাডমিন]** চিহ্ন দেওয়া জিনিসগুলো অন্য কেউ পায় না।

### ১.১ ড্যাশবোর্ড ও জব পাইপলাইন

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| KPI কার্ড | অ্যাক্টিভ জব সংখ্যা (স্টেজ ≠ "Completed / Paid"), ওপেন এস্টিমেটের মোট (স্টেজ "Estimate Sent" বা "Insurance Approval Pending"), মোট কালেক্টেড পেমেন্ট, সাইন বাকি থাকা ডকুমেন্ট, সাবকন্ট্রাক্টরের বকেয়া | `jobs`, `documents` | `GET /dashboard/metrics` |
| কানবান বোর্ড | স্টেজ অনুযায়ী কলাম, কার্ড ড্র্যাগ করে স্টেজ বদল | `jobs`, `pipeline_stages` | `GET /jobs`, `PATCH /jobs/:id/stage` |
| টেবিল ভিউ | সব জব টেবিলে, "Select all" বাল্ক সিলেক্ট | `jobs` | `GET /jobs` |
| ক্যালেন্ডার ভিউ | শিডিউল তারিখ অনুযায়ী জব | `jobs` | `GET /jobs?from=&to=` |
| সার্চ ও ফিল্টার | জব আইডি, ক্লায়েন্ট, ঠিকানা, ক্লেইম নম্বর দিয়ে সার্চ; ফিল্টার: স্টেজ, জব টাইপ, ইন্স্যুরেন্স কোম্পানি, পেমেন্ট অবস্থা (Paid / Partial / Pending — `paid` বনাম `estimate` থেকে হিসাব), সাবকন্ট্রাক্টর, প্রায়োরিটি | `jobs` | `GET /jobs?q=&stage=&type=&carrier=&payment=&subcontractorId=&priority=` |
| নতুন জব তৈরি | ক্লায়েন্ট ও প্রপার্টি ("Use an existing client" দিয়ে আগের ক্লায়েন্টের তথ্য বসানো যায়, নতুন নাম দিলে নতুন ক্লায়েন্ট তৈরি হয়), জব টাইপ, প্রায়োরিটি, শুরুর স্টেজ, ইন্স্যুরেন্স কোম্পানি, ক্লেইম নম্বর, স্কোপ, এস্টিমেট অ্যামাউন্ট, শুরুর তারিখ, প্রজেক্ট ম্যানেজার, টেকনিশিয়ান, সাবকন্ট্রাক্টর | `jobs`, `clients` | `POST /jobs`, `POST /clients` |
| Excel এক্সপোর্ট | ফিল্টার করা জবগুলো Excel-এ | `jobs` | `GET /jobs/export.xlsx?...` |
| ম্যানেজমেন্ট রিপোর্ট | "Management Job Summary" — প্রিন্ট / PDF | `jobs` | `GET /reports/job-summary.pdf` |

কোড: `features/dashboard/`, `features/jobs/JobKanban.tsx`, `JobTable.tsx`, `JobCalendarView.tsx`, `NewJobModal.tsx`, `features/reports/ReportPreview.tsx`

### ১.২ জব ডিটেইলস (ফুল পেজ + সাইড ড্রয়ার)

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| ওভারভিউ | ক্লায়েন্ট, ঠিকানা, ক্লেইম ও ফাইন্যান্স সামারি, এস্টিমেট সামারি, ইন্স্যুরেন্স/অ্যাডজাস্টার তথ্য | `jobs`, `clients`, `estimates` | `GET /jobs/:id` |
| এডিট / কমপ্লিট | ডিটেইলস এডিট, "Mark completed", জব লিংক কপি, জব সামারি প্রিন্ট | `jobs` | `PATCH /jobs/:id` |
| ইকুইপমেন্ট | নাম, পরিমাণ, কত দিন ব্যবহার, দৈনিক খরচ | `job_equipment` | `PUT /jobs/:id/resources` |
| ম্যাটেরিয়াল | ক্যাটাগরি, সাব-ক্যাটাগরি, পরিমাণ, ইউনিট, ইউনিট খরচ | `job_materials` | ঐ |
| ভেহিকেল | নাম, দিন, দৈনিক খরচ | `job_vehicles` | ঐ |
| **রিসিট ও খরচ [শুধু অ্যাডমিন]** | রিসিট (ছবি/PDF) আপলোড → লাইন আইটেম বের হয় (দোকান, আইটেম, পরিমাণ, দাম, পেইড/বাকি) → রিভিউ করে সেভ। জবের মোট খরচে যোগ হয় | `receipts`, `receipt_lines` | `POST /jobs/:id/receipts`, `PATCH /receipts/:id` |
| মোট রিসোর্স খরচ | ইকুইপমেন্ট + ম্যাটেরিয়াল + ভেহিকেল (+ রিসিট, শুধু অ্যাডমিনের ক্ষেত্রে) | হিসাব করা | `GET /jobs/:id/resources` |
| সাবকন্ট্রাক্টর ট্যাব | এই জবের সাবকন্ট্রাক্টর, পেমেন্ট অবস্থা, বকেয়া (কেনাকাটার খরচ এখানে **না** — সেটা আলাদা সাবকন্ট্রাক্টর স্প্রেডশিটে) | `subcontractors` | `GET /jobs/:id/subcontractors` |
| ফটো ও ডকুমেন্ট ট্যাব | এই জবের ছবি আর ডকুমেন্ট | `photos`, `documents` | `GET /photos?jobId=`, `GET /documents?jobId=` |
| অ্যাক্টিভিটি লগ | এই জবের সব অডিট এন্ট্রি | `audit_logs` | `GET /audit-logs?record=jobId` |

কোড: `features/jobs/JobDetailsPage.tsx`, `JobDrawer.tsx`, `features/resources/`

### ১.২.১ ড্রাই লগ (Daily Drying Log) — জবের পেজে "Dry Log" ট্যাব

পানির ক্ষতির পর প্রতিদিন কোন রুম কতটা শুকাল তার রেকর্ড; শেষে ইন্স্যুরেন্সের জন্য রিপোর্ট। **একটা জবে একটাই ড্রাই লগ** — সব ফ্লোর, সব রুম, সব দিন এক লগে।

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| শুরু করা | যে জবে লগ নেই সেখানে "Start Dry Log" → জব থেকে ক্লায়েন্টের তথ্য অটো-ফিল | `dry_logs` | `POST /jobs/:id/dry-log` |
| ক্লায়েন্টের তথ্য | Insured Name, Claim #, Home Phone, Policy #, Property Address, Lead Technician, Mitigation Start/End Date, **Drying Goal রেঞ্জ** (যেমন 10% – 14% WME) — সব এডিট করা যায় | `dry_logs` | `PATCH /dry-logs/:id` |
| লেভেল ও রুম | "Add Level" (পরের অব্যবহৃত নাম সাজেস্ট করে: Basement → 1st Floor…), প্রতিটা লেভেলে "Add Room" — **সীমাহীন**। নাম এডিট, ডিলিট (কনফার্ম সহ)। রুম খোলা/বন্ধ করা যায় | `dry_log_levels`, `dry_log_rooms` | `POST/PATCH/DELETE .../levels`, `.../rooms` |
| Equipment Installed | প্রতিটা রুমে, যেমন "1 LGR Dehumidifier, 2 Air Movers" | `dry_log_rooms.equipment` | ঐ |
| পরিবেশের টেবিল (প্রতি রুমে) | Date, Outside Temp (°F), Outside RH (%), Inside Temp (°F), Inside RH (%), Inside GPP, Dehumidifier Status (লিস্ট বা নিজে লেখা)। "Add Row" — সীমাহীন; নতুন সারিতে পরের দিনের তারিখ বসে | `dry_log_environment_readings` | `.../environment` CRUD |
| আর্দ্রতার টেবিল (প্রতি রুমে) | Date, Material / Surface, Moisture (% WME), Drying Status। **Drying Status টেকনিশিয়ান দেয়** — লিস্ট থেকে (High Moisture Detected, Active Drying, Progressing, Near Goal, Drying Goal Met, Target Achieved (Dry)) অথবা "Other" বেছে নিজে লেখে। লক্ষ্যের চেয়ে বেশি ভেজা হলে মান কমলা, লক্ষ্যে পৌঁছালে সবুজ | `dry_log_moisture_readings` | `.../moisture` CRUD |
| অটো-সেভ | প্রতিটা পরিবর্তন নিজে থেকে সেভ ("All changes saved · সময় · কে")। এখন ব্রাউজারে (localStorage) — রিলোডেও থাকে | — | (ব্যাকএন্ডে প্রতিটা পরিবর্তন API-তে) |
| ভার্সন হিস্ট্রি | "Save version" বা রিপোর্ট তৈরি করলে ভার্সন সেভ হয় (কোনো পরিবর্তন না থাকলে নতুন ভার্সন হয় না)। History-তে প্রতিটা ভার্সনের রিপোর্ট দেখা ও Restore (রিস্টোরের আগে বর্তমানটাও হিস্ট্রিতে থাকে) | `dry_log_versions` | `GET/POST /dry-logs/:id/versions`, `POST .../restore` |
| 📄 Generate Dry Log Report | নমুনার মতো রিপোর্ট: হেডার (GOLDEN TOUCH RESTORATION — DAILY DRYING LOGS, লোগোর জায়গা), ক্লায়েন্টের তথ্য, তারপর লেভেল অনুযায়ী ("BASEMENT — INDIVIDUAL ROOM DRY LOGS") প্রতিটা রুম: Equipment + **রুমের নিজের দুটো টেবিল** (লেআউট A) | — | — |
| Export to PDF | আসল PDF (US Letter), প্রতি পাতায় ফুটার ও পাতা নম্বর, একটা রুমের টেবিল পাতা ভেঙে যায় না | — | (ব্রাউজারে) |
| Export to Word | আসল `.docx` | — | (ব্রাউজারে) |
| Print Report | শুধু রিপোর্ট প্রিন্ট হয়, অ্যাপের বাকি অংশ না | — | — |
| Email Report | To (অ্যাডজাস্টারের ইমেইল অটো-ফিল), Subject, Message → রিপোর্টের PDF attach করে পাঠানো হয় | — | `POST /dry-logs/:job/email` |

কোড: `features/dry-log/`, `lib/dryLog.ts`, `lib/dryLogReport.ts`, `lib/dryLogExport.ts`, `constants/dryLog.ts`, `data/dryLogs.ts` (ডেমো: GTR-1037, ক্লায়েন্টের নমুনা রিপোর্টের ৩ ফ্লোর, ১৬ রুম, ৬ দিন)

### ১.৩ ক্লায়েন্ট ও ক্লেইম

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| ক্লায়েন্ট ডিরেক্টরি | লিস্ট, সার্চ, ফিল্টার, পেজিনেশন; স্ট্যাট: মোট ক্লায়েন্ট, ওপেন ক্লেইম, এই সপ্তাহের অ্যাক্টিভিটি | `clients` | `GET /clients` |
| ক্লায়েন্ট প্রোফাইল | ব্যক্তিগত তথ্য, ইন্স্যুরেন্স (কোম্পানি, পলিসি, ক্লেইম, ডিডাক্টিবল, কভারেজ), অ্যাডজাস্টার (নাম, ফোন, ইমেইল), নোট, টাইমলাইন | `clients` | `GET /clients/:id` |
| ক্লায়েন্ট তৈরি / এডিট | উপরের সব ফিল্ড | `clients` | `POST /clients`, `PATCH /clients/:id` |

কোড: `features/clients/`

### ১.৪ এস্টিমেট ও বিলিং

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| এস্টিমেট রেজিস্টার | সব এস্টিমেট, স্ট্যাটাস ব্যাজ সহ | `estimates` | `GET /estimates` |
| এস্টিমেট এডিটর | লিংকড জব, ক্লায়েন্ট, তারিখ, লাইন আইটেম, পেমেন্ট স্ট্যাটাস, কালেক্টেড অ্যামাউন্ট; "Save Draft" | `estimates`, `estimate_line_items` | `POST /estimates`, `PATCH /estimates/:id` |
| প্রিভিউ | প্রিন্টযোগ্য "Restoration estimate" | `estimates` | `GET /estimates/:id/pdf` |
| সেন্ড | রিসিপিয়েন্ট, সাবজেক্ট, মেসেজ → ইমেইলে পাঠানো (মেসেজ, স্কোপ, লাইন আইটেম, মোট) | `estimates` | `POST /estimates/:id/send` |

স্ট্যাটাস: `Draft` → `Sent to Client/Insurance` → `Pending Payment` → `Partially Paid` / `Paid in Full`

কোড: `features/estimates/`

### ১.৫ সাবকন্ট্রাক্টর

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| ডিরেক্টরি | নাম, ট্রেড, ফোন, ইমেইল, স্ট্যাটাস, অ্যাসাইন করা জব | `subcontractors` | `GET /subcontractors` |
| ৩-ধাপের পেমেন্ট ক্যালকুলেটর | চুক্তির মোট টাকা; Upfront / Progress / Completion ধাপ (ডিফল্ট 33.3% / 33.3% / 33.4%); প্রতি ধাপে পেইড কিনা, তারিখ, নোট; মোট পেইড ও বাকি | `subcontractors`, `payment_tiers` | `PUT /subcontractors/:id/payment-schedule` |
কোড: `features/subcontractors/`

### ১.৫.১ সাবকন্ট্রাক্টর স্প্রেডশিট [শুধু অ্যাডমিন] — সাইডবারে Subcontractors-এর নিচে আলাদা মেনু

ক্লায়েন্টের চাওয়া অনুযায়ী এটা **কোনো জবের ভেতরে না, আলাদা জায়গায়**। সাবকন্ট্রাক্টররা কী কিনেছে তার পুরো হিসাব এক স্প্রেডশিটে।

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| সাবকন্ট্রাক্টর ড্রপডাউন | "All subcontractors" অথবা একজনের নাম। নাম বাছাই না করলে আপলোড বন্ধ থাকে | `subcontractors` | `GET /subcontractors` |
| রিসিট আপলোড | এক বা একাধিক ছবি/PDF → "Reading receipt…" → **সিস্টেম নিজে** দোকান, তারিখ, আইটেম, দাম, পরিমাণ পড়ে নেয় (এখন ফ্রন্টএন্ডে সিমুলেটেড, `lib/receiptReader.ts`) | `subcontractor_receipts`, `subcontractor_purchases` | `POST /subcontractor-receipts` (multipart) |
| স্প্রেডশিট | **আগের ও নতুন সব রিসিটের** প্রতিটা আইটেম এক টেবিলে, নতুনটা উপরে। কলাম: Date, Subcontractor (All হলে), Store, Item purchased, Cost per item, Qty, Total cost, Receipt, Job #। নিচে মোট | `subcontractor_purchases` + `subcontractor_receipts` | `GET /subcontractor-purchases?subcontractorId=&month=&q=` |
| সারসংক্ষেপ | মোট রিসিট, মোট আইটেম, মোট খরচ | হিসাব করা | ঐ |
| সার্চ ও মাস ফিল্টার | আইটেম / দোকান / জব নম্বর দিয়ে সার্চ, মাস অনুযায়ী ফিল্টার | ঐ | ঐ |
| Job # (হাতে লেখা) | শেষ কলামে জব নম্বর লেখা যায় (ড্রপডাউনে সাজেশন)। ভুল নম্বর দিলে "not found" — সেভ হয় না। সেভ হলে নম্বরটা লিংক, ক্লিক করলে জবের পেজ খোলে | `subcontractor_purchases.job_id` | `PATCH /subcontractor-purchases/:id` `{ jobId }` |
| Excel ডাউনলোড | আসল `.xlsx` ফাইল, এখন যা ফিল্টার করা আছে সেটা | — | (ফ্রন্টএন্ডেই তৈরি হয়) |

কোড: `features/subcontractor-sheet/` (`SubcontractorSheet.tsx`, `JobNumberCell.tsx`, `useSubcontractorSheet.ts`), `lib/excel.ts`

> আগে জবের ভেতরে সাবকন্ট্রাক্টরের খরচ দেখাত আর Subcontractors পেজে একটা "Receipt Expenses" ট্যাব ছিল — দুটোই সরিয়ে দেওয়া হয়েছে।

### ১.৬ প্রপার্টি ফটো

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| গ্যালারি | জব ও ক্যাটাগরি দিয়ে ফিল্টার, বড় করে দেখা | `photos` | `GET /photos?jobId=&category=` |
| আপলোড | জব, ক্যাটাগরি, ক্যাপশন সহ | `photos` + ফাইল স্টোরেজ | `POST /photos` (multipart) |
| ডিলিট | — | `photos` | `DELETE /photos/:id` |
| ZIP ডাউনলোড | সিলেক্ট করা ছবি একসাথে | `photos` | `GET /photos/download.zip?ids=` |

ক্যাটাগরি: `Initial Damage / Pre-Mitigation`, `Work-in-Progress / Equipment Placement`, `Post-Restoration / Final Completion`

কোড: `features/photos/`

### ১.৭ ডকুমেন্ট ভল্ট ও ই-সাইন

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| ডকুমেন্ট ভল্ট | সব ডকুমেন্ট, স্ট্যাটাস সহ | `documents` | `GET /documents` |
| টেমপ্লেট | Authorization of Work, Service Agreement, Direction to Pay, Completion Certificate | `document_templates` | `GET /document-templates` |
| ডকুমেন্ট জেনারেট | টেমপ্লেট + ক্লায়েন্ট/জব বেছে নিলে ফিল্ড অটো-ফিল হয় | `documents` | `POST /documents` |
| ই-সাইনের জন্য পাঠানো | সাইনিং লিংক তৈরি | `documents`, `signature_requests` | `POST /documents/:id/send` |
| স্ট্যাটাস ট্র্যাকিং | `Draft` → `Sent` → `Viewed` → `Signed` → `Signed & Completed` | `documents` | `PATCH /documents/:id/status` |

কোড: `features/documents/`

### ১.৮ ওয়ার্ক ক্যালেন্ডার

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| মাস / সপ্তাহ / দিন / ক্রু ভিউ | ক্রু ভিউতে টেকনিশিয়ান অনুযায়ী সাজানো | `calendar_events` | `GET /events?from=&to=` |
| ইভেন্ট তৈরি / এডিট | টাইটেল, লিংকড জব, তারিখ, শুরু-শেষ সময়, টাইপ (Inspection/Restoration/Follow-up/Other), PM, টেকনিশিয়ান, সাবকন্ট্রাক্টর, অ্যাডজাস্টার, নোট | `calendar_events` | `POST /events`, `PATCH /events/:id` |
| নোটিফিকেশন | অ্যাসাইন করা টেকনিশিয়ানদের অ্যাপের ভেতরে নোটিফিকেশন (SMS এখনো নেই) | `notifications` | `POST /events/:id/notify` |

কোড: `features/calendar/`

### ১.৮.১ ভেহিকেল চেক — সাইডবারে আলাদা মেনু

ক্লায়েন্টের `VEHICLE CHECK.xlsx` শিটটা হুবহু অ্যাপে। প্রতিটা সারি = এক তারিখে একজন একটা গাড়ি চেক করেছে।

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| স্প্রেডশিট গ্রিড | কলাম: Date, Vehicle (ড্রপডাউন), Person checking (ড্রপডাউন), **Daily** (Fuel level, Tyre pressure, Lights, Brake performance, Wipers), **Weekly** (Engine bay, Battery, Cleaning, Glass, Spare tyre), **Monthly** (Last service date, Mechanical checks), Notes | `vehicle_checks`, `vehicle_check_results` | `GET /vehicle-checks?vehicle=&person=&issuesOnly=` |
| টিক-বক্স | ক্লিক করলে বদলায়: খালি (চেক হয়নি) → ✓ সবুজ (OK) → ✗ লাল (সমস্যা) → খালি | `vehicle_check_results` | `PUT /vehicle-checks/:id/results/:itemId` |
| নতুন চেক যোগ | "Add check" → আজকের তারিখে নতুন সারি | `vehicle_checks` | `POST /vehicle-checks` |
| সারি এডিট | তারিখ, গাড়ি, কে চেক করল, শেষ সার্ভিস, নোট — সরাসরি সেলে | `vehicle_checks` | `PATCH /vehicle-checks/:id` |
| সমস্যা হাইলাইট | সমস্যাওয়ালা সারি লাল, উপরে "N checks found a problem" + "Show only problems" | হিসাব করা | ঐ |
| **অ্যাডমিন নোটিফিকেশন** | কোনো বক্সে ✗ দিলে অ্যাডমিনের হেডারের ঘণ্টায় নোটিফিকেশন: "Box Truck needs attention — Brake performance marked as a problem by Peter" + অডিট লগ | `notifications` | `GET /me/notifications` (+ ইমেইল/পুশ, ব্যাকএন্ডে) |
| ফিল্টার | গাড়ি ও ব্যক্তি অনুযায়ী | — | — |
| Excel ডাউনলোড | OK / PROBLEM / খালি সহ আসল `.xlsx` | — | (ফ্রন্টএন্ডে) |
| **Manage lists [শুধু অ্যাডমিন]** | নতুন গাড়ি, নতুন ব্যক্তি, নতুন **চেক-আইটেম (কলাম)** — Daily / Weekly / Monthly বেছে | `vehicles`, `check_people`, `vehicle_check_items` | `POST /vehicles`, `POST /check-people`, `POST /vehicle-check-items` |
| সারি ডিলিট [শুধু অ্যাডমিন] | — | `vehicle_checks` | `DELETE /vehicle-checks/:id` |

শুরুর তালিকা Excel শিট থেকে নেওয়া — গাড়ি: Dump Truck, Pick Up Truck, Regular Van, Sprinter Van, Regular SUV, Box Truck; ব্যক্তি: Javaughn, Peter, Chris, Taniesha, Vick, Mark, Martel, Others।

কোড: `features/vehicle-check/` (`VehicleCheckSheet.tsx`, `ManageListsDialog.tsx`, `useVehicleChecks.ts`), `data/vehicleChecks.ts`, `components/layout/NotificationsMenu.tsx`

### ১.৯ সেটিংস [শুধু অ্যাডমিন]

| ফিচার | বিবরণ | ডাটা | API |
| --- | --- | --- | --- |
| পাইপলাইন কনফিগারেশন | স্টেজ যোগ, উপরে/নিচে সরানো, ডিলিট | `pipeline_stages` | `GET/POST/PATCH/DELETE /pipeline-stages` |
| কাস্টম ফিল্ড | Job / Client / Estimate-এর জন্য; টাইপ Text/Number/Date/Dropdown; required কিনা | `custom_field_definitions` | `/custom-fields` CRUD |
| সাবকন্ট্রাক্টর পেমেন্ট ডিফল্ট | ডিফল্ট ধাপের % | `settings` | `PUT /settings/payment-defaults` |
| ইউজার ও রোল | ইউজার লিস্ট, রোল, স্ট্যাটাস; নতুন ইউজার; এক্সেস এডিট | `users` | `/users` CRUD |
| সিস্টেম সেটিংস | কোম্পানির নাম, প্রাইমারি ইমেইল, কারেন্সি, তারিখের ফরম্যাট | `settings` | `PUT /settings/system` |
| অডিট হিস্ট্রি | কে, কখন, কোন রেকর্ডে, কী করেছে | `audit_logs` | `GET /audit-logs` |

কোড: `features/settings/`

---

## ২. অফিস স্টাফ / প্রজেক্ট ম্যানেজার (`Office Staff / Project Manager`)

অ্যাডমিনের মতোই পুরো CRM পায়, **শুধু এই জিনিসগুলো বাদে:**

1. **সেটিংস** — সাইডবারে মেনুটাই দেখায় না
2. **জবের রিসিট ও খরচ** — ট্যাবে লেখা আসে "Receipt expenses are restricted"
3. **জবের মোট খরচে রিসিট** — যোগ হয় না (শুধু ইকুইপমেন্ট + ম্যাটেরিয়াল + ভেহিকেল দেখে)
4. **সাবকন্ট্রাক্টর স্প্রেডশিট** — মেনুটাই দেখায় না (ক্লায়েন্ট বলেছে এটা শুধু অ্যাডমিন আর সাবকন্ট্রাক্টরের জন্য)
5. **ভেহিকেল চেক** — চেক যোগ, টিক দেওয়া, এডিট করতে পারে; কিন্তু **Manage lists** (নতুন গাড়ি/ব্যক্তি/কলাম) আর **সারি ডিলিট** পারে না। নোটিফিকেশনও পায় না (শুধু অ্যাডমিন পায়)

বাকি সব (ড্যাশবোর্ড, জব তৈরি/এডিট, ক্লায়েন্ট, এস্টিমেট, সাবকন্ট্রাক্টর পেমেন্ট, ফটো, ডকুমেন্ট, ক্যালেন্ডার, **ড্রাই লগ**, এক্সপোর্ট) অ্যাডমিনের মতোই।

---

## ৩. টেকনিশিয়ান / ফিল্ড টিম (`Technician / Field Team`)

মোবাইলের মতো দেখতে পোর্টাল। **শুধু নিজের অ্যাসাইন করা জব** দেখে। এস্টিমেট, টাকা-পয়সা বা CRM কিছু দেখে না।

কোড: `features/portals/technician/`

| মেনু | ফিচার | ডাটা স্কোপ | API |
| --- | --- | --- | --- |
| My Jobs | অ্যাসাইন করা জবের লিস্ট; পরের ভিজিটের সময়; জব খুললে "Call client", "Open map", স্কোপ | `jobs` যেখানে টেকনিশিয়ান অ্যাসাইন করা | `GET /me/jobs` |
| (জবের ভেতরে) Progress update | কাজের নোট (কী করা হলো, ইকুইপমেন্ট, সাইটের অবস্থা) → সাবমিট করলে জব **"In Progress"** স্টেজে চলে যায় + অডিট লগ | `jobs`, `job_progress_notes` | `POST /jobs/:id/progress` |
| (জবের ভেতরে) Field resources | ইকুইপমেন্ট / ম্যাটেরিয়াল / ভেহিকেল যোগ (রিসিট না) | `job_equipment`, `job_materials`, `job_vehicles` | `PUT /jobs/:id/resources` |
| Schedule | নিজের আসন্ন ইভেন্ট | `calendar_events` যেখানে অ্যাসাইন করা | `GET /me/events` |
| Photos | আগে জব আর ক্যাটাগরি বেছে নিয়ে ক্যামেরা দিয়ে আপলোড → মূল CRM-এর গ্যালারিতে যোগ হয় | `photos` (নিজের জবের) | `POST /photos` |
| Dry Logs | নিজের অ্যাসাইন করা জবের তালিকা (লগ শুরু হয়েছে কিনা, কত রুম/রিডিং) → একটা বেছে নিলে পুরো ড্রাই লগ এডিটর (অ্যাডমিনের মতোই: লেভেল/রুম, টেবিল, রিপোর্ট, এক্সপোর্ট, হিস্ট্রি)। ফোনে চালানোর মতো করে বানানো | `dry_logs` (নিজের জবের) | `GET /me/jobs`, dry log API |
| Vehicle Check | অফিসের মতোই ভেহিকেল চেক শিট: নতুন চেক যোগ, টিক/ক্রস, নোট। Manage lists ও ডিলিট নেই। ✗ দিলে অ্যাডমিন নোটিফিকেশন পায় | `vehicle_checks` | `GET/POST /vehicle-checks`, `PUT .../results/:itemId` |
| Notifications | ডাটাবেসের আসল নোটিফিকেশন (শিডিউল, অ্যাসাইনমেন্ট); পেজ খুললে read হয় | `notifications` | `GET /me/notifications` |
| Profile | নিজের তথ্য | `users` | `GET/PATCH /me` |

---

## ৪. সাবকন্ট্রাক্টর (`Subcontractor`)

পার্টনার পোর্টাল। **শুধু নিজের অ্যাসাইন করা জব, নিজের পেমেন্ট আর নিজের খরচ** দেখে।

কোড: `features/portals/subcontractor/`, `features/subcontractor-sheet/`

| মেনু | ফিচার | ডাটা স্কোপ | API |
| --- | --- | --- | --- |
| Assigned Jobs | জবের কাজের বিবরণ; "Work progress" নোট (কাজ শেষ, সমস্যা, ম্যাটেরিয়ালের অবস্থা) | `jobs` যেখানে `subcontractor.jobIds`-এ আছে | `GET /me/jobs`, `POST /jobs/:id/progress` |
| Schedule | নিজের জবের ইভেন্ট | `calendar_events` | `GET /me/events` |
| Payments | চুক্তির মোট, ধাপ অনুযায়ী পেমেন্ট শিডিউল, মোট পেইড, বাকি — **শুধু দেখতে পারে, এডিট না** | `subcontractors.tiers` | `GET /me/payments` |
| Purchase Spreadsheet | অ্যাডমিনের সাবকন্ট্রাক্টর স্প্রেডশিটের মতোই, কিন্তু **শুধু নিজের**: ড্রপডাউনে নিজের নাম লক করা, Subcontractor কলাম নেই। রিসিট আপলোড → অটোমেটিক পড়ে আইটেম যোগ হয়; আগের সব রিসিট এক জায়গায়; Job # লিখতে পারে (শুধু নিজের জব), ক্লিক করলে নিজের জবের ড্রয়ার খোলে; Excel ডাউনলোড। অন্য সাবকন্ট্রাক্টর কত পাচ্ছে বা কিনছে দেখতে পায় না | `subcontractor_receipts`, `subcontractor_purchases` (নিজের) | `GET /me/purchases`, `POST /me/receipts`, `PATCH /me/purchases/:id` |
| Photos / Progress | ক্যামেরা বা ডিভাইস থেকে প্রগ্রেস ছবি | `photos` (নিজের জবের) | `POST /photos` |
| Profile | নিজের তথ্য | `subcontractors` | `GET/PATCH /me` |

---

## ৫. ক্লায়েন্ট / প্রপার্টি মালিক (`Client / Property Owner`)

প্রাইভেট পোর্টাল। **শুধু নিজের প্রজেক্ট আর নিজের ডকুমেন্ট** দেখে।

কোড: `features/portals/client/`

| মেনু | ফিচার | ডাটা স্কোপ | API |
| --- | --- | --- | --- |
| Documents | "Documents requiring your attention" → "Review & Sign" → সাইন আঁকা (canvas) → সাবমিট। স্ট্যাটাস CRM-এর ডকুমেন্ট ভল্টে আপডেট হয় + অডিট লগ | `documents` যেখানে ক্লায়েন্ট = নিজে | `GET /me/documents`, `POST /documents/:id/sign` |
| My Project | নিজের জব আর তার অবস্থা | `jobs` যেখানে ক্লায়েন্ট = নিজে | `GET /me/jobs` |
| Contact | অফিসে কল / প্রজেক্ট সাপোর্টে ইমেইল | `settings` (কোম্পানির যোগাযোগ) | `GET /company/contact` |
| Profile | নিজের তথ্য | `clients` | `GET/PATCH /me` |
