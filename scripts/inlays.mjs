import {writeFileSync} from 'node:fs'
const ring=(r,w=1)=>`<circle r="${r}" stroke-width="${w}"/>`
const repeat=(n,shape)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${i*360/n})">${shape}</g>`).join('')
const path=d=>'<path d="'+d+'"/>'
const star=path('M0 -15 3 -3 12 0 3 3 0 15 -3 3 -12 0 -3 -3Z')
const dial=ring(286,2)+ring(278)+repeat(72,path('M0-278v8'))+ring(248)
const stud=(x,y,r=5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const dashed=(radius,dash,width=2)=>'<circle r="'+radius+'" stroke-dasharray="'+dash+'" stroke-width="'+width+'"/>'
const diamond=path('M0 -22 11 0 0 22 -11 0Z')
const corners=repeat(4,path('M-120-120H120V120')+path('M-113-112H112V112'))
const circuits=corners+repeat(4,
  path('M-102-120V-165L-136-199V-240M-84-120V-195L-111-222V-263M-66-120V-180M-48-120V-232L-25-255V-287M-30-120V-192L-7-215V-268M-12-120V-167M6-120V-185L29-208V-279M24-120V-182L47-205V-262M42-120V-164M60-120V-183L88-211V-259M78-120V-171L106-199M96-120V-159L136-199V-240M120-120L196-196M150-170L185-205')+
  [[-136,-245],[-111,-268],[-66,-185],[-25,-292],[-7,-273],[-12,-172],[29,-284],[47,-267],[42,-169],[88,-264],[109,-202],[136,-245],[199,-199],[188,-208]].map(([x,y])=>stud(x,y)).join(''))+
  path('M-75-75H75V75H-75Z M-55-55H55V55H-55Z')+repeat(4,path('M-63-83V-101M-42-83V-101M-21-83V-101M0-83V-101M21-83V-101M42-83V-101M63-83V-101'))+stud(-38,-38)
const cranium=path('M0-132C-116-132-147-53-111 23L-115 62-70 76-56 126Q0 146 56 126L70 76 115 62 111 23C147-53 116-132 0-132Z M0 22-14 54 0 48 14 54Z M-52 88Q0 110 52 88M0 98V125M-18 97V123M18 97V123M-36 94V118M36 94V118M-27-128-44-90-19-77-34-57')
const socket=path('M19 5Q38-15 90-25Q108 25 57 37Q23 42 19 5Z M73-21 87-55')
const skull=cranium+socket+'<g transform="scale(-1 1)">'+socket+'</g>'
const flask=path('M-48-150H48V-126H-48Z M-37-126V-72A114 114 0 1 0 37-72V-126M-96 8C-22-46 41 49 96 6A102 102 0 1 1-96 8Z M-73 44Q-69 101-9 122')+stud(31,68,14)+stud(55,24,8)+stud(-22,-25,11)+stud(7,-66,7)
const inlays={
  circuit:circuits,
  skull:ring(285,2)+ring(276)+dashed(258,'2 10',7)+repeat(8,path('M0-248 27-194 0-161-27-194Z M0-248V-161 M-74-225 0-161 74-225')+stud(0,-194,12))+ring(155,2)+skull,
  orbit:'<g transform="rotate(-16)">'+ring(110,4)+ring(119)+ring(131)+path('M-310 0Q-237-24-176-20C-89-19-124-157 0-157S87-19 176-20Q237-24 310 0Q0 76-310 0ZM-296 0Q0 38 296 0M-260-5Q0-36 260-5M-169-9C-71-12-123-143 0-143S71-12 169-9')+'</g>'+dashed(235,'57 13')+repeat(10,'<g transform="translate(0 -259)">'+star+'</g>'),
  corona:ring(285)+ring(276,2)+repeat(24,path('M0-269 11-117 0-92-11-117ZM0-269V-124 M13-128 28-210 21-132')+stud(0,-117,4))+ring(89,3)+ring(80)+repeat(8,'<g transform="translate(0 -52)">'+diamond+'</g>'),
  potion:ring(283,2)+ring(275)+repeat(8,path('M0-250C-95-185-33-135 43-185Q141-237 0-250Z M0-250Q-46-188 43-185')+stud(8,-218,12)+'<g transform="translate(88 -223)">'+star+'</g>')+ring(165,2)+flask,
  hide:ring(277,4)+dashed(265,'9 6',3)+ring(250)+repeat(8,path('M0-238Q-125-139 0-93Q125-139 0-238Z M0-220Q-81-142 0-107Q81-142 0-220Z M0-196V-117')+stud(0,-159,15))+ring(82,3)+dashed(73,'8 6')+repeat(6,'<g transform="translate(0 -34)">'+diamond+'</g>'),
  hazard:ring(278,3)+ring(248,2)+dashed(263,'22 15',20)+ring(224)+repeat(3,path('M-27 47 -102 177A204 204 0 0 0 102 177L27 47A54 54 0 0 1-27 47ZM-22 62-88 172A193 193 0 0 0 88 172L22 62A66 66 0 0 1-22 62Z')+stud(0,-185,8))+ring(35,6)+ring(25),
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
