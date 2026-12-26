import {volcano,volcanoSample,volcanoView} from './caldera.js'
// Nova archipelago. One metre per world unit. North is negative Z.
import {terminalAt} from './freightRoad.js'
export const sea=-4, edge=32000
const {abs,min,max,sin,cos,hypot,atan2}=Math
const sat=x=>max(0,min(1,x))
const smooth=x=>{const a=sat(x);return a*a*(3-2*a)}

// Island centres, horizontal radii and summit height. The city is the central landmass.
export const islands=[
 ['Plover Cay',1880,-375,255,325,55],
 ['Hippo Lagoon',1930,560,198,177,16],
 ['Beacon Ridge',2250,-1830,714,635,276],
 ['The Needles',1170,-2080,212,328,137],
 ['Northwatch',-450,-2870,845,910,342],
 ['Kite Island',-1870,-1910,326,228,49],
 ['Moon Bay',-2720,180,1010,1210,241],
 ['Pelican Keys',-1590,1610,230,303,32],
 ['Southhaven',230,2570,998,762,178],
 ['Tern Rock',1560,2100,206,240,92],
 ['Dragon Island',3510,1390,984,1090,380],
 ['Manta Atoll',4350,-480,499,360,55],
 ['Windward',5390,-2400,840,990,210],
 ['Drift Key',3830,-3690,430,420,119],
 ['Stormwall',1220,-5460,1540,1020,518],
 ['Starfish Sands',-1620,-5010,540,395,36],
 ['Silver Cape',-3680,-3710,1050,1100,420],
 ['Turtle Key',-4820,-1190,289,248,30],
 ['West Passage',-5640,490,825,895,132],
 ['Heron Head',-4570,2640,528,650,286],
 ['Rainfall Island',-2660,3820,1320,970,465],
 ['Fin Rock',-810,4840,255,217,65],
 ['Orchid Isles',1940,4870,1090,1450,326],
 ['Coral Key',3770,3510,435,403,72],
 ['Last Light',5810,4440,828,1090,380],
 ['East Shoals',5980,1130,442,381,48],
 ['North Star',5520,-5680,797,650,279],
 ['Mist Islands',-5870,-5620,630,825,159],
 ['Solace',-5320,5600,734,976,285],
 ['Seabird',-1680,6530,382,405,103],
 ['South Reef',4200,6370,473,410,38],
 ['Snowcrown',-3900,-14100,2450,2350,742],['Glacier Bay',2460,-15340,1780,2100,502],
 ['Aurora',5820,-25170,4190,2730,810],['Frost Strait',-11100,-20950,2900,4200,520],
 ['White Isles',-19400,-16710,2080,2160,421],['Icefall',-25370,-25440,3580,2950,695],
 ['Saffron Sands',12800,3000,2460,2200,231],['Dune Sea',21500,700,3790,4770,395],
 ['Amber Bay',13200,-6520,1450,2170,203],['Mirage',25750,-13100,2900,2180,323],
 ['Red Canyon',16100,-16700,3020,2200,413],['Golden Gate',22400,-25300,2840,3140,680],
 ['Cloud Forest',-14230,-6200,2690,3100,590],['Western Wilds',-14820,3420,2280,2890,342],
 ['Sequoia',-27510,2500,2450,3810,540],['Emerald Isle',-25120,-8230,2390,1950,423],
 ['Jade Arch',-24710,14300,2600,3270,617],['Crescent',-14020,13210,2870,2780,261],
 ['Laguna',-24240,25900,2590,2850,145],['Forest Isle',-13700,25100,3470,3470,560],
 ['Juniper',-2500,13800,3030,3170,481],['Lotus',2550,25530,3900,2740,427],
 ['Seastar',7710,14400,2580,2290,384],['Horizon',17400,13900,2770,1890,470],
 ['Oasis',25830,12130,1710,2880,542],['Southern Cross',22100,25540,3880,3610,556],['Starfall Cay',2120,80,199,182,8],
 ['Rain Coast',14060,22800,2200,2930,327],
 ['Sunbird Island',1040,1470,175,163,11],
 [volcano.name,volcano.x,volcano.z,volcano.rx,volcano.rz,335]
].map(([name,x,z,rx,rz,h],i)=>({name,x,z,rx,rz,h,seed:1.716*i+.35,r:min(rx,rz)}))

