// Run against an empty in-memory PostgreSQL instance. No live credentials.
import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const db=new PGlite()
const a='00000000-0000-4000-8000-000000000001',b='00000000-0000-4000-8000-000000000002'
await db.exec(`create role authenticated nologin;
create role anon nologin;
create schema auth;
create table auth.users(id uuid primary key);
insert into auth.users values ('${a}'),('${b}');
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated;`)
await db.exec(readFileSync(new URL('../database/scores.sql',import.meta.url),'utf8'))
const login=async id=>db.exec(`reset role; set role authenticated; set request.jwt.claim.sub='${id}'`)
const list=async()=> (await db.query('select id, matched, total, saved_at from public.resume_scores')).rows
const add=()=>db.exec('insert into public.resume_scores (matched,total) values (6,8)')
await login(a);await add()
const [row]=await list();assert.equal(row.matched,6)
await login(b);assert.deepEqual(await list(),[])
await db.query('delete from public.resume_scores where id=$1',[row.id])
await assert.rejects(db.exec(`insert into public.resume_scores(owner_id,matched,total) values ('${a}',1,2)`),{code:'42501'})
await assert.rejects(db.exec('update public.resume_scores set total=9'),{code:'42501'})
await assert.rejects(db.exec('insert into public.resume_scores(matched,total) values(10,1)'),{code:'23514'})
await add();assert.equal((await list()).length,1)
await login(a);assert.equal((await list())[0].id,row.id)
await db.query('delete from public.resume_scores where id=$1',[row.id])
assert.deepEqual(await list(),[])
await db.exec('reset role;set role anon')
await assert.rejects(list(),{code:'42501'})
await assert.rejects(add(),{code:'42501'})
await db.exec('reset role')
await db.query('delete from auth.users where id=$1',[b])
await login(b);assert.deepEqual(await list(),[])
await db.close()
console.log('PASS • two-user row isolation, owner spoof, guest restrictions, invalid counts, update denial, delete and cascade')
