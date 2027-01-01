import test from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import { once } from 'node:events'
import { createServer } from 'node:http'
// Never load .env or call a real project in this test.
const mock = createServer((req,res) => {
  res.setHeader('Content-Type','application/json')
  const reply = (code, payload) => {res.statusCode=code;res.end(JSON.stringify(payload))}
  const path = req.url.split('?')[0]
  if (path === '/rest/v1/rpc/coach_ready') return reply(200,true)
  if (req.headers.authorization !== 'Bearer test-token') return reply(401,{ message:'unauthorized' })
  if (path === '/auth/v1/user') return reply(200,{ id:'fake-user',role:'authenticated',aud:'authenticated' })
  if (path === '/rest/v1/profiles' && req.url.includes('id=eq.fake-user')) return reply(200,{id:'fake-user',role:'student'})
  if (path === '/rest/v1/projects') return reply(200,[{title:'Demo'}])
  if (path === '/rest/v1/rpc/coach_create_project') return reply(200,'project-id')
  reply(500,{message:'Unexpected route'})
})
mock.listen(0,'127.0.0.1')
await once(mock,'listening')
Object.assign(process.env,{ SUPABASE_URL:'http://127.0.0.1:'+mock.address().port, SUPABASE_PUBLISHABLE_KEY:'test-key',
  SUPABASE_SECRET_KEY:'',AI_SERVICE_URL:'http://127.0.0.1:1',NODE_ENV:'test',FRONTEND_ORIGIN:'http://localhost:5173' })
const {createCoachRouter}=await import('../../src/routes/coach.routes.js')
const app=express()
app.use(express.json())
app.use('/api',createCoachRouter({ai: async()=>({reachable:false})}))
app.use('/bad',createCoachRouter({db:{rpc(){throw Error('offline')}},ai:async()=>({reachable:true})}))
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const headers={Authorization:'Bearer test-token','Content-Type':'application/json'}
try {
  await test('DB available, AI down',async()=>{const r=await fetch(base+'/api/health/ready');assert.equal(r.status,200);assert.equal((await r.json()).status,'degraded')})
  await test('DB failure returns 503',async()=>assert.equal((await fetch(base+'/bad/health/ready')).status,503))
  await test('Anonymous denied',async()=>assert.equal((await fetch(base+'/api/me')).status,401))
  await test('Invalid token denied',async()=>assert.equal((await fetch(base+'/api/me',{headers:{Authorization:'Bearer invalid'}})).status,401))
  await test('User-scoped profile',async()=>assert.equal((await (await fetch(base+'/api/me',{headers})).json()).data.role,'student'))
  await test('User-scoped projects',async()=>assert.equal((await (await fetch(base+'/api/projects',{headers})).json()).data[0].title,'Demo'))
  await test('Empty title denied',async()=>assert.equal((await fetch(base+'/api/projects',{method:'POST',headers,body:'{}'})).status,400))
  await test('RPC creates project',async()=>assert.equal((await fetch(base+'/api/projects',{method:'POST',headers,body:'{"title":"Demo"}'})).status,201))
} finally {server.close();mock.close()}
