# প্রস্তাবিত API এন্ডপয়েন্ট

REST স্টাইল, বেস পাথ `/api/v1`। রোল কলামে: A = Admin, O = Office Staff, T = Technician, S = Subcontractor, C = Client। 🔒 = শুধু নিজের রেকর্ড ([03-permissions.md](03-permissions.md))।

লিস্ট এন্ডপয়েন্টে কমন কুয়েরি: `?page=&limit=&sort=&q=`

## Auth ও নিজের তথ্য

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| POST | `/auth/login` | ইমেইল + পাসওয়ার্ড → টোকেন + ইউজার (রোল সহ) | সবাই |
| POST | `/auth/logout` | | সবাই |
| GET | `/auth/me` | লগইন করা ইউজার, রোল, client_id / subcontractor_id | সবাই |
| PATCH | `/me` | নিজের প্রোফাইল আপডেট | সবাই |
| GET | `/me/jobs` | নিজের জব (রোল অনুযায়ী স্কোপ) | T, S, C |
| GET | `/me/events` | নিজের শিডিউল | T, S |
| GET | `/me/notifications` | | T, S |
| GET | `/me/payments` | নিজের চুক্তি, ধাপ, পেইড, বাকি | S |
| GET | `/me/purchases` | নিজের স্প্রেডশিটের সব সারি | S |
| POST | `/me/receipts` | নিজের রিসিট আপলোড (multipart) | S |
| PATCH | `/me/purchases/:id` | `{ jobId }` — শুধু নিজের জব নম্বর গ্রহণযোগ্য | S |
| GET | `/me/documents` | নিজের ডকুমেন্ট | C |

## ড্যাশবোর্ড ও রিপোর্ট

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/dashboard/metrics` | `{ active, openEstimates, paid, pendingSignatures, subOutstanding }` | A, O |
| GET | `/jobs/export.xlsx` | জবের ফিল্টার কুয়েরি মেনে Excel | A, O |
| GET | `/reports/job-summary.pdf` | Management Job Summary | A, O |

## জব

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/jobs` | ফিল্টার: `q, stage, type, carrier, payment (paid/partial/pending), subcontractorId, priority, from, to` | A, O |
| POST | `/jobs` | নতুন জব | A, O |
| GET | `/jobs/:id` | ডিটেইলস (রোল অনুযায়ী ফিল্ড) | A, O, T🔒, S🔒, C🔒 |
| PATCH | `/jobs/:id` | এডিট | A, O |
| PATCH | `/jobs/:id/stage` | `{ stageId }` — কানবান ড্র্যাগ | A, O |
| POST | `/jobs/:id/complete` | Mark completed | A, O |
| POST | `/jobs/:id/progress` | `{ note }` — প্রগ্রেস নোট; টেকনিশিয়ান হলে স্টেজ → "In Progress" | T🔒, S🔒 |
| GET | `/jobs/:id/activity` | এই জবের অডিট লগ | A, O |

## জব রিসোর্স ও রিসিট

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/jobs/:id/resources` | ইকুইপমেন্ট, ম্যাটেরিয়াল, ভেহিকেল (+ রিসিট শুধু A) ও মোট | A, O, T🔒 |
| PUT | `/jobs/:id/resources` | ইকুইপমেন্ট / ম্যাটেরিয়াল / ভেহিকেল সেভ | A, O, T🔒 |
| GET | `/resource-options` | ইকুইপমেন্ট / ম্যাটেরিয়াল / ভেহিকেলের তালিকা (ড্রপডাউন) | A, O, T |
| POST | `/jobs/:id/receipts` | রিসিট ফাইল আপলোড (multipart) → status `Processing` → OCR | A |
| GET | `/receipts/:id` | এক্সট্র্যাক্ট করা লাইন সহ | A |
| PATCH | `/receipts/:id` | লাইন রিভিউ/এডিট, status → `Saved` | A |
| DELETE | `/receipts/:id` | রিসিট ও তার লাইন ডিলিট | A |

## ক্লায়েন্ট

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/clients` | লিস্ট + স্ট্যাট (মোট, ওপেন ক্লেইম, এই সপ্তাহের অ্যাক্টিভিটি) | A, O |
| POST | `/clients` | তৈরি (Quick add-ও এটা) | A, O |
| GET | `/clients/:id` | প্রোফাইল + জব + টাইমলাইন | A, O, C🔒 |
| PATCH | `/clients/:id` | এডিট | A, O |

