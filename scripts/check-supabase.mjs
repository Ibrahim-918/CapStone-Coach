// Run node --env-file=.env ../scripts/check-supabase.mjs from backend/. No private key needed.
const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key,PORT='4000'}=process.env
if(!url||!key) throw new Error('Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY in backend/.env')
const base=new URL(url)
if ((base.protocol!=='https:' || !base.hostname.endsWith('.supabase.co')) &&
    !['localhost','127.0.0.1'].includes(base.hostname)) throw new Error('Expected the Supabase project URL')
if(key.startsWith('sb_secret_')) throw new Error('Use the publishable key only')
const check = async (title,request,accept) => {
  try {
    const r=await request()
    if (await accept(r)) {console.log('PASS',title);return}
    console.error('FAIL',title,'HTTP',r.status)
  } catch {console.error('FAIL',title,'unreachable, timed out, or unexpected response')}
  process.exitCode=1
}
const direct = (path,method='GET')=>fetch(new URL(path,base),{method,headers:{apikey:key,'Content-Type':'application/json'},
  body:method==='POST'?'{}':undefined,redirect:'error',signal:AbortSignal.timeout(8000)})
await check('Auth settings accessible',()=>direct('/auth/v1/settings'),async r=>r.ok && typeof (await r.json()).external==='object')
await check('Database, file bucket and Auth trigger',()=>direct('/rest/v1/rpc/coach_ready','POST'),async r=>r.ok && (await r.json())===true)
await check('Anonymous profile reads denied',()=>direct('/rest/v1/profiles?select=id&limit=1'),r=>[401,403].includes(r.status))
const api=path=>fetch('http://127.0.0.1:'+Number(PORT)+'/api/'+path,{signal:AbortSignal.timeout(9000),redirect:'error'})
await check('Express can reach Supabase',()=>api('health/ready'),async r=>r.ok && (await r.json()).checks?.supabase?.ready===true)
await check('Profile endpoint requires login',()=>api('me'),r=>r.status===401)
