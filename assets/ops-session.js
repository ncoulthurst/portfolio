// Each case-study page keeps its own sample plan. Only the map may change it.
(() => {
  const map = () => document.querySelector('.map-preview iframe')
  const ai = () => document.querySelector('iframe.ops-demo')
  const standalone = document.body.hasAttribute('data-playground')
  const previews = ['iframe.ops-demo','iframe.assistant-preview','iframe.messages-preview']
  const frames = () => previews.map(selector=>document.querySelector(selector))
  const ready = new Set(), pending = new Map()
  let plan = {}
  const select = index => {
    const panel = document.querySelector('[data-view="'+index+'"]')
    if (!panel) return
    document.querySelectorAll('[data-view]').forEach(el=>el.hidden=el!==panel)
    document.querySelectorAll('[data-panel]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.panel===index)))
    document.dispatchEvent(new CustomEvent('ops-panel',{detail:String(index)}))
    const frame=panel.matches('iframe')?panel:panel.querySelector('iframe')
    frame.loading='eager'
  }
  document.addEventListener('click', event => {
    const button=event.target.closest('[data-panel]')
    if (button) select(+button.dataset.panel)
  })
  const show = frame => {
    select([map(), ...frames()].indexOf(frame))
    if (standalone) {
      map().parentElement.hidden = frame !== map()
      ai().hidden = frame !== ai()
      document.querySelectorAll('[data-show]').forEach(button => {
        button.setAttribute('aria-pressed', (button.dataset.show === 'map') === (frame === map()))
      })
    } else {
      frame.scrollIntoView({block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    }
    frame.focus({preventScroll:true})
  }
  function send(frame) {
    if (!ready.has(frame)) return
    const message=pending.get(frame) || {type:'plan'}
    frame.contentWindow.postMessage({demo:'ops-v1', ...message, plan}, '*')
    pending.delete(frame)
  }
  function open(frame,message) {
    if (!frame) return
    pending.set(frame,message)
    frame.loading='eager'
    show(frame)
  }
  window.addEventListener('message', event => {
    const msg=event.data
    if (!event.source || msg?.demo!=='ops-v1') return
    if (event.source===document.querySelector('.teams-preview iframe')?.contentWindow && msg.type==='sponge') { ai().loading='eager';show(ai());return }
    if (event.source===map()?.contentWindow && (msg.type==='plan'||msg.type==='ask')) {
      plan=Object.fromEntries(Object.entries(msg.plan||{}).filter(([id,time]) =>
        /^S1(?:0\d|1[0-7])$/.test(id) && typeof time==='string' && time.length<=48))
      if (msg.type==='ask') open(ai(),{type:'ask'})
      frames().forEach(send)
      return
    }
    const views=frames()
    const from=views.findIndex(frame=>frame?.contentWindow===event.source)
    if (from<0) return
    if (msg.type==='ready') {ready.add(views[from]);send(views[from])}
    if (from===0 && msg.type==='map') show(map())
    if (msg.type==='switch' && ((from===0 && msg.target===1)||(from===1 && msg.target===0))) {
      const target=views[msg.target]
      open(target,{type:'handoff',text:from===0 && typeof msg.text==='string'?msg.text.slice(0,320):null})
      send(target)
    }
  })
  document.querySelectorAll('[data-show]').forEach(button=>{
    button.addEventListener('click',()=>show(button.dataset.show==='map'?map():ai()))
  })
})()
