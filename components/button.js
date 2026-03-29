// TapButton component: large circular button with animation and helper
export class TapButton {
  constructor(){
    this.onTap = ()=>{}
  }
  render(){
    const btn = document.createElement('button')
    btn.className = 'tap-button'
    btn.textContent = 'Tap'
    btn.addEventListener('click', (e)=>{
      this.onTap(e)
    })
    this._el = btn
    return btn
  }
  animateTap(){
    if(!this._el) return
    this._el.classList.add('pulse')
    setTimeout(()=> this._el.classList.remove('pulse'), 360)
  }
}
