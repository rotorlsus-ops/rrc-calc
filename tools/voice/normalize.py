import os,sys,subprocess,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
def one(p):
    t='/tmp/n_'+os.path.basename(p)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,t+'.wav'],check=True)
    x,sr=sf.read(t+'.wav');pk=np.abs(x).max();rm=np.sqrt((x**2).mean())
    if pk<1e-4:return 0
    g=min(0.62/pk,0.13/max(rm,1e-6))
    if 0.9<g<1.12:os.remove(t+'.wav');return 0
    sf.write(t+'.wav',np.clip(x*g,-0.98,0.98),sr)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',t+'.wav','-ac','1','-b:a','40k',p],check=True);os.remove(t+'.wav');return 1
fs=[f'kitchen/{l}/{f}' for l in sys.argv[1:] for f in os.listdir('kitchen/'+l) if f.endswith('.mp3')]
with ThreadPoolExecutor(8) as ex:print(sum(ex.map(one,fs)),len(fs))
