import {readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))

const {SITE_URL, VERCEL_PROJECT_PRODUCTION_URL, CF_PAGES_URL, GOOGLE_SITE_VERIFICATION} = process.env
// Cloudflare's deployment URL can have a unique build prefix.
const pagesHost = CF_PAGES_URL && new URL(CF_PAGES_URL).hostname.split('.').slice(-3).join('.')
const host = VERCEL_PROJECT_PRODUCTION_URL || pagesHost
const url = new URL(SITE_URL || (host ? 'https://' + host : 'https://example.invalid'))
if (url.protocol !== 'https:' || url.href !== url.origin + '/' || url.hostname.endsWith('.invalid')) {
  throw Error('Set SITE_URL to the production homepage, including https://')
}
const home = url.href
const html = readFileSync('index.html','utf8')
const title = html.match(/<title>(.*?)<\/title>/)[1]
const description = html.match(/name="description" content="([^"]+)"/)[1]
const person = {
  '@context':'https://schema.org', '@type':'ProfilePage', url:home,
  mainEntity:{
    '@type':'Person', name:'M Hamza Naseem', jobTitle:'Junior Backend Developer',
    url:home, image:home+'hamza.png', knowsAbout:['JavaScript','MySQL','Data structures'],
    sameAs:['https://github.com/M-Hamza-Naseem','https://www.linkedin.com/in/hamza-nasim-98a310404']
  }
}
const metadata = `<link rel="canonical" href="${home}">
<meta property="og:type" content="website">
<meta property="og:url" content="${home}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:image" content="${home}social.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="M Hamza Naseem, Junior Backend Developer">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${home}social.png">
<script type="application/ld+json">${JSON.stringify(person)}</script>`
let verification = ''
if (GOOGLE_SITE_VERIFICATION) {
  if (!/^[\w-]+$/.test(GOOGLE_SITE_VERIFICATION)) throw Error('Use only the verification token')
  verification = '<meta name="google-site-verification" content="'+GOOGLE_SITE_VERIFICATION+'">'
}
mkdirSync('dist',{recursive:true})
const assets=['style.css','script.js','hamza.png','favicon.svg','favicon.png','social.png']
if(html.includes('id="coursework"')){
  mkdirSync('dist/coursework',{recursive:true})
  assets.push('coursework/Project.asm','coursework/source.js','coursework/viewer.js')
}else{
  for(const name of ['Project.asm','source.js','viewer.js']) rmSync('dist/coursework/'+name,{force:true})
}
for(const asset of assets) copyFileSync(asset,'dist/'+asset)
writeFileSync('dist/index.html',html.replace('<!-- production metadata -->',metadata+verification))
writeFileSync('dist/robots.txt','User-agent: *\nAllow: /\nSitemap: '+home+'sitemap.xml\n')
writeFileSync('dist/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${home}</loc></url>
</urlset>\n`)
