# ডাটা মডেল (ডাটাবেস ডিজাইনের জন্য)

এখানে ফ্রন্টএন্ডের TypeScript টাইপ (`frontend/src/types/`) থেকে **প্রস্তাবিত ডাটাবেস টেবিল** দেওয়া হলো।

- **বাম কলাম** = ফ্রন্টএন্ডে এখন যে ফিল্ড আছে
- **"ব্যাকএন্ডে"** = ব্যাকএন্ডে যেভাবে রাখা উচিত

সব টেবিলে বাড়তি এই কলামগুলো রাখুন: `id (uuid)`, `created_at`, `updated_at`, `created_by (user_id)`।

> সবচেয়ে বড় সমস্যা: ফ্রন্টএন্ডে রিলেশন **নাম (string) দিয়ে** করা — যেমন `job.client = "Sarah Mitchell"`, `job.technicians = "J. Foster"`। ব্যাকএন্ডে সব জায়গায় **foreign key (ID)** ব্যবহার করতে হবে। বিস্তারিত: [05-backend-notes.md](05-backend-notes.md)

## রিলেশন এক নজরে

```
users ──┬── (role) ── admin / office / technician / subcontractor / client
        │
clients 1 ── * jobs * ── * users (technicians)        [job_technicians]
                │  * ── 1 users (project manager)
                │  * ── * subcontractors              [job_subcontractors]
                │
                ├── * estimates ── * estimate_line_items
                ├── * photos
                ├── * documents ── * signature_requests
                ├── * calendar_events ── * users / subcontractors (assignees)
                ├── * job_equipment / job_materials / job_vehicles
                ├── * receipts ── * receipt_lines
                ├── * subcontractor_purchases (job_id ঐচ্ছিক, হাতে লেখা)
                └── * audit_logs

subcontractors 1 ── * payment_tiers
subcontractors 1 ── * subcontractor_receipts 1 ── * subcontractor_purchases
vehicles 1 ── * vehicle_checks * ── 1 check_people
vehicle_checks 1 ── * vehicle_check_results * ── 1 vehicle_check_items
users 1 ── * notifications
pipeline_stages, custom_field_definitions, document_templates, settings  (কনফিগ টেবিল)
```

---

## users

| ফিল্ড | টাইপ | নোট |
| --- | --- | --- |
| name | string | |
| email | string, unique | লগইন |
| password_hash | string | |
| role | enum | `admin`, `office_staff`, `technician`, `subcontractor`, `client` |
| status | enum | `active`, `inactive` |
| initials | string | UI-তে দেখায় (MR, ET…) — হিসাব করেও বের করা যায় |
| client_id | FK → clients, nullable | role = `client` হলে |
| subcontractor_id | FK → subcontractors, nullable | role = `subcontractor` হলে |

ফ্রন্টএন্ড: `DemoRole` (`types/auth.ts`), ইউজার লিস্ট `features/settings/UsersSettings.tsx`-এ হার্ডকোড।

## clients (`types/client.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string (`CL-…`) | uuid + আলাদা `code` কলাম চাইলে |
| name | string | |
| phone, alternatePhone, email | string | |
| address, billingAddress | string | চাইলে আলাদা `addresses` টেবিল |
| carrier | string | ইন্স্যুরেন্স কোম্পানি — পরে `insurance_carriers` টেবিল হতে পারে |
| policy, claim | string | পলিসি ও ক্লেইম নম্বর |
| deductible, coverage | number | **decimal(12,2)** |
| adjuster, adjusterPhone, adjusterEmail | string | পরে `adjusters` টেবিল হতে পারে |
| notes | string | text |
| lastActivity | string ("2 hours ago") | **বাদ** — audit_logs থেকে হিসাব করুন |

