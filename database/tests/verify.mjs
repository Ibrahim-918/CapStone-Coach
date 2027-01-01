import { PGlite } from '@electric-sql/pglite'
import {vector} from '@electric-sql/pglite-pgvector'
import {readFileSync, readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const pg=new PGlite({extensions:{vector}})
const exec=s=>pg.exec(s), q=async(s,...p)=>(await pg.query(s,p)).rows, val=async(s,...p)=>Object.values((await q(s,...p))[0])[0]
let count=0
const eq=(actual,expected)=>{assert.equal(actual,expected);count++}
const denies=async (sql,re=/permission denied|row-level security/i,...p)=>{await assert.rejects(q(sql,...p),re);count++}
try{
await exec(`create schema auth;create schema storage;create role anon;create role authenticated;create role service_role bypassrls;
create table auth.users(id uuid primary key default gen_random_uuid(),email text,email_confirmed_at timestamptz default now());
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text references storage.buckets,name text,primary key(bucket_id,name));
alter table storage.objects enable row level security;
grant usage on schema auth,storage to authenticated,anon;
grant all on storage.objects to authenticated,anon;
insert into auth.users(email) values('prior@test.invalid');`)
const dir = new URL('../migrations/', import.meta.url)
for (const file of readdirSync(dir).filter(f => f.endsWith('.sql')).sort()) {
  await exec(readFileSync(new URL(file,dir),'utf8'))
}
eq(await val('select count(*)::int from profiles'),1)
console.log('Migration applied, backfill OK')
}catch(e){console.error(e.message,e.position,e.where,e.detail,e.hint);process.exit(1)}
try{
const user=async id=>{await exec('reset role; set role authenticated;');await val("select set_config('request.jwt.claim.sub',$1,false)",id)}
const ids=await q("insert into auth.users(email) select 'u'||n||'@test.invalid' from generate_series(1,6) n returning id,email")
const [a,b,c,d,s,t]=ids.map(x=>x.id)
eq(await val('select count(*)::int from profiles'),7)
await q("update profiles set role='supervisor' where id in ($1,$2)",s,t)
await exec('set role anon')
eq(await val('select coach_ready()'),true)
await denies('select * from projects')
await denies("select coach_create_project('hello','there')")
await user(a)
await denies("update profiles set role='admin'")
eq((await q('select * from profiles')).length,1)
const p=await val("select coach_create_project('Capstone Coach','Test')")
eq((await q('select * from milestones')).length,4)
await denies("select coach_create_project('Second','')",/unique constraint/)
const invite=async n=>val("select coach_invite($1,$2,$3)",p,'u'+n+'@test.invalid',n>=5?'supervisor':'student')
const bi=await invite(2),ci=await invite(3),di=await invite(4),si=await invite(5)
await user(d)
await denies("select coach_respond($1,true)",/No open/,bi)
eq((await q('select * from projects')).length,0)
for(let [id,inv] of [[b,bi],[c,ci],[s,si]]){await user(id);await q("select coach_respond($1,true)",inv)}
eq((await q('select * from project_members')).length,3)
await user(d)
await denies("select coach_respond($1,true)",/full/,di)
const other=await val("select coach_create_project('Other','')")
await user(a)
await denies("insert into tasks(project_id,title) values($1,'Intrusion')",undefined,other)
await denies("insert into tasks(project_id,title,assignee_id) values($1,'Wrong student',$2)",/foreign key/,p,d)
await q("insert into tasks(project_id,title,assignee_id) values($1,'Write proposal',$2)",p,b)
const upload=async (category='proposal')=>{
 const path=p+'/'+a+'/'+crypto.randomUUID()+'.pdf'
 await q("insert into storage.objects values('coach-documents',$1)",path)
 return val("insert into documents(project_id,filename,object_path,category) values($1,'test.pdf',$2,$3) returning id",p,path,category)
}
await denies("insert into documents(project_id,filename,object_path,category) values($1,'fake.pdf',$2,'proposal')",undefined,p,p+'/'+a+'/'+crypto.randomUUID()+'.pdf')
const doc=await upload()
const submit=doc=>val('select coach_submit_proposal($1,$2)',p,doc)
const v1=await submit(doc)
await denies('select coach_submit_proposal($1,$2)',/Not ready/,p,doc)
const review=(v,status,comment)=>val('select coach_review_proposal($1,$2,$3)',v,status,comment)
await assert.rejects(review(v1,'approved',''),/supervisor/);count++
await user(t)
eq((await q('select * from proposal_versions')).length,0)
await assert.rejects(review(v1,'approved',''),/supervisor/);count++
await user(d)
eq((await q('select * from storage.objects')).length,0)
eq((await q('select * from tasks')).length,0)
await denies("insert into storage.objects values('coach-documents',$1)",undefined,p+'/'+d+'/'+crypto.randomUUID()+'.pdf')
await user(s)
eq((await q('select * from storage.objects')).length,1)
await review(v1,'changes_requested','Clarify the scope')
await user(a)
const v2=await submit(await upload())
await user(s)
await assert.rejects(review(v1,'approved',''),/pending/);count++
await review(v2,'approved','Good')
await user(b)
eq(await val('select status from projects'),'approved')
eq((await q('select * from proposal_versions')).length,2)
eq((await q('select * from proposal_reviews')).length,2)
eq((await q('select * from notifications where recipient_id<>auth.uid()')).length,0)
await user(a)
const sub=await val("insert into milestone_submissions(project_id,milestone_id,document_id) select $1,id,$2 from milestones where stage=1 returning id",p,await upload('milestone'))
await denies("insert into evaluations(project_id,submission_id) values($1,$2)",undefined,p,sub)
await exec('reset role')
const crit=await val("insert into rubric_criteria(stage,label,max_marks) values(1,'Design',10) returning id")
await user(s)
const ev=await val("insert into evaluations(project_id,submission_id) values($1,$2) returning id",p,sub)
await denies("insert into rubric_scores(project_id,evaluation_id,criterion_id,marks) values($1,$2,$3,11)",/marks invalid/,p,ev,crit)
await q("insert into rubric_scores(project_id,evaluation_id,criterion_id,marks) values($1,$2,$3,9)",p,ev,crit)
await user(a)
eq(await val('select marks::int from rubric_scores'),9)
await denies('update rubric_scores set marks=10')
await exec('reset role')
eq(await val("select count(*)::int from pg_tables where schemaname='public' and rowsecurity"),26)
console.log(count+' checks passed. Local PostgreSQL, simulated Supabase roles, Auth and Storage metadata.')
}catch(e){console.error(e.message,e.where,e.detail,e.hint,e.stack?.split('\n').slice(-3));process.exitCode=1}
finally {await pg.close()}
