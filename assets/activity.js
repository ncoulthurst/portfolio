(() => {
  const block=document.querySelector('#github')
  const grid=block.querySelector('.activity-grid')
  const detail=block.querySelector('output')
  const format=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
  const month=new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'})
  const num=n=>n.toLocaleString('en-GB')

  function render({start,end,days}) {
    const dates=[]
    for(let time=Date.parse(start);time<=Date.parse(end);time+=86400000) dates.push(new Date(time))
    let sum=0
    const buttons=[]
    const levels=[1,5,15,30]
    grid.replaceChildren()
    const row=document.createElement('div')
    const offset=dates[0].getUTCDay()
    const step=Math.ceil((dates.length+offset)/7)
    row.className='activity-weeks'
    row.style.setProperty('--weeks',step)
    grid.append(row)
    dates.forEach((date,i)=>{
      const week=Math.floor((i+offset)/7)
      const day=date.getUTCDay()
      if(day===0 && date.getUTCDate()<=7 && week<=step-2){
        const label=document.createElement('span')
        label.style.gridColumn=(week+1)+' / span '+Math.min(3,step-week)
        label.textContent=month.format(date)
        row.append(label)
      }
      const value=days[date.toISOString().slice(0,10)] ?? 0
      if(!Number.isInteger(value) || value<0) throw Error('Invalid contribution count')
      sum+=value
      const text=format.format(date)+' · '+num(value)+(value===1?' contribution':' contributions')
      const button=document.createElement('button')
      button.type='button'
      button.dataset.level=levels.filter(l=>value>=l).length
      button.style.gridArea=(day+2)+' / '+(week+1)
      button.tabIndex=-1
      button.setAttribute('aria-label',text)
      const show=()=>{detail.textContent=text}
      button.onpointerenter=button.onfocus=button.onclick=show
      button.onkeydown=e=>{
        const offset={ArrowUp:-1,ArrowDown:1,ArrowLeft:-7,ArrowRight:7,Home:-i,End:dates.length-i-1}[e.key]
        if(offset===undefined)return
        e.preventDefault()
        const next=buttons[i+offset]
        if(next){button.tabIndex=-1;next.tabIndex=0;next.focus()}
      }
      row.append(button)
      buttons.push(button)
    })
    buttons.at(-1).tabIndex=0
    block.querySelector('h2').textContent=num(sum)+' GitHub contributions'
    const range=format.format(dates[0])+' – '+format.format(dates.at(-1))
    block.querySelector('time').textContent=range
    const reset=()=>{detail.textContent='Includes anonymised private contributions'}
    grid.onpointerleave=()=>{if(!grid.contains(document.activeElement))reset()}
    grid.onfocusout=reset
    reset()
    block.hidden=false
    // Let a fingertip slide across the smaller cells without panning the page sideways.
    grid.onpointermove=event=>{
      if(event.pointerType!=='touch')return
      const cell=document.elementFromPoint(event.clientX,event.clientY)
      if(cell?.matches('.activity-weeks button'))detail.textContent=cell.getAttribute('aria-label')
    }
  }

  async function load() {
    if (location.protocol==='file:' && document.querySelector('#offline-activity')) {
      const data=JSON.parse(document.querySelector('#offline-activity').textContent)
      render(data)
      return
    }
    for(const url of ['/api/contributions?v=2','/assets/activity-snapshot.json?v=2']){
      try {
        const res=await fetch(url,{signal:AbortSignal.timeout(8500)})
        if(!res.ok)continue
        const data=await res.json()
        render(data)
        return
      }catch{}
    }
  }
  load()
})()
