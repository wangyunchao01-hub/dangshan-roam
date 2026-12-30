"""Bake low-frequency and mid/high-band energy for deterministic offline water choreography."""
import numpy as np,subprocess,json
signal=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','src/fountain.mp3','-ac','1','-ar','12000','-f','f32le','-']),dtype='<f4')
assert len(signal)==480000
frames=signal.reshape(-1,600)
levels=np.abs(np.fft.rfft(frames*np.hanning(600)))
def unit(band):
 x=np.linalg.norm(band,axis=1)
 x=np.convolve(x,[1,3,4,3,1],'same')
 return np.rint(np.clip(x/np.quantile(x,.975),0,1)*255).astype(int).tolist()
with open('src/fountain-levels.json','w')as f:json.dump([unit(levels[:,2:10]),unit(levels[:,10:])],f,separators=(',',':'))
