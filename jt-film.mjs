import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
const [frames='work/jt-frames',out='work/嘉泰广场·18秒漫游.mp4']=process.argv.slice(2)
const cn='/System/Library/Fonts/STHeiti Medium.ttc',en='/System/Library/Fonts/Supplemental/Arial.ttf'
const shots=[[0,104,'南桥栈道'],[105,194,'滨水跑道'],[195,314,'宴嬉路'],[315,434,'北桥日落'],[435,539,'南桥入夜']]
const credit='© OpenStreetMap contributors · Overture Maps Foundation'
const filters=[]
const label=(font,text,pt,x,y,c,options='')=>'drawtext=fontfile='+font+":text='"+text+"':fontsize="+pt+':x='+x+':y='+y+':fontcolor='+c+':shadowx=1:shadowy=1:shadowcolor=black@0.64'+options
if(fs.existsSync(cn)&&fs.existsSync(en)){
 filters.push('drawbox=x=25:y=641:w=3:h=51:color=0xF6D496@0.94:t=fill')
 filters.push(label(cn,'砀山   /   嘉泰广场',15,40,641,'0xFFE6B6'))
 for(const [start,end,name] of shots)filters.push(label(cn,name,25,40,667,'white',":enable='between(n,"+start+","+end+")'"))
 filters.push(label(en,credit,13,'w-tw-19','h-27','white@0.87'))
}
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const cmd=spawnSync('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-framerate','30','-i',frames+'/%04d.jpg','-frames:v','540','-vf',filters.join(','),'-an','-c:v','libx264','-preset','slow','-crf','20','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-metadata','title=砀山 · 嘉泰广场','-metadata','comment=WebGL 定步长导出 · '+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',out],{stdio:'inherit'})
if(cmd.error)throw cmd.error
process.exitCode=cmd.status??1
