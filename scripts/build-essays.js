// Generate the complete static site. GitHub Pages serves these files as-is.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { marked } from 'marked'

const root = new URL('../', import.meta.url)
const read = name => readFileSync(new URL(name, root), 'utf8')
const write = (name, content) => writeFileSync(new URL(name, root), content.trim() + '\n')
const site = 'https://surajgaud.github.io'
const esc = str => str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const json = value => JSON.stringify(value).replaceAll('<','\\u003c')
const profile = JSON.parse(read('data/profile.json'))
const published = {
    blender_freecad_mcp: '2026-12-13',
    accelerating_ui_ux_with_playwright_and_chrome_mcp: '2026-11-14',
    distilling_session_data_into_figments: '2026-08-02',
    eval_driven_development_for_aoe2_copilot: '2026-07-01',
    the_philosophy_of_the_permeable_mind: '2026-06-01'
}

// Journal entries are the source for ordering, excerpts, and the archive.
const entries = []
let month, group
for (const line of read('data/journal.md').split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
    if (line.startsWith('# ')) { month = line.slice(2); group = null; continue }
    if (line.startsWith('## ')) { group = line.slice(3); continue }
    const match = /^- \[(.+?)\]\(([^)]+)\)(.*)$/.exec(line)
    if (!match || !group || !month) throw Error('Invalid journal entry ' + line)
    const [,title,href,fields] = match
    const [,type='',desc=''] = fields.split('|').map(s => s.trim())
    const slug = /^essays\/([a-z0-9_-]+)\.html$/.exec(href)?.[1]
    if (!slug && !href.startsWith('https://')) throw Error('Unexpected journal URL ' + href)
    entries.push({month, group, title, href, type, desc, slug})
}
const essays = entries.filter(e => e.slug)
for (const item of essays) {
    const [heading,...lines] = read('data/'+item.slug+'.md').split(/\r?\n/)
    if (heading !== '# '+item.title || !item.desc) throw Error('Check journal listing for '+item.slug)
    item.iso = published[item.slug] || new Date('1 '+item.month+' UTC').toISOString().slice(0,10)
    item.studio = item.slug === 'blender_freecad_mcp'
    item.body = marked.parse(lines.join('\n').replace(/(<img\b[^>]*?src=")\.\//g, '$1../data/'))
    const words = item.body.replace(/<[^>]*>/g,' ').trim().split(/\s+/)
    item.minutes = Math.max(1,Math.round(words.length/200))
}
const socials = [
    ['GitHub','https://github.com/surajgaud'], ['LinkedIn','https://www.linkedin.com/in/surajgaud/'],
    ['Twitter','https://www.twitter.com/surajgaud_'], ['Instagram','https://www.instagram.com/surajgaud/'],
    ['♥','https://www.youtube.com/watch?v=dQw4w9WgXcQ']
]
function page({title,desc,href='',slug,studio,iso},content) {
    const rel = slug ? '../' : ''
    const canonical = site+'/'+href
    const meta = slug ? {
        '@context':'https://schema.org','@type':'BlogPosting',headline:title,description:desc,url:canonical,
        author:{'@type':'Person',name:'Suraj Gaud','@id':site+'/#person'},datePublished:iso,
        dateModified:iso > '2026-12-13' ? iso : '2026-12-13',mainEntityOfPage:canonical
    } : !href ? profile : null
    const full = esc(title) + (href ? ' · Suraj Gaud' : '')
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${full}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta property="og:site_name" content="Suraj Gaud">
<meta property="og:type" content="${slug ? 'article' : href ? 'website' : 'profile'}">
<meta property="og:title" content="${full}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}">
<meta name="twitter:card" content="${studio ? 'summary_large_image':'summary'}">
<meta name="twitter:site" content="@surajgaud_">
${meta ? '<script type="application/ld+json">'+json(meta)+'</script>' : ''}
<script>try{const t=localStorage.getItem('sg-theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch{}</script>
<link rel="icon" href="${rel}data/sun.svg">
<link rel="stylesheet" href="${rel}styles.css">
<script defer src="${rel}site.js"></script>
${studio ? `<meta property="og:image" content="${site}/data/c7/Graphite.png">
<link rel="stylesheet" href="../data/c7/studio.css">
<script defer src="../data/c7/housing.js"></script>
<script defer src="../data/c7/studio.js"></script>` : ''}
</head>
<body id="top">
<a class="skip" href="#main">Skip to content</a>
<header class="mast">
<a class="signature" href="${rel}index.html" aria-label="Suraj Gaud, home"><img width="32" height="32" src="${rel}data/sun.svg" alt=""><span lang="hi">सूरज गौड़</span></a>
<nav aria-label="Main"><a href="${rel}index.html#writing">Writing</a><a href="${rel}journal.html"${href==='journal.html'?' aria-current="page"':''}>Journal</a><a href="#contact">Contact</a>
<button hidden id="themeToggle" aria-label="Switch color scheme"><svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.5" fill="none"/><path d="M10 2a8 8 0 0 0 0 16Z" fill="currentColor"/></svg></button></nav>
</header>
<main id="main">${content}</main>
<footer id="contact">
<div><a class="email" href="mailto:suraj.ug@gmail.com">suraj.ug@gmail.com</a>
<nav aria-label="Elsewhere">${socials.map(([label,url])=>`<a href="${url}"${label==='♥'?' aria-label="A surprise"':''}>${label}</a>`).join('')}</nav></div>
<div class="colophon"><span>Suraj Gaud</span><span id="visits" hidden title="Approximate visits across this site, counted by Abacus"></span><a href="#top">Back to top ↑</a></div>
</footer>
</body>
</html>`
}

const entryLink = entry => `<li><a href="${esc(entry.href)}">${esc(entry.title)}</a><small>${esc(entry.type)}</small></li>`
const home = `
<section class="intro" id="about">
<div><h1>Suraj Gaud</h1>
<p>I’m a senior software engineer at Adobe. I build data platforms for product analytics and experimentation, along with the infrastructure engineers use to run and evaluate AI agents.</p>
<p>This is my personal blog. I <a href="#writing">write</a> about the engineering decisions behind that work and what I learn building things of my own.</p></div>
${read('data/hills.svg')}
</section>
<section id="writing"><h2>Writing</h2>
<ol class="posts">${essays.map(e=>`
<li><a href="${e.href}">
<time datetime="${e.iso}">${e.month.slice(0,3)} ${e.iso.slice(0,4)}</time>
<div><h3>${esc(e.title)}</h3><p>${esc(e.desc)}</p></div>
<span aria-hidden="true">↗</span></a></li>`).join('')}
</ol></section>
<section id="now"><h2>From the journal</h2>
<div class="shelves">${['Reading','Listening'].map(key=>`<section><h3>${key}</h3><ul>${entries.filter(e=>e.group===key).slice(0,2).map(entryLink).join('')}</ul></section>`).join('')}</div>
<a class="more" href="journal.html">Full journal →</a></section>`
write('index.html',page({title:'Suraj Gaud · Senior Software Engineer at Adobe',desc:profile.mainEntity.description},home))
const archive = [...new Set(entries.map(e=>e.month))].map(month=>`
<section class="month"><h2>${esc(month)}</h2><div>
${['Writing','Reading','Listening'].map(group=>{
    const items=entries.filter(e=>e.month===month && e.group===group)
    return items.length ? `<h3>${group}</h3><ul>${items.map(entryLink).join('')}</ul>` : ''
}).join('')}
</div></section>`).join('')
write('journal.html',page({title:'Journal',href:'journal.html',desc:'What Suraj Gaud has been writing, reading and listening to.'},
    `<article class="journal"><h1>Journal</h1>${archive}</article>`))

mkdirSync(new URL('essays/',root),{recursive:true})
for(const [i,e] of essays.entries()){
    const next = essays[(i+1)%essays.length]
    write(e.href,page(e,`
<article class="article-shell blog-post">
<div class="article-meta"><a href="../index.html#writing">← Writing</a><time datetime="${e.iso}">${e.month}</time><span>${e.minutes} min read</span></div>
${e.studio?'':'<h1>'+esc(e.title)+'</h1>'}
${e.body}
<aside class="next"><small>Read next</small><a href="../${next.href}">${esc(next.title)} →</a></aside>
</article>`))
}

// No arbitrary URL fetching or client-side Markdown execution for old links.
write('blog.html',`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Writing · Suraj Gaud</title><meta name="robots" content="noindex">
<link rel="stylesheet" href="styles.css">
<script>
const path = new URLSearchParams(location.search).get('post') || ''
const slug = path.replace(/^data\\//, '').replace(/\\.md$/, '')
if (${json(essays.map(e=>e.slug))}.includes(slug)) location.replace('essays/'+slug+'.html'+location.hash)
</script></head>
<body><main class="journal"><h1>Writing</h1><a href="index.html#writing">See all essays →</a></main></body></html>`)

const urls=['','journal.html',...essays.flatMap(e=>[e.href,'data/'+e.slug+'.md'])]
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(url=>'    <url><loc>'+site+'/'+url+'</loc></url>').join('\n')}
</urlset>`)
write('llms.txt',`# Suraj Gaud

${profile.mainEntity.description}

## Essays

${essays.map(e=>`- [${e.title}](${site}/${e.href}) — ${e.desc} [Markdown](${site}/data/${e.slug}.md)`).join('\n')}

## Pages

- [Home](${site}/)
- [Journal](${site}/journal.html)
- [Journal source](${site}/data/journal.md)`)
console.log('Built homepage, journal and', essays.length, 'essays')
