import {defineConfig} from 'vite'
import tailwind from '@tailwindcss/postcss'
export default defineConfig({
  css:{postcss:{plugins:[tailwind()]}},
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  build:{lib:{entry:'src/entry.tsx',formats:['iife'],name:'ArgusPage',fileName:()=> 'page.js',cssFileName:'page'}},
})
