# أدوات النشر وسجل التفعيل — «نونو»

هذا الملف هو المرجع الدائم لأدوات النشر التشغيلية وسجلّات التفعيل التي
كانت مبعثرة (سكربتات مؤقتة + ذاكرة جلسات). أي نشر أو تفعيل لاحق يبدأ
من هنا، وأي آلية جديدة تُسجَّل هنا في نفس خطوة تنفيذها.

## خريطة الأدوات

| الأداة | المكان | الوظيفة |
|---|---|---|
| `scripts/deploy-function.py` | هذا الريبو | نشر/قائمة دوال Edge عبر Management API (نقطة multipart المُثبَتة) — التوكن من `SUPABASE_ACCESS_TOKEN` في البيئة فقط |
| `supabase_api.py` | `~/workspace/custom-connectors/custom.supabase/bin/` | نداءات Management API العامة + استعلامات SQL (يمكث خارج الريبو: يحمل آلية حقن اعتماد هذه البيئة) |
| `run_migration.py` | نفس مجلد الموصل | تطبيق الهجرات statement-by-statement — الطريق الوحيد المسموح للهجرات (قاعدة المشروع) |
| `nounou_activation.py` | نفس مجلد الموصل | مساعد التفعيل (3A-323): إعدادات Auth + نشر JSON أحادي الملف + مستخدم الديمو + البذرة + أسرار Vault |

## نشر دوال Edge — الطريقان والدرس

1. **نقطة `functions/deploy` (multipart) — المُثبَتة:** `POST /v1/projects/{ref}/functions/deploy?slug=<slug>` بجسم multipart: جزء `metadata` (JSON: ‏name + verify_jwt + entrypoint_path) + جزء باسم `file` لكل ملف. بها نُشرت `send-push` حيًا 2026-11-27 (ACTIVE، الإصدار 1، ‏verify_jwt=true) ثم ردّت بالمسبار المصمَّم `503 {"error":"push_not_configured"}` لغياب سرّ FCM. هذه هي صيغة `scripts/deploy-function.py`.
2. **نشر JSON أحادي الملف** (`nounou_activation.py deploy-function`): ‏POST/PATCH على `/functions` بجسم `{slug, name, body, verify_jwt}` — طريق الدوال الأقدم. **تنبيه مُثبَت:** الصيغة البسيطة POST /functions بجسم JSON رجّعت HTTP 500 مرتين عند نشر send-push أول مرة؛ لا تُستخدم لنشر أول لدالة جديدة.
3. لا توجد supabase CLI في بيئة التنفيذ — أي توثيق يذكر `supabase functions deploy` (مثل `docs/MOBILE-APP.md`) يصف النية لا الطريق الفعلي؛ الطريق الفعلي هو 1 أو 2 أعلاه.

## الدوال الحية (آخر تحقق 2026-11-27)

| الدالة | verify_jwt | الحالة |
|---|---|---|
| `photo-retention` | ‏false (بتصميمها — تطابق السرّ داخلها) | حية + جدولة pg_cron أسبوعية |
| `portal-media` | true | حية |
| `send-invite-email` | true | حية (المرسِل Brevo معطّل خارجيًا — عيب NN-D2) |
| `send-push` | true | ‏ACTIVE v1 — خاملة بتصميمها: 503 `push_not_configured` حتى يوجد سرّ FCM (ذيل مركون بقرار مالك 2026-11-28 للفيز التالية) |

## سجل: تفعيل الصفحة العامة لحضانة الديمو (2026-11-27 ~01:28 EET)

**الآلية: SQL مباشر عبر Management API** — تحديث صف `nurseries` لحضانة
الديمو (`11111111-1111-4111-8111-111111111111`) بالقيم:
`public_slug='nounou-demo'` + `public_enabled=true` + `public_about`
(نص تعريفي) + `banner_key='spring'`.

**الدليل (تحقق 2026-11-29):**
- `nurseries.updated_at` للصف = `2026-11-26 23:27:53 UTC` (01:27:53 EET) — لحظة التفعيل.
- طريق التطبيق الداخلي (`updatePublicPage` في `src/features/settings/api.ts`) يكتب بعد كل تحديث صفَّ سجلِّ نشاط `settings_updated` بملخص `public_page` — ولا يوجد أي صف بهذا النوع لحضانة الديمو في `activity_log` إطلاقًا. غيابه + غياب أي ملف بذرة في الريبو يذكر `nounou-demo` يثبتان أن التفعيل لم يمر بالتطبيق ولا ببذرة محفوظة، بل بـSQL مباشر.

**للتكرار الآمن مستقبلًا:** التفعيل من داخل التطبيق (بطاقة الصفحة العامة
في الإعدادات) هو الطريق المفضل — يكتب سجل النشاط تلقائيًا. الـSQL المباشر
يبقى للطوارئ فقط ويُسجَّل هنا في نفس الخطوة.