## এস্টিমেট

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/estimates` | ফিল্টার: `status, jobId` | A, O |
| POST | `/estimates` | ড্রাফট তৈরি (line items সহ) | A, O |
| GET | `/estimates/:id` | | A, O |
| PATCH | `/estimates/:id` | এডিট, পেমেন্ট স্ট্যাটাস, কালেক্টেড অ্যামাউন্ট | A, O |
| GET | `/estimates/:id/pdf` | প্রিভিউ / PDF | A, O |
| POST | `/estimates/:id/send` | `{ recipient, subject, message }` → ইমেইল; status → `Sent to Client/Insurance` | A, O |

## সাবকন্ট্রাক্টর

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/subcontractors` | ডিরেক্টরি + পেইড/বাকির হিসাব | A, O |
| POST / PATCH | `/subcontractors`, `/subcontractors/:id` | | A, O |
| PUT | `/subcontractors/:id/payment-schedule` | `{ contractTotal, tiers[] }` — % যোগ = 100 যাচাই করুন | A, O |


## সাবকন্ট্রাক্টর স্প্রেডশিট

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| POST | `/subcontractor-receipts` | multipart: `files[]`, `subcontractorId` → প্রতিটা রিসিট `reading` অবস্থায় তৈরি, OCR জব কিউতে | A, S🔒 |
| GET | `/subcontractor-receipts/:id` | স্ট্যাটাস দেখা (ফ্রন্টএন্ড পোল করবে বা WebSocket/SSE) | A, S🔒 |
| GET | `/subcontractor-purchases` | ফিল্টার: `subcontractorId, month (YYYY-MM), q`; সারির সাথে রিসিটের store/date/file দিন; সাথে `totals { receipts, items, amount }` | A, S🔒 |
| PATCH | `/subcontractor-purchases/:id` | `{ jobId }` (null = মুছে ফেলা); জব না থাকলে `422` | A, S🔒 |
| GET | `/subcontractor-purchases/export.xlsx` | চাইলে সার্ভারে Excel (এখন ফ্রন্টএন্ডেই হয়) | A, S🔒 |

## ভেহিকেল চেক

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/vehicle-checks` | ফিল্টার: `vehicleId, personId, issuesOnly, from, to` | A, O, T |
| POST | `/vehicle-checks` | নতুন সারি `{ date, vehicleId?, checkedById? }` | A, O, T |
| PATCH | `/vehicle-checks/:id` | `{ date, vehicleId, checkedById, lastServiceDate, notes }` | A, O, T |
| PUT | `/vehicle-checks/:id/results/:itemId` | `{ result: "ok" \| "issue" \| null }`; `issue` হলে অ্যাডমিনদের নোটিফিকেশন | A, O, T |
| DELETE | `/vehicle-checks/:id` | | A |
| GET | `/vehicles`, `/check-people`, `/vehicle-check-items` | ড্রপডাউন ও কলামের তালিকা | A, O, T |
| POST | `/vehicles`, `/check-people`, `/vehicle-check-items` | নতুন যোগ (`vehicle-check-items`: `{ label, frequency }`) | A |

## ড্রাই লগ

রোল: A, O, T🔒 (টেকনিশিয়ান শুধু নিজের অ্যাসাইন করা জবের)। সাবকন্ট্রাক্টর ও ক্লায়েন্ট ❌।

| মেথড | পাথ | কাজ |
| --- | --- | --- |
| GET | `/jobs/:id/dry-log` | পুরো লগ (তথ্য + লেভেল → রুম → দুই টেবিল); না থাকলে `404` |
| POST | `/jobs/:id/dry-log` | শুরু করা — জব/ক্লায়েন্ট থেকে তথ্য কপি; আগে থাকলে `409` |
| PATCH | `/dry-logs/:id` | ক্লায়েন্টের তথ্য / ড্রাইং গোল |
| POST / PATCH / DELETE | `/dry-logs/:id/levels[/:levelId]` | লেভেল (`name`, `position`) |
| POST / PATCH / DELETE | `/dry-log-levels/:levelId/rooms[/:roomId]` | রুম (`name`, `equipment`, `position`) |
| POST / PATCH / DELETE | `/dry-log-rooms/:roomId/environment[/:rowId]` | পরিবেশের সারি |
| POST / PATCH / DELETE | `/dry-log-rooms/:roomId/moisture[/:rowId]` | আর্দ্রতার সারি |
| GET / POST | `/dry-logs/:id/versions` | হিস্ট্রি দেখা / নতুন ভার্সন (`note`) |
| POST | `/dry-logs/:id/versions/:versionId/restore` | রিস্টোর (আগে বর্তমানটা ভার্সন হিসেবে সেভ) |
| GET | `/dry-logs/:id/report.pdf`, `/report.docx` | চাইলে সার্ভারে রিপোর্ট (এখন ব্রাউজারেই হয়) |
| POST | `/dry-logs/:id/email` | `{ to, subject, message }` → PDF অ্যাটাচ করে পাঠানো |

> অটো-সেভ: ছোট ছোট PATCH (debounce ~0.5 সেকেন্ড), অথবা পুরো `content` একবারে `PUT /dry-logs/:id`। অফলাইনে (সাইটে নেটওয়ার্ক না থাকলে) লোকালি রেখে পরে সিঙ্ক — ভবিষ্যতে।

## নোটিফিকেশন

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/me/notifications` | নিজের নোটিফিকেশন, নতুনটা আগে | সবাই |
| POST | `/me/notifications/read` | সব পড়া হয়েছে (ঘণ্টা খুললে) | সবাই |

