// Game engine: handles BPM timing, pattern loop, and sound
import { patterns } from './patterns.js'

export class Engine {
  constructor({bpm=90, pattern={name:'4', pattern:[1,0,0,0]}, onBeat=()=>{}}={}){
    this.bpm = bpm
    this.pattern = pattern.pattern || pattern
    this.onBeat = onBeat
    this._interval = null
    this._running = false
    this._ctx = null
    this._beatInterval = 60 / this.bpm
    this._index = 0

    // timing anchors
    this._startAudioTime = 0    // AudioContext time where first beat is scheduled
    this._startPerfTime = 0     // performance.now()/1000 equivalent of startAudioTime
    this._perfToAudioOffset = 0 // perf - audio
    this._scheduledNodes = []
    this._scheduledIndices = new Set()
  }
  _ensureCtx(){
    if(!this._ctx){
      this._ctx = new (window.AudioContext || window.webkitAudioContext)()
    }
  }
  _playClickAt(audioTime, strong=false){
    this._ensureCtx()
    const ctx = this._ctx
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = 'sine'
    o.frequency.value = strong ? 880 : 600
    g.gain.value = strong ? 0.15 : 0.08
    o.connect(g); g.connect(ctx.destination)
    // schedule envelope
    try{
      o.start(audioTime)
      g.gain.setValueAtTime(g.gain.value, audioTime)
      g.gain.exponentialRampToValueAtTime(0.0001, audioTime + 0.08)
      o.stop(audioTime + 0.09)
      // remember scheduled node so we can cancel on stop
      this._scheduledNodes.push({osc: o, gain: g, start: audioTime, stop: audioTime + 0.09})
    }catch(e){
      // fallback immediate
      o.start()
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08)
      o.stop(ctx.currentTime + 0.09)
    }
  }
  start(){
    if(this._running) return
    this._running = true
    this._ensureCtx()

    const proceed = ()=>{
      // compute mapping between performance.now() and audio context time
      const perfNow = performance.now()/1000
      const audioNow = this._ctx.currentTime
      this._perfToAudioOffset = perfNow - audioNow

      // schedule start slightly in future to avoid dropouts
      this._startAudioTime = audioNow + 0.06
      this._startPerfTime = this._startAudioTime + this._perfToAudioOffset
      this._index = 0
      this._beatInterval = 60 / this.bpm

      // schedule first several beats' audio and start visual ticking
      this._scheduleAhead(8)

      // visual tick loop: call _tick at beat interval (use setInterval as fallback)
      this._tick() // immediate call for visuals aligned to startPerfTime
      this._interval = setInterval(()=>this._tick(), this._beatInterval*1000)
    }

    // If context is suspended (autoplay policy), resume before scheduling
    if(this._ctx.state === 'suspended'){
      this._ctx.resume().then(proceed).catch(()=>proceed())
    } else {
      proceed()
    }
  }
  _scheduleAhead(count){
    for(let i=0;i<count;i++){
      const idx = this._index + i
      const patternIdx = idx % this.pattern.length
      if(this.pattern[patternIdx] && !this._scheduledIndices.has(idx)){
        const audioTime = this._startAudioTime + idx * this._beatInterval
        this._playClickAt(audioTime, patternIdx===0)
        this._scheduledIndices.add(idx)
      }
    }
  }
  _tick(){
    // compute current index based on perf time to remain robust
    const perfNow = performance.now()/1000
    const elapsed = perfNow - this._startPerfTime
    if(elapsed < 0) return
    const rawBeat = Math.floor(elapsed / this._beatInterval)
    // if we've advanced, emit beats for each new index
    while(this._index <= rawBeat){
      const idx = this._index
      const patternIdx = idx % this.pattern.length
      const isOn = Boolean(this.pattern[patternIdx])
      const isStrong = isOn && (patternIdx === 0)
      const beatPerfTime = this._startPerfTime + idx * this._beatInterval
      if(isOn){
        // ensure audio scheduled for this beat (if not already scheduled)
        const audioTime = this._startAudioTime + idx * this._beatInterval
        if(!this._scheduledIndices.has(idx) && audioTime > this._ctx.currentTime - 0.02){
          this._playClickAt(audioTime, isStrong)
          this._scheduledIndices.add(idx)
        }
      }
      try{ this.onBeat(patternIdx, isStrong, beatPerfTime) }catch(e){}
      this._index++
    }
    // schedule a few beats ahead
    this._scheduleAhead(6)
  }
  stop(){
    if(this._interval) clearInterval(this._interval)
    this._running = false
    // cancel scheduled audio nodes (stop them immediately)
    if(this._ctx){
      const now = this._ctx.currentTime
      this._scheduledNodes.forEach(n=>{
        try{ n.osc.stop(now + 0.001) }catch(e){}
        try{ n.gain.disconnect() }catch(e){}
      })
    }
    this._scheduledNodes = []
    this._scheduledIndices.clear()
  }
  // Given a tap timestamp (performance.now()/1000), find nearest active beat occurrence
  getNearestBeatForTap(tapPerfTime){
    const start = this._startPerfTime
    const beatInterval = this._beatInterval
    const plen = this.pattern.length
    const elapsed = tapPerfTime - start
    const approxIndex = Math.round(elapsed / beatInterval)
    let best = {time: start, idx:0, delta: Infinity}
    const WINDOW = 8
    for(let g = approxIndex - WINDOW; g <= approxIndex + WINDOW; g++){
      if(g < 0) continue
      const i = g % plen
      if(!this.pattern[i]) continue
      const t = start + g * beatInterval
      const d = Math.abs(tapPerfTime - t)
      if(d < best.delta){ best = {time: t, idx: i, delta: d} }
    }
    return best
  }
}

// helper: export default simple patterns for ease
export function makeEngine(opts){ return new Engine(opts) }
