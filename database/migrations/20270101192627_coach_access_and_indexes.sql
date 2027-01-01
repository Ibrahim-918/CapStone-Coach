-- Event delivery does not require exposing the dashboard's event-trigger function to API clients.
do $$
begin
 if exists (select 1 from pg_proc where oid=to_regprocedure('public.rls_auto_enable()')
       and prorettype='event_trigger'::regtype and pg_get_userbyid(proowner) = current_user) then
  revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
 end if;
end $$;

-- Cover the remaining foreign keys for project joins, staff reports and referential checks.
create index on public.profiles(department_id);
create index on public.projects(session_id);
create index on public.projects(department_id);
create index on public.milestones(stage);
create index on public.tasks(created_by);
create index on public.proposal_versions(project_id,document_id);
create index on public.proposal_reviews(project_id,version_id);
create index on public.milestone_submissions(submitted_by);
create index on public.milestone_submissions(project_id,document_id);
create index on public.evaluations(reviewer_id);
create index on public.meetings(scheduled_by);
create index on public.messages(sender_id);
create index on public.feedback(project_id,document_id);
create index on public.feedback(author_id);
create index on public.document_chunks(project_id,document_id);
create index on public.research_history(project_id);
create index on public.viva_sessions(stage);
