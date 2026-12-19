import {build} from 'esbuild'
await build({entryPoints:['main.jsx'],bundle:true,minify:true,define:{'process.env.NODE_ENV':'"production"'},legalComments:'linked',outfile:'public/bundle.js'})
