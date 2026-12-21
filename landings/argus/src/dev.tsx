import {mount} from './entry'
const options={
  locale:navigator.language,resolvedTheme:'light',product:{name:'Argus'},
  navigate:(path:string)=>location.assign('http://127.0.0.1:3000'+path),onError:console.error,
}
const page=mount(document.querySelector('main')!,options)
document.querySelector('#theme')!.addEventListener('click',()=>{
  options.resolvedTheme=options.resolvedTheme==='dark'?'light':'dark'
  document.documentElement.dataset.theme=options.resolvedTheme
  page.update({...options})
})
document.querySelector('#locale')!.addEventListener('click',()=>{
  options.locale=options.locale.startsWith('zh')?'en':'zh-CN'
  page.update({...options})
})
