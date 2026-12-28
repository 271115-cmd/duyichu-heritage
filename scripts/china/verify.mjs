// Always rebuild both previews, independent of release environment settings.
import {execFileSync} from 'node:child_process';
const run=(script,args=[],url='https://preview.invalid/')=>execFileSync(
 process.execPath,['scripts/china/'+script+'.mjs',...args],
 {stdio:'inherit',env:{...process.env,CN_URL:url,CN_APPROVED:'no',CN_RELEASE:'no',CN_ICP:'',CN_POLICE:''}}
);
run('accounts.test');
for(const path of ['', '/duyichu']){
 run('build',[],'https://preview.invalid'+path+'/');
 run('test',[path]);
}
