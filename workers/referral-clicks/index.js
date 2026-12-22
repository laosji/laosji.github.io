const offers = new Set(["ant-bank", "beta", "gigamoney", "tiger", "ibkr", "sofi", "fidelity", "revolut", "moomoo-sg", "fsmone", "usmart-hk", "chief", "zhuorui", "schwab", "mystonks", "freetrade", "ninjatrader", "ifast-sg", "usmart-sg", "za-bank", "ifast-gb", "welab", "hsbc", "bochk", "standard-chartered", "bea", "icbc-asia", "ccb-asia"])
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin')
    if (new URL(request.url).pathname !== '/clicks') return new Response(null, {status: 404})
    if (origin !== 'https://www.laosji.net' && origin !== 'https://laosji.net') {
      return new Response(null, {status: 403})
    }
    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Cache-Control': 'no-store',
      'Vary': 'Origin'
    }
    if (!['GET', 'POST'].includes(request.method)) return new Response(null, {status: 405})
    const write = request.method === 'POST'
    if (write) {
      const {success} = await env.LIMIT.limit({key: request.headers.get('CF-Connecting-IP') || 'unknown'})
      if (!success) return new Response(null, {status: 429, headers})
    }
    if (write) {
      const [offer,action] = (await request.text()).split(':')
      if (!offers.has(offer) || !['open','copy','visit'].includes(action)) return new Response(null,{status:400,headers})
      const sql = "INSERT INTO daily VALUES(date('now','+8 hours'),?,?,1) ON CONFLICT(day,offer,action) DO UPDATE SET n=n+1"
      await env.DB.prepare(sql).bind(offer,action).run()
    }
    return Response.json(await env.DB.prepare('SELECT COALESCE(SUM(n),0) AS total FROM daily').first(), {headers})
  }
}
