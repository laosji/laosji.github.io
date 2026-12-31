(() => {
  if (!['www.laosji.net','laosji.net'].includes(location.hostname) || navigator.webdriver) return
  const endpoint='https://laosji-referral-clicks.baituodaren.workers.dev/event'
  const url=new URL(location.href)
  let page=new URL(document.querySelector('link[rel=canonical]')?.href || location.href).pathname
  try { page=decodeURIComponent(page) } catch {}
  const referral=page==='/referral/'
  let ref=''
  try { ref=new URL(document.referrer).hostname } catch {}
  function channel(){
    const campaign=(url.searchParams.get('utm_source')||'').toLowerCase()
    if (['x','twitter','wechat','telegram','google','bing','baidu'].includes(campaign)) return campaign==='twitter'?'x':campaign
    if(!ref)return 'direct'
    if(/(^|\.)laosji\.net$/.test(ref))return 'internal'
    if(/(^|\.)(t\.co|x\.com|twitter\.com)$/.test(ref))return 'x'
    if(/(^|\.)(chatgpt\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|chat\.deepseek\.com)$/.test(ref))return 'ai'
    if(/(^|\.)google\.[a-z.]+$/.test(ref))return 'google'
    if(/(^|\.)bing\.com$/.test(ref))return 'bing'
    if(/(^|\.)baidu\.com$/.test(ref))return 'baidu'
    if(/(^|\.)(t\.me|telegram\.org)$/.test(ref))return 'telegram'
    if(/(^|\.)weixin\.qq\.com$/.test(ref))return 'wechat'
    return 'other'
  }
  let source=channel()
  // Carry only the entry channel across internal links in this tab.
  try {
    if(source==='internal')source=sessionStorage.getItem('blog.entry')||source
    else sessionStorage.setItem('blog.entry',source)
  } catch {}
  function send(action,offer=''){
    return fetch(endpoint,{method:'POST',body:JSON.stringify([page,source,action,offer]),
      credentials:'omit',keepalive:true,referrerPolicy:'no-referrer'}).catch(()=>null)
  }
  window.reportBlogEvent=send
  function view(){
    if(navigator.onLine===false)window.addEventListener('online',()=>send('view'),{once:true})
    else send('view')
  }
  view()
  window.addEventListener('pageshow',event=>{if(event.persisted)view()})
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true})
  else bind()
  function bind(){
    if(referral){
      const landing=()=>{
        const card=document.getElementById(location.hash.slice(1))
        if(card?.matches('article[data-type]'))send('landing',card.id)
      }
      landing()
      window.addEventListener('hashchange',landing)
    }
    const cards=document.querySelectorAll('.home-offers .offer-item, .article-offer')
    if(cards.length && 'IntersectionObserver' in window){
      const observer=new IntersectionObserver(entries=>{
        for(const entry of entries)if(entry.isIntersecting&&entry.intersectionRatio>=0.5){
          observer.unobserve(entry.target)
          send(entry.target.matches('.article-offer')?'article_impression':'impression',entry.target.hash.slice(1))
        }
      },{threshold:0.5})
      cards.forEach(card=>observer.observe(card))
    }
    document.addEventListener('click',event=>{
      const link=event.target.closest('a')
      if(!link)return
      if(link.matches('.home-offers .offer-item'))send('home_click',link.hash.slice(1))
      if(link.matches('.article-offer'))send('article_click',link.hash.slice(1))
      if(link.hostname==='x.com'&&link.pathname==='/intent/post')send('share',link.dataset.offer||'')
    },true)
  }
})()
