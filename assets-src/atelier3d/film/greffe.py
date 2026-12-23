# Remplace un morceau du film (images A à B, multiples de 12) dans les 7 vidéos, sans toucher au reste :
#   python3 greffe.py <images larges f%04d.jpg> <images hautes f%04d.jpg> <A> <B> <dossier des vidéos> <sortie>
import subprocess as sp, sys, os, json
W,T,A,B,SRC,OUT=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),sys.argv[5],sys.argv[6]
os.makedirs(OUT,exist_ok=True); FPS=24
J=[('540p',W,960,540,32),('1080p',W,1920,1080,23),('1440p',W,2560,1440,25),('2160p',W,3840,2160,27),('mobile-540',T,540,960,32),('mobile-720',T,720,1280,25),('mobile-1080',T,1080,1920,26)]
only=os.environ.get('ONLY'); J=[j for j in J if not only or j[0] in only.split(',')]
run=lambda *a: sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,a)],check=True)
for n,im,w,h,crf in J:
    f=f'{SRC}/accueil-v6-{n}.mp4'; t=f'{OUT}/{n}'
    bs=['-c','copy','-bsf:v','h264_mp4toannexb','-f','h264']
    run('-i',f,'-frames:v',A,*bs,t+'.a'); run('-ss',f'{B/FPS:.4f}','-i',f,*bs,t+'.c')
    scale=f'scale={w}:{h}:flags=lanczos,setsar=1'
    run('-framerate',FPS,'-start_number',A,'-i',im,'-frames:v',B-A,'-an','-c:v','libx264','-preset','slow','-pix_fmt','yuv420p','-profile:v','high','-g',12,'-keyint_min',12,'-sc_threshold',0,'-bf',0,
        '-x264-params','aq-mode=3:aq-strength=0.9','-crf',crf,'-vf',f'fps={FPS},{scale}','-f','h264',t+'.b')
    with open(t+'.264','wb') as o:
        for k in 'abc': o.write(open(f'{t}.{k}','rb').read())
    run('-framerate',FPS,'-i',t+'.264','-c','copy','-bsf:v','setts=pts=N*50000:dts=N*50000:duration=50000','-video_track_timescale',12288,'-movflags','+faststart',f'{OUT}/accueil-v6-{n}.mp4')
    nb=sp.run(['ffprobe','-v','error','-select_streams','v:0','-count_packets','-show_entries','stream=nb_read_packets,width,height,level,pix_fmt,color_range,color_space,avg_frame_rate,time_base,duration','-of','json',f'{OUT}/accueil-v6-{n}.mp4'],capture_output=True,text=True).stdout
    print(n,round(os.path.getsize(f)/2**20,1),'->',round(os.path.getsize(f'{OUT}/accueil-v6-{n}.mp4')/2**20,1),'Mio',json.loads(nb)['streams'][0],flush=True)
    for k in ('a','b','c','264'): os.remove(f'{t}.{k}')
