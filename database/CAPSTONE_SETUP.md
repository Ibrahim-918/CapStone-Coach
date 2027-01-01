# Capstone Coach database and API

The hosted project already has both migrations. Do not reapply the SQL files on it. The filenames match the Supabase migration history. The Express router uses the existing user client and FastAPI client. No credentials are included.

## Verify the existing project

Run database/tests/verify_hosted.sql in the Supabase SQL Editor. Expect ready=true, 26 tables, 26 protected tables, zero missing profiles and one private bucket. Check that the sign-in provider and redirect allowlist match the final web and mobile URLs before implementing the sign-in screens.

## Set up a separate, empty Supabase project

1. Run database/tests/preflight.sql in the SQL Editor. Review any existing tables, coach_private schema, coach-documents bucket or Storage policies first. Existing Auth users receive a student profile. The vector extension may be absent or installed in extensions.
2. Apply database/migrations/*.sql once in filename order as postgres. Use a single migration mechanism. Keep coach_private outside exposed API schemas. The second migration restricts client execution of the dashboard event trigger if present and adds foreign-key indexes.
3. Run the verification query above. Never run the offline test fixtures against hosted projects.

## Connect the existing Express application

In backend/.env, set SUPABASE_URL to the project URL and SUPABASE_PUBLISHABLE_KEY to the publishable key from that same project. Use your own values locally. No secret key is needed for the shipped routes. Preserve existing settings for PORT, FRONTEND_ORIGIN and AI_SERVICE_URL. Never add a secret key to the frontend, mobile app or Git.

From backend/ in your project, run the following.

```powershell
npm ci
node --test tests/integration/coach.test.mjs
npm run dev
```

In a second terminal inside backend/ run the read-only checks.

```powershell
node --env-file=.env ../scripts/check-supabase.mjs
```

Expect five PASS lines. A 503 on GET /api/health/ready means the database RPC failed or returned false. Check the URL, publishable key, Data API schema exposure and migration. A degraded response with checks.supabase.ready true means the AI service is offline. GET /api/health only checks that Express is alive.

## Identity and API

Sign in with Supabase Auth on web or mobile and use the resulting access token as the Bearer token. The new Express routes verify the user with Supabase Auth and forward the user's token for database policies. GET /api/me returns the profile, GET /api/projects returns visible projects, and POST /api/projects accepts a title and optional abstract. Profile names start blank. A user can edit their own full_name. Roles and registration numbers are managed by trusted staff only. No UI or sign-in screens are bundled.

After checking the person's identity, a trusted operator may promote an existing account in the SQL Editor. Replace the placeholder with the actual Auth UUID. Do this before the supervisor accepts an invitation. Never accept role selection from sign-up metadata.

```sql
update public.profiles set role='supervisor'
where id='REPLACE_WITH_AUTH_UUID'::uuid and role='student'
and not exists (select from public.project_members where student_id=profiles.id and active)
returning id,role;
```

## First demonstration

Use confirmed test accounts. The team owner records an existing FYP, invites the other students and a verified supervisor, and waits for acceptance before submitting. The database creates four milestones. Existing team membership locks after the first submission. Only the assigned supervisor can request revisions or approve the latest pending version. The team sees the complete document and decision history. This flow uses the following authenticated Supabase RPCs, which can also be called from Express via createUserSupabaseClient(token).rpc(name, params).

| Function | Parameters |
| --- | --- |
| coach_create_project | p_title, p_abstract |
| coach_invite | p_project, p_email, p_kind (student or supervisor) |
| coach_respond | p_invitation, p_accept (boolean) |
| coach_submit_proposal | p_project, p_document |
| coach_review_proposal | p_version, p_decision (approved or changes_requested), p_feedback |

Use the private coach-documents bucket. Upload through the authenticated Storage SDK with upsert false. Supply a new path for each version using PROJECT_UUID/UPLOADER_UUID/RANDOM_UUID.pdf or a lowercase docx or pptx extension. Then insert project_id, filename, category and object_path into documents using the same authenticated client. The metadata must match an existing object. Categories are proposal, research, slides, milestone and other. Files are shared with the project and its supervisor. Keep personal materials out of this shared bucket. If registration fails, retry metadata registration for the existing object. Orphan cleanup is an operator task via Storage API.

## Design choices to confirm

- One active project per student, at most three students, one assigned supervisor. Project owners invite existing confirmed accounts. Trusted staff manage exceptions, archival and the release of active memberships in one transaction.
- The four placeholder names are Defence 1 through Defence 4. Update defence_stages, departments, academic_sessions and rubric_criteria with approved university data. Set the official criteria before accepting scores. Marks cannot exceed the criterion maximum. Evaluations and reviews are append-only for normal clients.
- Student-visible work uses team policies. Announcements and invitations are recipient-specific. Project participants can see shared tasks, files, feedback, meetings, group messages and assessments. Admin is a reserved role, with no automatic access to student data. Privileged administration belongs in a separately authorized backend.
- The AI schema stores document chunks, embeddings, research history with citations, mock viva sessions and responses, and slide reviews. Embeddings allow variable dimensions until the model is chosen. Always restrict retrieval by authorized project, model and dimensions. A trusted AI worker must validate membership before writing results. Vector retrieval, AI generation, realtime subscriptions, email delivery, file scanning and user interfaces remain separate feature work.
- The private bucket has a provisional 20 MiB file limit. File content validation and malware scanning should precede processing untrusted files. Keep uploads private.
- The offline test uses embedded PostgreSQL with mock Auth and Storage tables. To repeat it, run npm ci and npm test from database/tests. This must never be run against a hosted database. The API test uses a local HTTP mock. For final acceptance, also run the hosted checks and an end-to-end upload, approval and access isolation test using authorized accounts.
