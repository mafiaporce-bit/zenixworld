// The causeways, transfer apron and bridge rails share this elevation.
export const terminals=[
 {id:0,name:'Crane Harbor',z:367,lane:389.5,dx:0,loader:1,berth:{x:1340.5,z:367},channel:{x:1367,z:367}},
 {id:1,name:'Sunbird Port',z:1470,lane:1492.5,dx:1103,loader:3,berth:{x:1340.5,z:1470},channel:{x:1367,z:1470}}
]
export const terminalAt=z=>terminals[Number(z>918.5)]
export const roadY=(x,z)=>z<920?Math.max(1.02,4.05-(x-1090)*.033-.47*Math.max(0,1-(x-1090)/16)):Math.max(1.02,11.34-(x-1070)*.067-1.31*Math.max(0,1-(x-1070)/20))
export const rampZ=-14.15
export function roadSurface(x,z){
 if(x<1070||x>1240.3)return -Infinity
 const l=terminalAt(z).lane
 if(x<(l<920?1090:1070)||Math.abs(z-l)>7.5)return -Infinity
 return roadY(x,l)
}
