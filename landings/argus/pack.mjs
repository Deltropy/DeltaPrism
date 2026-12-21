import {readFile,writeFile} from 'node:fs/promises'
const read=path=>readFile(path,'utf8')
const pkg=JSON.parse(await read('package.json'))
const artifact={api:1,slug:'argus',version:process.env.LANDING_VERSION||pkg.version,
  source:process.env.LANDING_SOURCE||'',script:await read('dist/page.js'),css:await read('dist/page.css')}
await writeFile('dist/argus.json',JSON.stringify(artifact))
console.log('dist/argus.json',artifact.version)
