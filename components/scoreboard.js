// Scoreboard view
export class ScoreboardView{
  constructor(){ }
  render(scores=[]){
    const root = document.createElement('div')
    root.className = 'scoreboard-list'
    if(!scores.length){
      const empty = document.createElement('div'); empty.textContent = 'No scores yet.'; root.appendChild(empty)
      return root
    }
    scores.forEach((s,idx)=>{
      const row = document.createElement('div'); row.className='score-row'
      const left = document.createElement('div'); left.textContent = `${idx+1}. ${s.name}`
      const right = document.createElement('div'); right.textContent = `${s.score}`
      row.appendChild(left); row.appendChild(right); root.appendChild(row)
    })
    return root
  }
}
