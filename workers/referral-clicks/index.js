const offers = new Set(["ant-bank", "beta", "gigamoney", "tiger", "ibkr", "sofi", "fidelity", "revolut", "moomoo-sg", "fsmone", "usmart-hk", "chief", "zhuorui", "schwab", "mystonks", "freetrade", "ninjatrader", "ifast-sg", "usmart-sg", "za-bank", "ifast-gb", "welab", "hsbc", "bochk", "standard-chartered", "bea", "icbc-asia", "ccb-asia"])
const channels = new Set(['direct','internal','google','bing','baidu','x','telegram','wechat','ai','other'])
const actions = new Set(['open','copy','visit'])
const allowedOrigins = new Set(['https://www.laosji.net','https://laosji.net'])
const increment = "INSERT INTO metrics VALUES(date('now','+8 hours'),?,?,?,?,1) ON CONFLICT(day,page,source,action,offer) DO UPDATE SET n=n+1"
const interaction = "INSERT INTO daily VALUES(date('now','+8 hours'),?,?,1) ON CONFLICT(day,offer,action) DO UPDATE SET n=n+1"

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    const path = new URL(request.url).pathname
    if (!allowedOrigins.has(origin)) return new Response(null,{status:403})
    const headers = {'Access-Control-Allow-Origin':origin,'Cache-Control':'no-store','Vary':'Origin'}
    const fail = status => new Response(null,{status,headers})
    const legacy = path === '/clicks'
    if (!legacy && path !== '/event') return fail(404)
    if (request.method === 'POST') {
      const limiter = legacy ? env.LIMIT : env.EVENT_LIMIT
      const {success} = await limiter.limit({key: request.headers.get('CF-Connecting-IP') || 'unknown'})
      if (!success) return fail(429)
      if (Number(request.headers.get('content-length')) > 2048) return fail(413)
      const body = await request.text()
      if (body.length>2048) return fail(413)
      let page='/referral/',source='direct',action,offer
      if (legacy) {
        [offer,action] = body.split(':')
        if (!offers.has(offer)||!actions.has(action)) return fail(400)
      } else {
        try {
          const data=JSON.parse(body)
          if (!Array.isArray(data)||data.length!==4) return fail(400)
          ;[page,source,action,offer]=data
        } catch { return fail(400) }
        if (typeof page!=='string'||!/^\/[\p{L}\p{M}\p{N}\p{S}\p{P} ]{0,400}$/u.test(page)||/[?]/.test(page)||!channels.has(source)) return fail(400)
        if (offer!==''&&!offers.has(offer)) return fail(400)
        const valid=(action==='view'&&!offer) ||
          (['share','share_copy'].includes(action)&&(!offer||page==='/referral/')) ||
          (['impression','home_click'].includes(action)&&page==='/'&&offer) ||
          (['article_impression','article_click'].includes(action)&&page.startsWith('/p/')&&offer) ||
          ((actions.has(action)||action==='landing')&&page==='/referral/'&&offer)
        if (!valid) return fail(400)
      }
      const event=env.DB.prepare(increment).bind(page,source,action,offer)
      if (!actions.has(action)) {
        await event.run()
        return new Response(null,{status:204,headers})
      }
      await env.DB.batch([event,env.DB.prepare(interaction).bind(offer,action)])
    } else if (!legacy || request.method!=='GET') return fail(405)
    const total=await env.DB.prepare('SELECT COALESCE(SUM(n),0) AS total FROM daily').first()
    return Response.json(total,{headers})
  }
}
