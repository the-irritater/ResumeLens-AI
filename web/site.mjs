// Use one stable URL for the checker, including when the page has a fragment.
export const production='https://resumelens-ai-gj03.onrender.com'
const home=production+'/'
const name='ResumeLens AI'
const title='Free Resume Checker for Job Descriptions | '+name
const description='Compare your resume with a job description for free. Check ATS keywords, find missing skills, edit your draft and save a PDF report without signing up.'
const graph={
 '@context':'https://schema.org',
 '@graph':[
  {'@type':'WebSite','@id':home+'#site',name,url:home},
  {'@type':'WebApplication',name,url:home,description,
   isPartOf:{'@id':home+'#site'},image:home+'resumelens.png',
   applicationCategory:'BusinessApplication',operatingSystem:'Any',isAccessibleForFree:true,
   offers:{'@type':'Offer',price:'0',priceCurrency:'INR'}}
 ]
}
export function siteHead(preview){
 const tags=[
  '<title>'+title+'</title>',
  '<meta name="description" content="'+description+'">',
  '<link rel="icon" type="image/png" sizes="512x512" href="/resumelens.png">',
  '<meta name="theme-color" content="#007968">'
 ]
 if(preview)tags.push('<meta name="robots" content="noindex, nofollow">')
 else tags.push(
  '<link rel="canonical" href="'+home+'">',
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="'+name+'">',
  '<meta property="og:title" content="'+title+'">',
  '<meta property="og:description" content="'+description+'">',
  '<meta property="og:url" content="'+home+'">',
  '<meta property="og:image" content="'+home+'resumelens.png">',
  '<meta property="og:image:alt" content="ResumeLens AI logo">',
  '<meta name="twitter:card" content="summary">',
  '<script type="application/ld+json">'+JSON.stringify(graph)+'</script>'
 )
 return tags.join('\n')
}

// Allow preview crawlers to see the noindex directive. Only publish the production root.
export const robots=preview=>'User-agent: *\nAllow: /\n'+(preview?'':'Sitemap: '+home+'sitemap.xml\n')
export const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n'+
 '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
 '  <url><loc>'+home+'</loc></url>\n</urlset>\n'