## jobs (`types/job.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string (`GTR-1047`) | uuid + `job_number` (unique, অটো-ইনক্রিমেন্ট) |
| client | string (নাম) | **`client_id` FK** |
| phone, address | string | ক্লায়েন্ট থেকে আসে, কিন্তু প্রপার্টি ঠিকানা আলাদা হতে পারে → `property_address` রাখুন |
| claim, carrier | string | ক্লায়েন্টেও আছে — একটা জায়গায় রাখুন (জব-লেভেলে রাখা ভালো, কারণ এক ক্লায়েন্টের একাধিক ক্লেইম থাকতে পারে) |
| type | enum | `Water`, `Fire`, `Mold`, `Storm` |
| priority | enum | `Low`, `Normal`, `High`, `Urgent` |
| stage | string | **`stage_id` FK → pipeline_stages** (স্টেজ সেটিংস থেকে বদলানো যায়) |
| estimate | number | decimal — অথবা estimates টেবিল থেকে হিসাব |
| paid | number | decimal — পেমেন্ট টেবিল থেকে হিসাব করা ভালো |
| subcontractor | string (নাম) | **`job_subcontractors` জয়েন টেবিল** |
| subStatus, subOutstanding | string, number | job_subcontractors-এ রাখুন |
| days | number | স্টেজে কত দিন — `stage_changed_at` থেকে হিসাব করুন |
| scheduled | string ("Jun 18") | **date / timestamptz** |
| manager | string (নাম) | **`manager_id` FK → users** |
| technicians | string ("J. Foster, D. Cole") | **`job_technicians` জয়েন টেবিল** |
| description | string | text (স্কোপ অফ ওয়ার্ক) |
| updated | string ("Just now") | `updated_at` |
| customFields | `Record<string,string>` | `custom_field_values` টেবিল অথবা JSONB কলাম |

## pipeline_stages (`constants/pipeline.ts`)

| ফিল্ড | টাইপ |
| --- | --- |
| name | string |
| position | int (ক্রম) |
| is_final | bool ("Completed / Paid") |

ডিফল্ট স্টেজ (ক্রমানুসারে): Lead / Intake → Inspection Scheduled → Estimate Sent → Insurance Approval Pending → Work Scheduled → In Progress → Sub-Contractor Assigned → Invoiced → Completed / Paid

## estimates (`types/estimate.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string | uuid + `estimate_number` |
| jobId | string | `job_id` FK |
| client | string | **বাদ** — job থেকে আসবে |
| date | string | date |
| scope | string | text |
| amount | number | decimal — line items-এর যোগফল |
| paid | number | decimal |
| recipient | string | ইমেইল |
| status | enum | `Draft`, `Sent to Client/Insurance`, `Pending Payment`, `Partially Paid`, `Paid in Full` |
| updated | string | `updated_at` |

**estimate_line_items** (নতুন — ফ্রন্টএন্ডে এডিটরে আছে কিন্তু সেভ হয় না): `estimate_id`, `description`, `quantity`, `unit`, `unit_price`, `total`, `position`

## subcontractors (`types/subcontractor.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id, name, trade, phone, email | string | |
| status | string | enum (`Active`, `Inactive` …) |
| contractTotal | number | decimal — আসলে **প্রতি জবে** আলাদা হওয়া উচিত → `job_subcontractors.contract_total` |
| jobIds | string[] | **`job_subcontractors` জয়েন টেবিল** |
| tiers | PaymentTier[] | `payment_tiers` টেবিল |

**payment_tiers**: `subcontractor_id` (বা `job_subcontractor_id`), `label` (Upfront/Progress/Completion), `percent` decimal, `paid` bool, `paid_date` date, `notes`, `position`

নিয়ম: সব ধাপের % যোগ = 100। টাকার হিসাব সেন্টে রাউন্ড হয়, **শেষ ধাপ বাকি টাকাটা নেয়** যাতে মোট ঠিক থাকে (`frontend/src/lib/subcontractorPayments.ts` দেখুন)।

## photos (`types/photo.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string | uuid |
| jobId | string | `job_id` FK |
| client | string | **বাদ** — job থেকে |
| category | enum | `Initial Damage / Pre-Mitigation`, `Work-in-Progress / Equipment Placement`, `Post-Restoration / Final Completion` |
| url | string | `storage_key` (S3/ফাইল স্টোরেজ), URL সাইন করে দিন |
| caption | string | |
| uploaded | string | `created_at` |
| author | string (নাম) | `uploaded_by` FK → users |

## documents (`types/document.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id, name | string | |
| client, jobId | string | `job_id` FK (ক্লায়েন্ট job থেকে) |
| template | string | `template_id` FK → document_templates |
| created, sent | string | timestamptz |
| recipient | string | ইমেইল |
| status | enum | `Draft`, `Sent`, `Viewed`, `Signed`, `Signed & Completed` |
| content | string | জেনারেট করা টেক্সট / PDF-এর `storage_key` |
| updated | string | `updated_at` |

**document_templates**: `name`, `body` (প্লেসহোল্ডার সহ), `fields` (কোন ফিল্ড ম্যাপ হবে)। এখনকার ৪টা: Authorization of Work, Service Agreement, Direction to Pay, Completion Certificate

