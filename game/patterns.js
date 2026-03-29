// Predefined rhythmic patterns. Each pattern exports a simple array of 0/1 values.
export const patterns = [
  { name: '2-beat', length: 2, pattern: [1,0] },
  { name: '3-beat', length: 3, pattern: [1,0,0] },
  { name: '4-beat', length: 4, pattern: [1,0,0,0] }
]

// convenience lookup by length
export function getPatternByLength(n){
  return patterns.find(p=>p.length===n) || patterns[2]
}
