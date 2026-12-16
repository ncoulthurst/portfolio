// Each case-study page keeps its own sample plan. Only the map may change it.
(() => {
  const map = () => document.querySelector('.map-preview iframe')
  const ai = () => document.querySelector('iframe.ops-demo')
  const standalone = document.body.hasAttribute('data-playground')
  let plan = {}, pending = false, ready = false
  const show = frame => {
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
  function send() {
    if (!ready) return
    ai().contentWindow.postMessage({demo:'ops-v1',type:pending?'ask':'plan',plan}, '*')
    pending=false
  }
  window.addEventListener('message', event => {
    const msg=event.data
    if (!event.source || msg?.demo!=='ops-v1') return
    if (event.source===map()?.contentWindow && (msg.type==='plan'||msg.type==='ask')) {
      plan=Object.fromEntries(Object.entries(msg.plan||{}).filter(([id,time]) =>
        /^S1(?:0\d|1[0-7])$/.test(id) && typeof time==='string' && time.length<=48))
      if (msg.type==='ask') {
        pending=true
        ai().loading='eager'
        show(ai())
      }
      send()
    } else if (event.source===ai()?.contentWindow) {
      if (msg.type==='ready'){ready=true;send()}
      if (msg.type==='map') show(map())
    }
  })
  document.querySelectorAll('[data-show]').forEach(button=>{
    button.addEventListener('click',()=>show(button.dataset.show==='map'?map():ai()))
  })
})()
