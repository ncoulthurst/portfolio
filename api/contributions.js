// Anonymous public calendars only. Never forward upstream markup or credentials.
const accounts = ['ncoulthurst', 'nathan-eskens']

function calendar(html) {
  const expected = html.match(/([\d,]+)\s+contributions?\s+in the last year/i)
  const counts = new Map()
  for (const [, id, value] of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on/gi)) {
    counts.set(id, value === 'No' ? 0 : Number(value.replaceAll(',', '')))
  }
  const days = new Map()
  for (const [tag, date] of html.matchAll(/<td\b[^>]*data-date="(\d{4}-\d\d-\d\d)"[^>]*>/g)) {
    days.set(date, counts.get(tag.match(/\bid="([^"]+)"/)?.[1]))
  }
  const sum = [...days.values()].reduce((a,b) => a+b, 0)
  if (!expected || days.size < 365 || sum !== Number(expected[1].replaceAll(',', ''))) throw Error('Incomplete calendar')
  return days
}

module.exports = async function handler(req,res) {
  try {
    const today = new Date().toISOString().slice(0,10)
    const calendars = await Promise.all(accounts.map(async user => {
      const result = await fetch('https://github.com/users/'+user+'/contributions?calendar='+today, {
        headers: {'Accept-Language':'en', 'User-Agent':'ncoulthurst-portfolio'},
        signal: AbortSignal.timeout(6000)
      })
      if (!result.ok) throw Error('Calendar unavailable')
      return calendar(await result.text())
    }))
    const dates = [...calendars[0].keys()].sort()
    const days = {}
    for (const date of dates) {
      const values = calendars.map(c=>c.get(date))
      if (!values.every(Number.isInteger)) throw Error('Date mismatch')
      const total = values[0] + values[1]
      if (total) days[date] = total
    }
    const start=dates[0], end=dates.at(-1)
    if ((Date.parse(end)-Date.parse(start))/86400000 !== dates.length-1) throw Error('Missing days')
    res.setHeader('Cache-Control','public, max-age=900, s-maxage=21600, stale-while-revalidate=86400')
    res.status(200).json({start,end,days})
  } catch {
    res.status(503).json({error:'Activity temporarily unavailable'})
  }
}
