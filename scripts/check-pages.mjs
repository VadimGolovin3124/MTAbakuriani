import {readFile, readdir} from 'node:fs/promises';
import {join, basename} from 'node:path';

const blocked = /^(?:\.env(?:\..*)?|\.dev\.vars(?:\..*)?|.*firebase-adminsdk.*|service-account.*|.*\.(?:pem|p12|key|pfx|map|sqlite|sql|log))$/i;
const sensitive = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|sk-proj-[A-Za-z0-9_-]{25,}|gh[pousr]_[A-Za-z0-9]{30,}|[0-9]{8,12}:[A-Za-z0-9_-]{35}/;
for (const path of await readdir('dist',{recursive:true})) {
  if (blocked.test(basename(path))) throw Error('Unexpected private file in Pages build');
  if (/\.(?:html|js|mjs|css|json|txt|svg|xml)$/i.test(path) &&
      sensitive.test(await readFile(join('dist',path),'utf8'))) {
    throw Error('Possible credential in Pages build. Publication blocked.');
  }
}
const html = await readFile('dist/index.html','utf8');
if (!html.includes('Content-Security-Policy') || !html.includes('/MTAbakuriani/assets/')) {
  throw Error('Expected protected Pages build');
}
console.log('Pages artifact checks passed');
