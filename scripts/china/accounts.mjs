// Server-only adapter. No listener and no credentials in the static build.
// The host must supply its approved mail delivery and abuse-prevention functions.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const schema=name=>readFileSync(new URL('../../db/'+name+'.sql',import.meta.url),'utf8');
export function createAccounts({filename,origin,send,from,allow}){
 if(!filename||!origin?.startsWith('https://')||!from||typeof send!=='function'||typeof allow!=='function')throw Error('Configure database, https origin, mail and risk checks first');
 const db=new DatabaseSync(filename);
 db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 3000;');
 db.exec(schema('schema'));
 if(!db.prepare("SELECT name FROM pragma_table_info('users') WHERE name='consent_at'").get())db.exec(schema('schema-v2'));
 const DB={
  prepare(sql){
   const stmt=db.prepare(sql);
   return {bind(...args){return {first:()=>stmt.get(...args)??null,run:()=>stmt.run(...args)}}}
  },
  batch(commands){
   db.exec('BEGIN IMMEDIATE');
   try{const results=commands.map(c=>c.run());db.exec('COMMIT');return results}
   catch(e){db.exec('ROLLBACK');throw e}
  }
 };
 const env={DB,EMAIL:{send},EMAIL_FROM:from};
 const endpoints=['me','check','send-code','register','login','logout','request-reset','reset','delete'];
 const reject=status=>Response.json({error:'unavailable'},{status,headers:{'Cache-Control':'no-store'}});
 async function handle(request){
  const u=new URL(request.url);
  const route=u.pathname.split('/').at(-1);
  if(u.origin!==origin||!endpoints.includes(route)||u.pathname!=='/api/auth/'+route)return reject(404);
  if(request.method!==(route==='me'?'GET':'POST'))return reject(405);
  if(route!=='me'&&(request.headers.get('Origin')!==origin||request.headers.get('Content-Type')?.split(';')[0]!=='application/json'))return reject(403);
  try{
   if(!(await allow(request.clone(),route)))return reject(403);
   const mod=await import('../../functions/api/auth/'+route+'.js');
   return await (route==='me'?mod.onRequestGet:mod.onRequestPost)({request,env});
  }catch{return reject(500)}
 }
 return {handle,close:()=>db.close()};
}