## ফটো

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/photos` | ফিল্টার: `jobId, category` | A, O, T🔒, S🔒 |
| POST | `/photos` | multipart: `file, jobId, category, caption` | A, O, T🔒, S🔒 |
| DELETE | `/photos/:id` | | A, O |
| GET | `/photos/download.zip?ids=` | | A, O |

## ডকুমেন্ট ও ই-সাইন

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/document-templates` | | A, O |
| GET | `/documents` | ফিল্টার: `status, jobId, clientId` | A, O |
| POST | `/documents` | `{ templateId, jobId, fieldValues }` → জেনারেট (status `Draft`) | A, O |
| GET | `/documents/:id` | | A, O, C🔒 |
| POST | `/documents/:id/send` | সাইনিং টোকেন তৈরি + ইমেইল; status → `Sent` | A, O |
| GET | `/sign/:token` | সাইনিং পেজের ডাটা; প্রথমবার খুললে status → `Viewed` | পাবলিক (টোকেন দিয়ে) |
| POST | `/sign/:token` | সাইনের ছবি (PNG) জমা → `Signed` → PDF-এ বসিয়ে `Signed & Completed` | পাবলিক (টোকেন দিয়ে) / C🔒 |

## ক্যালেন্ডার

| মেথড | পাথ | কাজ | রোল |
| --- | --- | --- | --- |
| GET | `/events?from=&to=&view=crew` | | A, O |
| POST | `/events` | | A, O |
| PATCH | `/events/:id` | শিডিউল বদল (অ্যাসাইন করা লোকদের নোটিফাই) | A, O |
| DELETE | `/events/:id` | | A, O |
| POST | `/events/:id/notify` | অ্যাসাইনিদের ইমেইল/SMS/পুশ | A, O |

## সেটিংস (শুধু Admin)

| মেথড | পাথ | কাজ |
| --- | --- | --- |
| GET / POST | `/pipeline-stages` | লিস্ট / নতুন স্টেজ |
| PATCH / DELETE | `/pipeline-stages/:id` | নাম বদল / ডিলিট (জব থাকলে ডিলিট আটকান বা অন্য স্টেজে সরান) |
| PUT | `/pipeline-stages/order` | `{ ids[] }` — ক্রম বদল |
| GET / POST / PATCH / DELETE | `/custom-fields` | কাস্টম ফিল্ড ডেফিনিশন |
| GET / PUT | `/settings/system` | কোম্পানির নাম, ইমেইল, কারেন্সি, তারিখ ফরম্যাট |
| GET / PUT | `/settings/payment-defaults` | ডিফল্ট পেমেন্ট ধাপ |
| GET / POST / PATCH | `/users` | ইউজার ও রোল |
| GET | `/audit-logs` | ফিল্টার: `userId, recordType, recordId, from, to` |