**signature_requests** (নতুন): `document_id`, `signer_email`, `token` (unique, মেয়াদ সহ), `viewed_at`, `signed_at`, `signature_image_key`, `ip_address`

## calendar_events (`types/calendar.ts`)

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id, title | string | |
| jobId | string | `job_id` FK |
| client, address | string | **বাদ** — job থেকে |
| scope, notes | string | text |
| date | number (জুন মাসের দিন!) | **`starts_at`, `ends_at` timestamptz** |
| start, end | string ("9:00 AM") | উপরের সাথে মার্জ |
| manager, technicians, subcontractors | string (নাম) | **`event_assignees` টেবিল** (`event_id`, `user_id` / `subcontractor_id`) |
| adjuster | string | |
| type | enum | `Inspection`, `Restoration`, `Follow-up`, `Other` |
| notification | `"Not sent"` / `"Simulated sent"` | `notifications` টেবিল থেকে হিসাব |

## job resources (`types/resources.ts`)

ফ্রন্টএন্ডে একটা `JobResourceRecord` (jobId + ৪টা অ্যারে)। ব্যাকএন্ডে আলাদা টেবিল:

| টেবিল | ফিল্ড |
| --- | --- |
| job_equipment | `job_id`, `name`, `quantity`, `days_used`, `daily_cost` |
| job_materials | `job_id`, `category` (Mitigation/Rebuild/Tools/Contents/Cleaning/Other), `sub_category`, `quantity`, `unit`, `unit_cost` |
| job_vehicles | `job_id`, `name`, `days_used`, `daily_cost` |
| receipts | `job_id`, `file_name`, `storage_key`, `file_type`, `store`, `date`, `status` (Processing / Ready for review / Saved) |
| receipt_lines | `receipt_id`, `item`, `store`, `quantity`, `unit_price`, `paid_amount`, `pending_amount` |

খরচের হিসাব:
- ইকুইপমেন্ট = quantity × days_used × daily_cost
- ম্যাটেরিয়াল = quantity × unit_cost
- ভেহিকেল = days_used × daily_cost
- রিসিট = Σ (quantity × unit_price)
- টাকা দেখানো হয় ২ দশমিক ঘর পর্যন্ত (`formatCurrencyPrecise`)

## সাবকন্ট্রাক্টর স্প্রেডশিট (`types/subcontractorSheet.ts`)

জবের সাথে বাঁধা না — সাবকন্ট্রাক্টর অনুযায়ী। একটা রিসিটে অনেক আইটেম; প্রতিটা আইটেম স্প্রেডশিটের এক সারি।

**subcontractor_receipts**

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string | uuid |
| subcontractorId | string | `subcontractor_id` FK |
| fileName | string | `file_name` + `storage_key` (S3 ইত্যাদি) |
| store | string | OCR থেকে পড়া দোকানের নাম |
| purchaseDate | ISO date | OCR থেকে পড়া তারিখ (`date`) |
| status | `Reading` / `Read` | enum: `uploaded`, `reading`, `read`, `failed` |
| previewUrl | string (ব্রাউজারের অস্থায়ী URL) | সাইনড URL, API দেবে |
| — | — | নতুন: `uploaded_by` FK → users, `ocr_raw` JSONB (ডিবাগের জন্য) |

**subcontractor_purchases**

| ফ্রন্টএন্ড ফিল্ড | টাইপ | ব্যাকএন্ডে |
| --- | --- | --- |
| id | string | uuid |
| receiptId | string | `receipt_id` FK |
| subcontractorId | string | `subcontractor_id` FK (রিসিট থেকেও পাওয়া যায়, কিন্তু কুয়েরি সহজ করতে রাখা ভালো) |
| item | string | |
| quantity | number | decimal(10,2) |
| unitPrice | number | decimal(12,2) — "Cost per item" |
| — | — | মোট = quantity × unit_price (হিসাব করুন, সেভ না) |
| jobId | string ("" = নেই) | `job_id` FK, **nullable** — ইউজার হাতে লেখে; অস্তিত্ব যাচাই করুন |

## ভেহিকেল চেক (`types/vehicleCheck.ts`)

