-- Capstone Coach v1 | clean Supabase project | run once as postgres
-- One transaction. An incompatible existing schema causes a rollback.
begin;
set local search_path = public, extensions, pg_catalog;
create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create schema coach_private;
revoke all on schema coach_private from public, anon, authenticated;
grant usage on schema coach_private to authenticated;
grant usage on schema public to authenticated, anon;
create type public.coach_role as enum ('student','supervisor','admin');
create type public.coach_stage as enum ('draft','submitted','changes_requested','approved');
create type public.coach_task_state as enum ('todo','in_progress','done');
create table public.departments (
 id uuid primary key default gen_random_uuid(), name text unique not null check (btrim(name)<>'')
);
create table public.academic_sessions (
 id uuid primary key default gen_random_uuid(), label text unique not null,
 starts_on date, ends_on date, check (ends_on >= starts_on)
);
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '' check(length(full_name)<=150),
 role coach_role not null default 'student',
 registration_no text unique, department_id uuid references departments,
 created_at timestamptz not null default now()
);
create function coach_private.new_profile() returns trigger language plpgsql security definer
 set search_path='' as $$
begin
 insert into public.profiles(id) values(new.id) on conflict do nothing;
 return new;
end $$;
create trigger coach_new_user after insert on auth.users for each row execute function coach_private.new_profile();
insert into profiles(id) select id from auth.users on conflict do nothing;

create table public.projects (
 id uuid primary key default gen_random_uuid(), title text not null check(length(btrim(title)) between 1 and 200),
 abstract text not null default '', domain text, created_by uuid not null references profiles,
 supervisor_id uuid references profiles, department_id uuid references departments,
 session_id uuid references academic_sessions, status coach_stage not null default 'draft',
 created_at timestamptz not null default now(), archived_at timestamptz,
 check (supervisor_id<>created_by)
);
create table public.project_members (
 project_id uuid references projects, student_id uuid references profiles,
 slot smallint not null check(slot between 1 and 3), joined_at timestamptz not null default now(),
 active boolean not null default true, primary key(project_id,student_id), unique(project_id,slot)
);
create unique index one_active_project_per_student on project_members(student_id) where active;
create table public.project_invitations (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 recipient uuid not null references profiles, kind coach_role not null check(kind<>'admin'),
 sent_at timestamptz not null default now(), answered_at timestamptz, accepted boolean,
 check ((accepted is null)=(answered_at is null))
);
create unique index pending_invite on project_invitations(project_id,recipient) where accepted is null;
create unique index pending_supervisor on project_invitations(project_id) where accepted is null and kind='supervisor';

