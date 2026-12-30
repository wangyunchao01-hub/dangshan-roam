import {spawnSync} from 'node:child_process'
const [first,second,target]=process.argv.slice(2)
const shots=[[0,119,'滨水跑道','侧面步态'],[120,209,'林下步道','迎面行走'],[210,314,'宴嬉路','来车与车轮'],[315,449,'宴嬉路','享界 S9T']]
const cn='/System/Library/Fonts/STHeiti Medium.ttc',en='/System/Library/Fonts/Supplemental/Arial.ttf'
const credit='© OpenStreetMap contributors · Overture Maps Foundation'
const filters=['[0:v][1:v]hstack=inputs=2','pad=1600:832:0:64:color=0x142327',
 'drawbox=x=799:y=0:w=2:h=832:color=0x142327:t=fill']
const label=(font,text,size,x,y,c,options='')=>'drawtext=fontfile='+font+":text='"+text+"':fontsize="+size+':x='+x+':y='+y+':fontcolor='+c+options
for(const offset of [0,800]){
 const accent=offset?'0xFFD493':'0xDAE3E5'
 filters.push('drawbox=x='+(offset+24)+':y=20:w=4:h=24:color='+accent+':t=fill')
 filters.push(label(cn,offset?'第二版':'第一版',25,offset+43,19,accent))
 for(const [start,end,name,topic] of shots){
  const when=":enable='between(n,"+start+","+end+")'"
  filters.push(label(cn,'／   '+topic,22,offset+137,21,'0xe5edef',when))
  filters.push(label(cn,'砀山   ·   '+name,19,(offset+776)+'-tw',22,'0xb0c1c3',when))
 }
}
filters.push(label(en,credit,14,'w-tw-14','h-24','white@0.84',':shadowx=1:shadowy=1:shadowcolor=black@0.88'))
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const result=spawnSync('ffmpeg',['-nostdin','-v','error',...[first,second].flatMap(d=>['-framerate','30','-i',d+'/%04d.jpg']),'-filter_complex',filters.join(','),'-frames:v','450','-an','-c:v','libx264','-preset','medium','-crf','18','-color_primaries','bt709','-colorspace','bt709','-color_trc','bt709','-movflags','+faststart','-metadata','title=嘉泰广场 · 人物与车辆两版对比','-metadata','comment='+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',target],{stdio:'inherit'})
if(result.error)throw result.error
process.exitCode=result.status??1
