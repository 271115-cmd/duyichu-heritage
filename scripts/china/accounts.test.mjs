import {createAccounts} from './accounts.mjs';
import assert from 'node:assert/strict';
const origin='https://preview.invalid',email='user@example.invalid';
let code,cookie='',enabled=false;
const app=createAccounts({origin,filename:':memory:',from:'test@example.invalid',
 send:async m=>{assert.equal(m.to,email);code=m.text.match(/\b\d{6}\b/)[0]},
 allow:async()=>enabled});
async function call(action,data={},status=200){
 const response=await app.handle(new Request(origin+'/api/auth/'+action,{
  method:action==='me'?'GET':'POST',headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},
  body:action==='me'?undefined:JSON.stringify({email,...data})}));
 const body=await response.json();
 assert.equal(response.status,status,action+': '+body.error);
 assert.ok(!body.code);
 if(response.headers.has('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
 return body;
}
try{
 await call('send-code',{},403); enabled=true;
 await call('send-code');assert.ok(code);
 await call('register',{first:'Test',last:'User',code,consent:true,password:'Staging-Only9!'});
 assert.equal((await call('me')).user.email,email);
 await call('logout');assert.equal((await call('me')).user,null);
 await call('login',{password:'Staging-Only9!'});
 code=null;await call('request-reset');assert.ok(code);
 await call('reset',{code,password:'Staging-Only8!'});
 assert.equal((await call('me')).user,null);
 await call('login',{password:'Staging-Only8!'});await call('delete');
 assert.equal((await call('me')).user,null);
 console.log('Account lifecycle passed using temporary SQLite and test-only mail');
}finally{app.close()}
