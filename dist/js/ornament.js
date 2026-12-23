const outlines = {
  4:'M24 3 46 42 2 42Z M24 3v26L2 42m22-13 22 13',
  6:'M24 2 44 12v24L24 46 4 36V12Z M4 12l20 11 20-11M24 23v23',
  8:'M24 2 44 15v18L24 46 4 33V15Z M4 15h40L24 39ZM4 33l20 6 20-6',
  10:'M24 2 46 21 38 34 24 46 10 34 2 21Z M24 2 13 26l11 7 11-7Z M2 21l11 5 11 20 11-20 11-5',
  12:'M24 2 38 7 46 21 42 36 31 45H17L6 36 2 21 10 7Z M24 11 37 21 32 35H16L11 21Z M24 2v9M2 21h9M37 21h9M16 35l1 10M32 35l-1 10M10 7l1 14M38 7l-1 14M6 36l10-1M42 36l-10-1',
  20:'M24 2 44 13v22L24 46 4 35V13Z M24 2v9L4 35l10-5h20l10 5-20-24M4 13l10 17 10 16 10-16 10-17-20-2Z'
}
export function icon(side){
 const paths=side===100?[0,1].map(i=>`<path transform="translate(${i*17} ${i?13:3}) scale(.65)" d="${outlines[10]}"/>`).join(''):`<path d="${outlines[side]}"/>`
 return `<svg viewBox="0 0 48 48" aria-hidden="true">${paths}</svg>`
}
export function frame(el){
 const {clientWidth:w,clientHeight:h}=el
 const line=(a,b)=>`M ${a+b} ${a} H${w-a-b}l${b} ${b} V${h-a-b}l-${b} ${b} H${a+b}l-${b} -${b} V${a+b}Z`
 const corner=`<path d="M14 92v-48L44 14H92M22 81V53l31-31h28M24 65l41-41M32 73q2-23 27-27L46 59q4-25 27-27"/><path fill="#c69a59" d="M29 22l2 5 6 2-6 2-2 6-2-6-6-2 6-2zM14 83l3 6-3 6-3-6zM83 14l6-3 6 3-6 3z"/>`
 el.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="#ae8654" stroke-width="1.1"><path d="${line(8,26)}" stroke-width="1.8"/><path d="${line(15,24)}" opacity=".53"/><path d="${line(21,25)}" stroke-dasharray="4 4" opacity=".38"/>${[0,1,2,3].map(i=>`<g transform="translate(${i&1?w:0} ${i&2?h:0}) scale(${i&1?-1:1} ${i&2?-1:1})">${corner}</g>`).join('')}</svg>`
}
