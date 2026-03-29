// Storage helpers for players and scores
const KEY_SCORES = 'beatTap:scores'
const KEY_PLAYERS = 'beatTap:players'

function _read(key){
  try{ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : [] }catch(e){return []}
}
function _write(key, val){
  try{ localStorage.setItem(key, JSON.stringify(val)) }catch(e){console.warn('storage write failed',e)}
}

export function getScores(){ return _read(KEY_SCORES) }
export function saveScores(arr){ _write(KEY_SCORES, arr) }

export function addScore({name, score, date}){
  const list = getScores()
  list.push({name, score, date})
  list.sort((a,b)=>b.score - a.score)
  _write(KEY_SCORES, list.slice(0,200))
  addPlayer(name)
}

export function getTopScores(limit=20){ return getScores().slice(0, limit) }

export function getPlayers(){ return _read(KEY_PLAYERS) }
export function addPlayer(name){
  if(!name) return
  const list = getPlayers()
  if(!list.includes(name)) list.unshift(name)
  // keep unique and recent
  const unique = Array.from(new Set(list)).slice(0,20)
  _write(KEY_PLAYERS, unique)
}
