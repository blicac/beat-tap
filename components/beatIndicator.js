// BeatIndicator renders dots for the active pattern and animates pulses
export class BeatIndicator {
  constructor(pattern){
    // Accept either an array or an object with a `pattern` property
    if(Array.isArray(pattern)){
      this.pattern = pattern
    } else if(pattern && Array.isArray(pattern.pattern)){
      this.pattern = pattern.pattern
    } else {
      this.pattern = []
    }
    this.length = this.pattern.length
    this.dots = []
  }
  render(){
    const root = document.createElement('div')
    root.className = 'beat-indicator-root'
    for(let i=0;i<this.length;i++){
      const d = document.createElement('div')
      d.className = 'beat-dot' + (this.pattern[i] ? (this.pattern[i]===2 ? ' strong' : '') : '')
      root.appendChild(d)
      this.dots.push(d)
    }
    return root
  }
  pulse(index, isStrong){
    if(!this.dots[index]) return
    const el = this.dots[index]
    el.classList.add('active')
    if(isStrong) el.classList.add('strong')
    setTimeout(()=>{
      el.classList.remove('active')
      if(isStrong) el.classList.remove('strong')
    },160)
  }
}
