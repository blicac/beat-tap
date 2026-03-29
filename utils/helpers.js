export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const now = ()=> performance.now()/1000
export function formatDeltaSeconds(s){
	return `${Math.round(s*1000)}ms`
}
