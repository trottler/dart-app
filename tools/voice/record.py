"""Speaks every phrase and checks it with speech recognition. Finished clips are skipped, so it can be run again.
Run: python3 record.py <models folder> <output folder> [part] [parts]   (needs: pip install numpy soundfile sherpa-onnx)"""
import difflib, json, os, re, sys
import numpy as np, sherpa_onnx as s, soundfile as sf
from phrases import de, en, phrases

MODELS, OUT = sys.argv[1], sys.argv[2]
shard, shards = (int(x) for x in (sys.argv[3:5] or (0, 1)))
VOICE = int(os.environ.get('VOICE', 1))  # 1 female, 5 male
T = MODELS + '/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
def tts(threads=1):
    c=s.OfflineTtsConfig(); m=c.model.supertonic
    m.duration_predictor=T+'duration_predictor.int8.onnx';m.text_encoder=T+'text_encoder.int8.onnx';m.vector_estimator=T+'vector_estimator.int8.onnx';m.vocoder=T+'vocoder.int8.onnx';m.tts_json=T+'tts.json';m.unicode_indexer=T+'unicode_indexer.bin';m.voice_style=T+'voice.bin'
    c.model.num_threads=threads; return s.OfflineTts(c)
def say(t,text,lang,sid,speed=1.0,steps=12):
    g=s.GenerationConfig(); g.sid=sid;g.speed=speed;g.num_steps=steps;g.extra={'lang':lang}
    a=t.generate(text,g); return np.array(a.samples,dtype=np.float32),a.sample_rate
def asr(threads=2):
    P = MODELS + '/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/'
    return s.OfflineRecognizer.from_transducer(encoder=P+'encoder.int8.onnx',decoder=P+'decoder.int8.onnx',joiner=P+'joiner.int8.onnx',tokens=P+'tokens.txt',model_type='nemo_transducer',num_threads=threads)
def hear(r,x,sr):
    x=np.concatenate([np.zeros(sr//3),x,np.zeros(sr//2)]).astype(np.float32)
    st=r.create_stream(); st.accept_waveform(sr,x); r.decode_stream(st); return st.result.text
def norm(x,lang):
    f=de if lang=='de' else en
    x=re.sub(r'\d+',lambda m:f(int(m[0])) if int(m[0])<200 else m[0],x)
    return re.sub(r'[^a-zäöü]','',x.lower().replace('ß','ss').replace('hundredand','hundred and'))
def trim(x,sr):
    e=np.sqrt(np.convolve(x*x,np.ones(441)/441,'same')); k=np.where(e>.006)[0]
    if not len(k): return x[:0]
    a,b=max(0,k[0]-int(.02*sr)),min(len(x),k[-1]+int(.06*sr)); x=x[a:b].copy()
    n=int(.008*sr); x[:n]*=np.linspace(0,1,n); x[-3*n:]*=np.linspace(1,0,3*n); return x
t, r = tts(1), asr(1)
jobs=[(l,k,v) for l in('de','en') for k,v in phrases(l).items()][shard::shards]
for l,k,v in jobs:
    p=f'{OUT}/{l}/{k.replace("#","_")}'
    if os.path.exists(p+'.json'): continue
    os.makedirs(os.path.dirname(p),exist_ok=True); best=None
    for text,sp in ((v,1.05),(v,.97),(v.replace('!','.'),1.0),(v.replace('.','!'),1.1),(v,.9)):
        y,sr=say(t,text,l,VOICE,speed=sp,steps=10); y=trim(y,sr); h=hear(r,y,sr) if len(y) else ''
        s=difflib.SequenceMatcher(None,norm(v,l),norm(h,l)).ratio()
        if best is None or s>best[0]: best=(s,h,y,sp)
        if s>.97: break
    sf.write(p+'.wav',best[2],sr); json.dump([best[0],v,best[1],len(best[2])/sr],open(p+'.json','w'))
