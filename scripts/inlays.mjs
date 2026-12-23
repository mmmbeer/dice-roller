import {writeFileSync} from 'node:fs'
const ring=(r,w=1)=>`<circle r="${r}" stroke-width="${w}"/>`
const repeat=(n,shape)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${shape}</g>`).join('')
const path=d=>'<path d="'+d+'"/>'
const star=path('M0 -15 3 -3 12 0 3 3 0 15 -3 3 -12 0 -3 -3Z')
const dial=ring(286,2)+ring(278)+repeat(72,path('M0-278v8'))+ring(248)
const inlays={
  sun:dial+repeat(16,path('M0-267 22-152 0-179 -22-152Z M0-267V-179 M0-165Q57-180 42-219Q88-155 40-142'))+ring(149,3)+ring(138)+repeat(12,path('M0-138 55 -10 0-60 -55-10Z'))+ring(52),
  rose:ring(282)+ring(272,2)+repeat(12,path('M0-269C-125-192-45-92 0-72C45-92 125-192 0-269ZM0-242Q-59-148 0-83Q59-148 0-242ZM0-202V-85')+'<circle cy="-255" r="4"/>')+ring(67)+ring(58,2),
  compass:dial+repeat(8,path('M0-293 38-88 0-53 -38-88Z M0-293V-53M-38-88 0-200 38-88')+'<g transform="rotate(22.5)">'+path('M0-190 20-86 0-71 -20-86Z M0-190V-71')+'</g>')+ring(49,2)+ring(40)+ring(175)+ring(183),
  knot:ring(288,2)+ring(279)+ring(231,2)+repeat(8,path('M0-270Q-36-204 -98-237Q-54-293 0-241Q54-293 98-237Q36-204 0-270ZM0-220C-204-82-92 117 0 117S204-82 0-220ZM0-198C-178-68-76 102 0 102S178-68 0-198Z'))+ring(62),
  moon:ring(284,2)+ring(274)+ring(228)+repeat(12,'<g transform="translate(0 -251)">'+star+'</g>')+path('M76-166A182 182 0 1 0 165 77A161 161 0 0 1 76-166ZM13-153A154 154 0 0 0-58 142')+'<g transform="translate(66 -43) scale(6)">'+star+'</g>'+repeat(10,'<g transform="translate(0 -201) scale(.5)">'+star+'</g>'),
  snow:ring(275)+ring(248)+repeat(6,path('M0-298V0M-60-241 0-181 60-241M-83-209 0-126 83-209M0-126 107-63 0-50 -107-63ZM0-278 16-252 0-226 -16-252Z')+'<g transform="rotate(30)">'+path('M0-191V-68M-31-165 0-134 31-165')+'</g>')
}
for(const [name,body] of Object.entries(inlays)){
  writeFileSync('dist/'+name+'.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-320 -320 640 640" fill="none" stroke="white" stroke-width="1.8" stroke-linejoin="round">${body}</svg>`)
}
