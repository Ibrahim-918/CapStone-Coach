-- Read only. For the clean project in the screenshots. Review unexpected results before proceeding.
select
 (select array_agg(tablename) from pg_tables where schemaname='public') as existing_tables,
 (select count(*) from auth.users) as auth_users,
 (select count(*) from storage.buckets where id='coach-documents') as existing_bucket,
 (select count(*) from pg_policies where schemaname='storage' and tablename='objects') as existing_storage_policies,
 (select extnamespace::regnamespace::text from pg_extension where extname='vector') as vector_schema,
 to_regnamespace('coach_private') as existing_app_schema;
