// Scoring utilities
export function gradeTap(tapTime, expectedTime){
  const delta = Math.abs(tapTime - expectedTime)
  // thresholds in seconds — relax PERFECT slightly for playability
  if(delta <= 0.10) return {result: 'PERFECT', points: 10, delta}
  if(delta <= 0.16) return {result: 'GOOD', points: 5, delta}
  return {result: 'MISS', points: 0, delta}
}

export const THRESHOLDS = {perfect:0.10, good:0.16}