create table public.defence_stages (
 number smallint primary key check(number between 1 and 4), name text unique not null
);
insert into defence_stages select n,'Defence '||n from generate_series(1,4) n;
create table public.milestones (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 stage smallint not null references defence_stages, due_at timestamptz, requirements text,
 unique(project_id,stage), unique(project_id,id)
);
create table public.tasks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 milestone_id uuid, title text not null check(length(btrim(title)) between 1 and 250), description text,
 created_by uuid not null default auth.uid() references profiles, assignee_id uuid,
 status coach_task_state not null default 'todo', priority smallint not null default 2 check(priority between 1 and 3),
 due_at timestamptz, created_at timestamptz not null default now(), unique(project_id,id),
 foreign key(project_id,milestone_id) references milestones(project_id,id),
 foreign key(project_id,assignee_id) references project_members(project_id,student_id)
);
create table public.subtasks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, task_id uuid not null,
 title text not null check(btrim(title)<>''), done boolean not null default false,
 foreign key(project_id,task_id) references tasks(project_id,id) on delete cascade
);
create table public.documents (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 uploaded_by uuid not null default auth.uid() references profiles,
 category text not null check(category in ('proposal','research','slides','milestone','other')),
 filename text not null check(length(filename) between 1 and 255),
 object_path text not null unique, created_at timestamptz not null default now(), unique(project_id,id),
 check(split_part(object_path,'/',1)=project_id::text and split_part(object_path,'/',2)=uploaded_by::text)
);
create table public.proposal_versions (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 version_no integer not null check(version_no>0), document_id uuid not null unique,
 submitted_by uuid not null references profiles, submitted_at timestamptz not null default now(),
 title text not null, abstract text not null, unique(project_id,version_no), unique(project_id,id),
 foreign key(project_id,document_id) references documents(project_id,id)
);
create table public.proposal_reviews (
 id uuid primary key default gen_random_uuid(), project_id uuid not null,
 version_id uuid not null unique, reviewer_id uuid not null references profiles,
 decision coach_stage not null check(decision in ('approved','changes_requested')),
 feedback text not null, reviewed_at timestamptz not null default now(),
 check(decision='approved' or btrim(feedback)<>''),
 foreign key(project_id,version_id) references proposal_versions(project_id,id)
);
create table public.milestone_submissions (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, milestone_id uuid not null,
 document_id uuid not null unique, submitted_by uuid not null default auth.uid() references profiles,
 submitted_at timestamptz not null default now(), unique(project_id,id),
 foreign key(project_id,milestone_id) references milestones(project_id,id),
 foreign key(project_id,document_id) references documents(project_id,id)
);
create table public.rubric_criteria (
 id uuid primary key default gen_random_uuid(), stage smallint not null references defence_stages,
 label text not null, max_marks numeric(7,2) not null check(max_marks>0), unique(stage,label)
);
create table public.evaluations (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, submission_id uuid not null,
 reviewer_id uuid not null default auth.uid() references profiles, comments text,
 evaluated_at timestamptz not null default now(), unique(submission_id,reviewer_id),unique(project_id,id),
 foreign key(project_id,submission_id) references milestone_submissions(project_id,id)
);
create table public.rubric_scores (
 project_id uuid not null, evaluation_id uuid not null, criterion_id uuid references rubric_criteria,
 marks numeric(7,2) not null check(marks>=0), primary key(evaluation_id,criterion_id),
 foreign key(project_id,evaluation_id) references evaluations(project_id,id)
);
create table public.meetings (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 scheduled_by uuid not null default auth.uid() references profiles, starts_at timestamptz not null,
 agenda text not null, minutes text, action_items text
);
create table public.messages (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 sender_id uuid not null default auth.uid() references profiles, body text not null check(length(btrim(body)) between 1 and 5000),
 sent_at timestamptz not null default now()
);
create table public.feedback (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 author_id uuid not null default auth.uid() references profiles, document_id uuid, body text not null check(btrim(body)<>''),
 created_at timestamptz not null default now(), foreign key(project_id,document_id) references documents(project_id,id)
);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), recipient_id uuid not null references profiles,
 project_id uuid references projects, body text not null, created_at timestamptz not null default now(),
 read_at timestamptz
);
create index inbox on notifications(recipient_id,created_at desc);
create index conversation on messages(project_id,sent_at desc);
create index task_deadlines on tasks(project_id,due_at);
create index supervisor_projects on projects(supervisor_id);
create index invited_user on project_invitations(recipient);
create index student_projects on project_members(student_id,project_id);

-- AI data stays tied to the project and the source file. Choose embedding dimensions with the model.
create table public.document_chunks (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, document_id uuid not null,
 chunk_no integer not null check(chunk_no>=0), page_no integer check(page_no>0), content text not null,
 model text not null, embedding extensions.vector not null, unique(document_id,model,chunk_no),
 foreign key(project_id,document_id) references documents(project_id,id)
);
create table public.research_history (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 user_id uuid not null references profiles, question text not null, answer text not null,
 citations jsonb not null default '[]', created_at timestamptz not null default now()
);
create table public.viva_sessions (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references projects,
 user_id uuid not null references profiles, stage smallint not null references defence_stages,
 created_at timestamptz not null default now(), unique(project_id,user_id,id)
);
create table public.viva_responses (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, user_id uuid not null, session_id uuid not null,
 question text not null, answer text, feedback text, created_at timestamptz not null default now(),
 foreign key(project_id,user_id,session_id) references viva_sessions(project_id,user_id,id)
);
create table public.presentation_reviews (
 id uuid primary key default gen_random_uuid(), project_id uuid not null, user_id uuid not null references profiles,
 document_id uuid not null, report jsonb not null, created_at timestamptz not null default now(),
 foreign key(project_id,document_id) references documents(project_id,id)
);
-- Policy helpers use the request identity and never accept a caller-specified acting role.
create function coach_private.member(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.project_members where project_id=p and student_id=auth.uid() and active)
$$;
create function coach_private.supervises(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.projects where id=p and supervisor_id=auth.uid() and archived_at is null)
$$;
create function coach_private.can_read(p uuid) returns boolean language sql stable security definer set search_path='' as $$
 select coach_private.member(p) or coach_private.supervises(p)