| টেবিল | ফিল্ড | নোট |
| --- | --- | --- |
| vehicles | `name`, `active` | শুরুর ডাটা: Excel শিটের ৬টা গাড়ি। শুধু অ্যাডমিন যোগ করে |
| check_people | `name`, `user_id` (nullable), `active` | Excel-এর ৮টা নাম। পরে users-এর সাথে লিংক করা যায় |
| vehicle_check_items | `label`, `frequency` (Daily / Weekly / Monthly), `position`, `active` | শিটের ১১টা কলাম। শুধু অ্যাডমিন নতুন যোগ করে |
| vehicle_checks | `date`, `vehicle_id`, `checked_by` (→ check_people), `last_service_date` (nullable), `notes`, `created_by` | প্রতিটা সারি |
| vehicle_check_results | `check_id`, `item_id`, `result` (`ok` / `issue`) | সারি না থাকা = চেক হয়নি। unique(`check_id`, `item_id`) |

"সমস্যা" = কোনো result `issue`। নতুন `issue` সেভ হলে অ্যাডমিনদের জন্য `notifications` তৈরি করুন।

## ড্রাই লগ (`types/dryLog.ts`)

একটা জবে একটাই (`unique(job_id)`)। ফ্রন্টএন্ডে পুরোটা একটা নেস্টেড অবজেক্ট; ব্যাকএন্ডে আলাদা টেবিল ভালো (রিপোর্ট ও সার্চের জন্য), অথবা `content` JSONB — দুটোই চলে।

| টেবিল | ফিল্ড | নোট |
| --- | --- | --- |
| dry_logs | `job_id` (unique), `insured_name`, `claim_number`, `home_phone`, `policy_number`, `property_address`, `lead_technician`, `mitigation_start`, `mitigation_end` (date), `goal_min`, `goal_max` (decimal), `updated_at`, `updated_by` | তথ্য জব থেকে কপি হয় কিন্তু আলাদা এডিট করা যায় (রিপোর্ট যেমন ছিল তেমন থাকে) |
| dry_log_levels | `dry_log_id`, `name`, `position` | Basement, 1st Floor… |
| dry_log_rooms | `level_id`, `name`, `equipment`, `position` | |
| dry_log_environment_readings | `room_id`, `date`, `outside_temp_f`, `outside_rh`, `inside_temp_f`, `inside_rh`, `inside_gpp` (decimal, nullable), `dehumidifier_status` | প্রতি রুমে আলাদা (ক্লায়েন্ট: প্রতিটা রুমের তাপমাত্রা আলাদা) |
| dry_log_moisture_readings | `room_id`, `date`, `material`, `moisture_wme` (decimal, nullable), `drying_status` (text — লিস্ট বা নিজে লেখা) | |
| dry_log_versions | `dry_log_id`, `saved_at`, `saved_by`, `note`, `content` JSONB (পুরো স্ন্যাপশট) | ফ্রন্টএন্ডে সর্বোচ্চ ৩০টা রাখে |

ফ্রন্টএন্ডে রিডিং `string` (খালি ঘর রাখা যায়); ব্যাকএন্ডে nullable decimal।

## notifications (`types/notification.ts`)

| ফিল্ড | নোট |
| --- | --- |
| user_id | কাকে দেখাবে (এখন: সব অ্যাডমিন) |
| title, message | "Box Truck needs attention", "Brake performance marked as a problem by Peter on 2025-06-13." |
| type, record_type, record_id | যেমন `vehicle_issue`, `vehicle_check`, চেকের id |
| read_at | null = পড়া হয়নি |
| created_at | |

## settings / config

| টেবিল | ফিল্ড |
| --- | --- |
| custom_field_definitions (`types/settings.ts`) | `label`, `type` (Text/Number/Date/Dropdown), `required`, `record_type` (Job/Client/Estimate), `options` (Dropdown হলে) |
| custom_field_values | `definition_id`, `record_type`, `record_id`, `value` |
| settings | key-value: `company_name`, `primary_email`, `currency`, `date_format`, `payment_tier_defaults` |

## audit_logs (`types/settings.ts → AuditEntry`)

| ফ্রন্টএন্ড ফিল্ড | ব্যাকএন্ডে |
| --- | --- |
| action | string ("Estimate sent", "Job details updated" …) |
| user | `user_id` FK |
| timestamp | `created_at` |
| record | `record_type` + `record_id` (এখন শুধু jobId) |
| type | category: Job, Estimate, Photo, E-Sign, Expense, Resources, Field update … |
| — | নতুন: `before` / `after` JSONB (কী বদলেছে) |

এখন যেসব অ্যাকশন লগ হয়: Job details updated, Estimate draft created / updated / sent, Subcontractor payment schedule updated, Subcontractor expense sheet updated, Property photo uploaded, Mobile field photo uploaded, Technician progress update submitted, Document status changed, Client document status changed, Calendar event created, Schedule changed।
