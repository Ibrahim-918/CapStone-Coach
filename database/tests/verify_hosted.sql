-- Read only. Expect ready=true, 26 tables, 26 with RLS and no missing profiles.
with app as (
 select relname,relrowsecurity from pg_catalog.pg_class
 where relnamespace='public'::regnamespace and relkind='r' and relname=any(array[
 'departments','academic_sessions','profiles','projects','project_members','project_invitations',
 'defence_stages','milestones','tasks','subtasks','documents','proposal_versions','proposal_reviews',
 'milestone_submissions','rubric_criteria','evaluations','rubric_scores','meetings','messages','feedback',
 'notifications','document_chunks','research_history','viva_sessions','viva_responses','presentation_reviews'])
)
select public.coach_ready() as ready,count(*) as tables,count(*) filter(where relrowsecurity) as with_rls,
 (select count(*) from auth.users a left join public.profiles p on p.id=a.id where p.id is null) as missing_profiles,
 (select count(*) from storage.buckets where id='coach-documents' and not public) as private_bucket_count
from app;
