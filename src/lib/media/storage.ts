import { demo } from '../preset'
import { s3Storage } from '@payloadcms/storage-s3'
import { S3Client,GetObjectCommand } from '@aws-sdk/client-s3'

export function storageConfig(env:NodeJS.ProcessEnv,example:boolean){
  const mode=env.MEDIA_STORAGE || 'local'
  if(mode!=='local' && mode!=='s3' && mode!=='r2')throw Error('Unknown MEDIA_STORAGE')
  const bucket=env.S3_BUCKET || ''
  const endpoint=env.S3_ENDPOINT || undefined
  const accessKeyId=env.S3_ACCESS_KEY_ID
  const secretAccessKey=env.S3_SECRET_ACCESS_KEY
  const region=env.S3_REGION || (mode==='r2'?'auto':'us-east-1')
  if(mode!=='local'){
    if(!bucket || (mode==='r2'&&!endpoint))throw Error('Missing media bucket or R2 endpoint')
    if(Boolean(accessKeyId)!==Boolean(secretAccessKey))throw Error('Incomplete S3 credentials')
    if(endpoint){
      const url=new URL(endpoint)
      const local=url.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
      if((!local && url.protocol!=='https:') || url.username || url.password || url.search || url.hash)
        throw Error('Use an HTTPS storage endpoint without credentials or query parameters')
    }
  }
  return {
    enabled:mode!=='local',bucket,prefix:example?'deltropy/media':'prism/media',
    config:{region,endpoint,forcePathStyle:env.S3_FORCE_PATH_STYLE==='true',
      credentials:accessKeyId && secretAccessKey?{accessKeyId,secretAccessKey}:undefined},
  }
}

const store=storageConfig(process.env,demo)
export const mediaStorage=s3Storage({
  enabled:store.enabled,alwaysInsertFields:true,useCompositePrefixes:true,
  collections:{media:{prefix:store.prefix}},bucket:store.bucket,config:store.config,
  clientCacheKey:['media',store.config.endpoint,store.bucket,store.prefix].join(':'),
})

let client:S3Client|undefined
export async function remoteBytes(filename:string,max:number,objectKey?:string|null){
  if(!store.enabled)return null
  if(objectKey && !/^[a-zA-Z0-9_-]+$/.test(objectKey))throw Error('Invalid storage key')
  client??=new S3Client(store.config)
  const {Body,ContentLength}=await client.send(new GetObjectCommand({
    Bucket:store.bucket,Key:[store.prefix,objectKey,filename].filter(Boolean).join('/'),Range:'bytes=0-'+max,
  }))
  if(!Body)throw Error('Missing media object')
  if(ContentLength===undefined || ContentLength>max){
    if('destroy' in Body)Body.destroy()
    throw Error('Media object exceeds export limit or has no length')
  }
  return Buffer.from(await Body.transformToByteArray())
}