$$;
create function coach_private.peer(person uuid) returns boolean language sql stable security definer set search_path='' as $$
 select person=auth.uid() or exists (
 select from public.projects p where coach_private.can_read(p.id) and
 (p.supervisor_id=person or exists(select from public.project_members m where m.project_id=p.id and m.student_id=person and m.active)))
$$;
create function coach_private.check_score() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not exists (select from public.evaluations e join public.milestone_submissions s on e.submission_id=s.id
  join public.milestones m on m.id=s.milestone_id join public.rubric_criteria r on r.stage=m.stage
  where e.id=new.evaluation_id and r.id=new.criterion_id and new.marks<=r.max_marks) then
  raise exception 'Criterion or marks invalid for this defence';
 end if;
 return new;
end $$;
create trigger validate_score before insert or update on rubric_scores for each row execute function coach_private.check_score();

-- Only these application tables are altered. No blanket grants over other schemas or apps.
do $$
declare t text;
begin
 foreach t in array array['departments','academic_sessions','profiles','projects','project_members',
 'project_invitations','defence_stages','milestones','tasks','subtasks','documents','proposal_versions',
 'proposal_reviews','milestone_submissions','rubric_criteria','evaluations','rubric_scores','meetings',
 'messages','feedback','notifications','document_chunks','research_history','viva_sessions','viva_responses','presentation_reviews'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  execute format('grant select,insert,update,delete on public.%I to service_role',t);
 end loop;
 foreach t in array array['departments','academic_sessions','rubric_criteria','defence_stages'] loop
  execute format('create policy lookup on public.%I for select to authenticated using (true)',t);
 end loop;
 foreach t in array array['project_members','milestones','tasks','documents','proposal_versions',
 'proposal_reviews','milestone_submissions','evaluations','rubric_scores','meetings','messages','feedback'] loop
  execute format('create policy team_read on public.%I for select to authenticated using (coach_private.can_read(project_id))',t);
 end loop;
 foreach t in array array['research_history','viva_sessions','viva_responses','presentation_reviews'] loop
  execute format('create policy personal_read on public.%I for select to authenticated using (user_id=(select auth.uid()) and coach_private.member(project_id))',t);
  execute format('create index on public.%I(user_id,project_id)',t);
 end loop;
end $$;
revoke select on document_chunks from authenticated;
create policy ai_worker on document_chunks for all to service_role using(true) with check(true);
create policy own_team on profiles for select to authenticated using(coach_private.peer(id));
grant update(full_name) on profiles to authenticated;
create policy own_name on profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy assigned on projects for select to authenticated using(coach_private.can_read(id));
grant update(title,abstract,domain) on projects to authenticated;
create policy edit_draft on projects for update to authenticated using (
 created_by=(select auth.uid()) and archived_at is null and status in ('draft','changes_requested')) with check (
 created_by=(select auth.uid()) and archived_at is null and status in ('draft','changes_requested'));
create policy invite_read on project_invitations for select to authenticated using (
 recipient=(select auth.uid()) or coach_private.member(project_id));
create policy inbox_read on notifications for select to authenticated using(recipient_id=(select auth.uid()));
grant update(read_at) on notifications to authenticated;
create policy inbox_update on notifications for update to authenticated using(recipient_id=(select auth.uid())) with check (recipient_id=(select auth.uid()));
grant update(due_at,requirements) on milestones to authenticated;
create policy schedule on milestones for update to authenticated using(coach_private.supervises(project_id)) with check (coach_private.supervises(project_id));
grant insert(project_id,milestone_id,title,description,assignee_id,status,priority,due_at),
 update(milestone_id,title,description,assignee_id,status,priority,due_at),delete on tasks to authenticated;
create policy add_task on tasks for insert to authenticated with check(coach_private.can_read(project_id) and created_by=(select auth.uid()));
create policy edit_task on tasks for update to authenticated using(coach_private.can_read(project_id)) with check (coach_private.can_read(project_id));
create policy remove_task on tasks for delete to authenticated using(coach_private.can_read(project_id) and created_by=(select auth.uid()));
grant insert(project_id,task_id,title,done),update(title,done),delete on subtasks to authenticated;
create policy work on subtasks for all to authenticated using(coach_private.can_read(project_id)) with check(coach_private.can_read(project_id));
grant insert(project_id,body) on messages to authenticated;
create policy send on messages for insert to authenticated with check(sender_id=(select auth.uid()) and coach_private.can_read(project_id));
grant insert(project_id,document_id,body) on feedback to authenticated;
create policy comment_on_work on feedback for insert to authenticated with check(author_id=(select auth.uid()) and coach_private.supervises(project_id));
grant insert(project_id,starts_at,agenda,minutes,action_items),update(starts_at,agenda,minutes,action_items) on meetings to authenticated;
create policy schedule on meetings for insert to authenticated with check(scheduled_by=(select auth.uid()) and coach_private.supervises(project_id));
create policy edit on meetings for update to authenticated using(coach_private.supervises(project_id)) with check (coach_private.supervises(project_id));
grant insert(project_id,milestone_id,document_id) on milestone_submissions to authenticated;
create policy submit on milestone_submissions for insert to authenticated with check(
 coach_private.member(project_id) and submitted_by=(select auth.uid()) and exists(
 select from public.documents d where d.id=milestone_submissions.document_id and d.category='milestone'));
grant insert(project_id,submission_id,comments) on evaluations to authenticated;
create policy evaluate on evaluations for insert to authenticated with check(coach_private.supervises(project_id) and reviewer_id=(select auth.uid()));
grant insert(project_id,evaluation_id,criterion_id,marks) on rubric_scores to authenticated;
create policy score on rubric_scores for insert to authenticated with check(coach_private.supervises(project_id)
 and exists(select from public.evaluations e where e.id=rubric_scores.evaluation_id and e.reviewer_id=(select auth.uid())));

-- One private bucket, with immutable uploads and project-specific paths.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('coach-documents','coach-documents',false,20971520,array['application/pdf',
 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
 'application/vnd.openxmlformats-officedocument.presentationml.presentation']);
create function coach_private.path_allowed(path text,writing boolean) returns boolean language plpgsql stable security definer set search_path='' as $$
declare p uuid;
begin
 if path !~ '^[a-f0-9-]{36}/[a-f0-9-]{36}/[a-f0-9-]{36}\.(pdf|docx|pptx)$' then return false; end if;
 p:=split_part(path,'/',1)::uuid;
 return coach_private.can_read(p) and (not writing or split_part(path,'/',2)=auth.uid()::text);
exception when invalid_text_representation then return false;
end $$;
create policy coach_read on storage.objects for select to authenticated using(
 bucket_id='coach-documents' and coach_private.path_allowed(name,false));
create policy coach_upload on storage.objects for insert to authenticated with check(
 bucket_id='coach-documents' and coach_private.path_allowed(name,true));
grant insert(project_id,filename,category,object_path) on documents to authenticated;
create policy register_upload on documents for insert to authenticated with check(
 uploaded_by=(select auth.uid()) and coach_private.path_allowed(object_path,true)
 and exists(select from storage.objects o where o.bucket_id='coach-documents' and o.name=documents.object_path));
-- All state transitions lock a project row, so simultaneous submissions, decisions and joins serialize.
create function coach_private.create_project(p_title text,p_abstract text) returns uuid
 language plpgsql security definer set search_path='' as $$
declare pid uuid; u uuid:=auth.uid();
begin
 if not exists(select from public.profiles where id=u and role='student') then raise exception 'Student required' using errcode='42501'; end if;
 insert into public.projects(title,abstract,created_by) values(p_title,p_abstract,u) returning id into pid;
 insert into public.project_members(project_id,student_id,slot) values(pid,u,1);
 insert into public.milestones(project_id,stage) select pid,number from public.defence_stages;
 return pid;
end $$;

create function coach_private.invite(p_project uuid,p_email text,p_kind public.coach_role) returns uuid
 language plpgsql security definer set search_path='' as $$
declare p public.projects; target uuid; invitation uuid;
begin
 select * into p from public.projects where id=p_project and archived_at is null and created_by=auth.uid() for update;
 if not found or p_kind='admin' or p.status<>'draft' or (p_kind='supervisor' and p.supervisor_id is not null) then
  raise exception 'Only the owner of a draft may invite an eligible participant' using errcode='42501';
 end if;
 select a.id into target from auth.users a join public.profiles f on f.id=a.id
 where lower(a.email)=lower(btrim(p_email)) and a.email_confirmed_at is not null and f.role=p_kind and a.id<>auth.uid();
 if target is null then raise exception 'No eligible recipient'; end if;
 insert into public.project_invitations(project_id,recipient,kind) values(p_project,target,p_kind) returning id into invitation;
 insert into public.notifications(recipient_id,project_id,body) values(target,p_project,'Project invitation: '||p.title);
 return invitation;
end $$;
create function coach_private.respond(p_invitation uuid,p_accept boolean) returns void
 language plpgsql security definer set search_path='' as $$
declare i public.project_invitations; p public.projects; available smallint;
begin
 select * into i from public.project_invitations where id=p_invitation and recipient=auth.uid() and accepted is null;
 if not found or p_accept is null then raise exception 'No open invitation' using errcode='42501'; end if;
 select * into p from public.projects where id=i.project_id and archived_at is null for update;
 if not found or not exists(select from public.profiles where id=i.recipient and role=i.kind) then raise exception 'Invitation no longer valid'; end if;
 update public.project_invitations set accepted=p_accept,answered_at=now() where id=i.id and accepted is null;
 if not found then raise exception 'Invitation already handled'; end if;
 if not p_accept then return; end if;
 if p.status<>'draft' then raise exception 'Team is locked after submission'; end if;
 if i.kind='student' then
  select n into available from generate_series(1,3) n where not exists(
  select from public.project_members where project_id=p.id and slot=n) order by n limit 1;
  if available is null then raise exception 'Team is full'; end if;
  insert into public.project_members(project_id,student_id,slot) values(p.id,i.recipient,available);
 elsif i.kind='supervisor' and p.supervisor_id is null then
  update public.projects set supervisor_id=i.recipient where id=p.id;
 else raise exception 'Supervisor already assigned'; end if;
end $$;
create function coach_private.submit_proposal(p_project uuid,p_document uuid) returns uuid
 language plpgsql security definer set search_path='' as $$
declare p public.projects; v uuid;
begin
 select * into p from public.projects where id=p_project and archived_at is null for update;
 if not found or not coach_private.member(p.id) then raise exception 'Membership required' using errcode='42501'; end if;
 if p.supervisor_id is null or p.status not in ('draft','changes_requested') then raise exception 'Not ready for submission'; end if;
 if not exists(select from public.documents where id=p_document and project_id=p.id and category='proposal') then
  raise exception 'Select a proposal file belonging to this project'; end if;
 insert into public.proposal_versions(project_id,version_no,document_id,submitted_by,title,abstract)
 select p.id,coalesce(max(version_no),0)+1,p_document,auth.uid(),p.title,p.abstract from public.proposal_versions
 where project_id=p.id returning id into v;
 update public.projects set status='submitted' where id=p.id;
 insert into public.notifications(recipient_id,project_id,body) values(p.supervisor_id,p.id,'Proposal submitted: '||p.title);
 return v;
end $$;
create function coach_private.review_proposal(p_version uuid,p_decision public.coach_stage,p_feedback text) returns uuid
 language plpgsql security definer set search_path='' as $$
declare p public.projects; r uuid;
begin
 select * into p from public.projects where id=(select project_id from public.proposal_versions where id=p_version)
 and supervisor_id=auth.uid() and archived_at is null for update;
 if not found then raise exception 'Assigned supervisor required' using errcode='42501'; end if;
 if p.status<>'submitted' or p_version<>(select id from public.proposal_versions where project_id=p.id order by version_no desc limit 1)
 then raise exception 'No pending review for that version'; end if;
 insert into public.proposal_reviews(project_id,version_id,reviewer_id,decision,feedback)
 values(p.id,p_version,auth.uid(),p_decision,p_feedback) returning id into r;
 update public.projects set status=p_decision where id=p.id;
 insert into public.notifications(recipient_id,project_id,body)
 select student_id,p.id,'Proposal '||p_decision::text||': '||p.title from public.project_members where project_id=p.id and active;
 return r;
end $$;

-- Least-privilege Data API entry points. Privileged implementations remain outside exposed schemas.
create function public.coach_create_project(p_title text,p_abstract text) returns uuid language sql security invoker set search_path=''
 as $$ select coach_private.create_project(p_title,p_abstract) $$;
create function public.coach_invite(p_project uuid,p_email text,p_kind public.coach_role) returns uuid language sql security invoker set search_path=''
 as $$ select coach_private.invite(p_project,p_email,p_kind) $$;
create function public.coach_respond(p_invitation uuid,p_accept boolean) returns void language sql security invoker set search_path=''
 as $$ select coach_private.respond(p_invitation,p_accept) $$;
create function public.coach_submit_proposal(p_project uuid,p_document uuid) returns uuid language sql security invoker set search_path=''
 as $$ select coach_private.submit_proposal(p_project,p_document) $$;
create function public.coach_review_proposal(p_version uuid,p_decision public.coach_stage,p_feedback text) returns uuid language sql security invoker set search_path=''
 as $$ select coach_private.review_proposal(p_version,p_decision,p_feedback) $$;

-- No student data returned. The API must see this migration and its private bucket.
create function coach_private.is_ready() returns boolean language sql stable security definer set search_path='' as $$
 select (select count(*) from public.defence_stages)=4
 and exists(select from storage.buckets where id='coach-documents' and not public)
 and exists(select from pg_catalog.pg_extension where extname='vector')
 and exists(select from pg_catalog.pg_trigger where tgname='coach_new_user' and tgrelid='auth.users'::regclass and tgenabled<>'D')
$$;
create function public.coach_ready() returns boolean language sql stable security invoker set search_path=''
 as $$ select coach_private.is_ready() $$;
revoke execute on all functions in schema coach_private from public,anon,authenticated;
grant execute on all functions in schema coach_private to authenticated;
revoke execute on function coach_private.new_profile(),coach_private.check_score() from authenticated;
grant usage on schema coach_private to anon;
grant execute on function coach_private.is_ready() to anon;
revoke all on function public.coach_ready() from public,anon,authenticated;
grant execute on function public.coach_ready() to anon,authenticated;
do $$
declare f regprocedure;
begin
 foreach f in array array['public.coach_create_project(text,text)'::regprocedure,
 'public.coach_invite(uuid,text,public.coach_role)'::regprocedure,'public.coach_respond(uuid,boolean)'::regprocedure,
 'public.coach_submit_proposal(uuid,uuid)'::regprocedure,'public.coach_review_proposal(uuid,public.coach_stage,text)'::regprocedure] loop
  execute format('revoke all on function %s from public,anon,authenticated',f);
  execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
create index on public.documents(project_id,created_at desc);
create index on public.proposal_reviews(project_id,reviewed_at desc);
create index on public.milestone_submissions(project_id,milestone_id);
create index on public.meetings(project_id,starts_at);
create index on public.feedback(project_id,created_at);
create index on public.subtasks(project_id,task_id);
create index on public.document_chunks(project_id,model);
create index on public.tasks(project_id,assignee_id);
create index on public.tasks(project_id,milestone_id);
create index on public.projects(created_by);
create index on public.documents(uploaded_by);
create index on public.notifications(project_id);
create index on public.project_invitations(project_id);
create index on public.proposal_versions(submitted_by);
create index on public.proposal_reviews(reviewer_id);
create index on public.rubric_scores(criterion_id);
create index on public.viva_responses(project_id,user_id,session_id);
create index on public.presentation_reviews(project_id,document_id);
create index on public.evaluations(project_id,submission_id);
create index on public.rubric_scores(project_id,evaluation_id);
notify pgrst, 'reload schema';
commit;