// The capital has a rounded coastline, with a wide leeward beach to the east.
export function mainCoast(x,z){
 const a=atan2(z,x)
 return 1135+41*sin(4*a)+23*sin(9*a)-16*sin(16*a)+7*sin(23*a)
    -Math.pow(x**6+z**6,1/6)
}
export function eastShore(z){
 let lo=860,hi=1380
 for(let i=0;i<19;i++){
   const x=(lo+hi)*.5
   if(mainCoast(x,z)>0)lo=x;else hi=x
 }
 return (lo+hi)*.5
}
export function islandCoast(b,x,z){
 const u=(x-b.x)/b.rx,v=(z-b.z)/b.rz,a=atan2(v,u),k=b.seed
 return b.r*(1+.11*sin(3*a+k)+.056*sin(6*a-k)+.044*cos(9*a+k*3)+.014*cos(17*a+k)-hypot(u,v))
}
export function coast(x,z){
 let d=mainCoast(x,z)
 if(d>0)return d
 for(const b of islands){
   if(max(abs(x-b.x)-b.rx*1.25,abs(z-b.z)-b.rz*1.25)>-d*1.7)continue
   d=max(d,islandCoast(b,x,z))
 }
 return d
}
// Palm River is a tidal channel through the eastern jungle. Its upstream
// pool has a rounded end. The outlet widens across the sand into the sea.
// Keep navigation on the outer coast so ships never try to enter the creek.
export function riverZ(x){
 return 475-16*sin((x-1115)/25)+5*cos((x-1075)/14)
}
export function riverWidth(x){
 return 17.7+2.5*sin((x-923)/18)+1.5*cos(x/9)+9*smooth((x-1142)/46)
}
export function riverBank(x,z){
 if(x<865||x>1220||z<365||z>586)return 1e4
 const t=max(931,min(1188,x))
 return hypot(x-t,z-riverZ(t))-riverWidth(t)
}
export function tidalCoast(x,z,d=mainCoast(x,z)){
 return min(d,riverBank(x,z))
}
// Three continuous gradients. Sand flats extend thirteen metres, followed
// by a gentle swimming area and then the steeper slope toward the reef.
export function shelfDepth(out){
 const m=max(0,out),a=min(11,max(0,m-13)),b=max(0,m-24)
 return min(60,.03*m+.08*a*a/11+.16*b+.009*b*b)
}
function riverDepth(x,z,bank){
 const fill=smooth(-bank/8.3)
 return fill*(.302+.036*sin(x*.115+z*.157)+.024*cos(x*.21-z*.098))
}
export function waterDepth(x,z){
 const bank=riverBank(x,z),d=coast(x,z)
 return max(shelfDepth(-d),bank<0?riverDepth(x,z,bank):0)
}
export function mainlandHeight(x,z,d){
 const bank=riverBank(x,z)
 const depth=bank<0?riverDepth(x,z,bank):0
 if(d<0||bank<0)return sea-max(shelfDepth(-d),depth)
 const clear=max(abs(x),abs(z))-854
 if(clear<0)return -.24
 const dunes=.65+.27*sin(x*.042+z*.017)+.23*cos(z*.05-x*.033)
 const hills=(1-smooth((x-570)/430))*(.46+.3*cos(x*.01+z*.013)+.21*sin(z*.023-x*.018))
 const land=sea+min(1,d/54)*4.8+smooth((d-34)/83)*(dunes*4+39*hills)*smooth(clear/62)
   -1.12*(1-smooth(clear/32))
 if(bank>47)return land
 const strand=min(land,sea+bank*.075)
 return strand+(land-strand)*smooth((bank-6)/41)
}
export function islandHeight(b,x,z,d){
 if(d<=0)return sea-shelfDepth(-d)
 if(b.name===volcano.name)return volcanoSample(x,z)
 if(b.name==="Starfall Cay")return sea+8*smooth(d/64)
 const beach=min(b.r*.22,48),u=(x-b.x)/b.r,v=(z-b.z)/b.r,k=b.seed
 const ramp=smooth((d-beach*.6)/(b.r*.67))
 const base=.73+.16*sin(5*u+3*v+k)+.135*cos(7*v-1.5*u-k)
 const ridge=.06*sin(16*u+3*v+k)*cos(13*v-4*u)+.035*cos(27*v+4*u+k)*sin(23*u-v)
 return sea+4.85*min(1,d/beach)+(b.h-1)*ramp*(base+ridge)
}
export function ground(x,z){
 if(abs(x)<850&&abs(z)<850)return 0
 if(abs(x)<1310&&abs(z)<1310){
   const d=mainCoast(x,z)
   if(d>0)return max(sea,mainlandHeight(x,z,d))
 }
 for(const b of islands){
   if(abs(x-b.x)>b.rx*1.25||abs(z-b.z)>b.rz*1.25)continue
   const d=islandCoast(b,x,z)
   if(d>0)return islandHeight(b,x,z,d)
 }
 return sea
}
export const shoreStructures=[
 {x:1286,z:366.5,w:92,d:77,h:1},
 {x:1264,z:367,w:5,d:5,h:38},{x:1308,z:367,w:5,d:5,h:41},
 {x:eastShore(-110)-37,z:-110,w:11,d:11,h:ground(eastShore(-110)-37,-110)+49},
 {x:eastShore(-110)-49,z:-95,w:13,d:9,h:ground(eastShore(-110)-49,-95)+7},
 {x:eastShore(85)+39,z:85,w:150,d:7,h:1.5},
 {x:eastShore(85)+96,z:85,w:12,d:10,h:8},
 {x:eastShore(85)+54,z:78,w:9,d:8,h:6},
 {x:eastShore(154)-25,z:154,w:7,d:6,h:ground(eastShore(154)-25,154)+7},
 {x:1286,z:1469.5,w:92,d:77,h:1},
 {x:1264,z:1470,w:5,d:5,h:38},{x:1308,z:1470,w:5,d:5,h:41}
]
export const ports=[
 {name:'Crane Harbor',icon:'🏗️',x:1332,z:455,y:24,yaw:.34},
 {name:'Hippo Lagoon',icon:'🦛',x:1910,z:774,y:8,yaw:0},
 {name:'Dragon Island',icon:'🐉',x:3408,z:2374,y:11,yaw:0},
 {name:'Whale Reef',icon:'🐋',x:1306,z:226,y:1,yaw:0},
 {name:'Tiger Trail',icon:'🐅',x:1962,z:668,y:16,yaw:0},
 {name:'Elephant Bay',icon:'🐘',x:1890,z:709,y:13,yaw:0},
 {name:'Palm Beach',x:eastShore(255)-4,z:255,y:29,yaw:.22},
 {name:'Nova City',x:0,z:294,y:74,yaw:0},
 {name:'Lighthouse',x:eastShore(-110)+44,z:-33,y:36,yaw:.79},
 {name:'Snowcrown',icon:'🏔️',x:-3830,z:-11710,y:98,yaw:.35},
 {name:'Saffron Sands',icon:'🏜️',x:12730,z:5070,y:115,yaw:-.33},
 {name:'Cloud Forest',icon:'🌳',x:-14230,z:-3180,y:77,yaw:.07},
 {name:'Open Ocean',x:3300,z:-1320,y:18,yaw:.48},
 {name:'Starfall Cay',icon:'🚀',x:2152,z:164,y:35,yaw:.365},
 {name:'Coral Garden',icon:'🪸',x:1232,z:274,y:34,yaw:0},
 {name:'Sunbird Port',icon:'⚓',x:1332,z:1558,y:32,yaw:.34},
 {name:'Palm River',icon:'🏞️',x:1078,z:riverZ(1078),yaw:-1.25,y:23},
 volcanoView
]
export function region(x,z){
 if(hypot(x-volcano.x,z-volcano.z)<1160)return volcano.name
 const port=terminalAt(z)
 if(x>=(port.id?1070:1090)&&x<=1240&&abs(z-port.lane)<=7.5)return port.name
 if(x>=1220&&x<=1385&&z>=1412&&z<=1601)return 'Sunbird Port'
 if(riverBank(x,z)<16&&mainCoast(x,z)>-4)return 'Palm River'
 if(x>=1220&&x<=1385&&z>=309&&z<498)return 'Crane Harbor'
 if(abs(x)<870&&abs(z)<870)return 'Nova City'
 if(abs(x)<1330&&abs(z)<1330){
  const d=mainCoast(x,z)
  if(d>=-138){
   if(x>930&&abs(z)<610)return 'Palm Beach'
   return z< -820?'North Shore':z>820?'South Beach':'Nova Coast'
  }
 }
 for(const b of islands)if(abs(x-b.x)<b.rx*1.28+70&&abs(z-b.z)<b.rz*1.28+70&&islandCoast(b,x,z)>-70)return b.name
 return 'Open Ocean'
}
