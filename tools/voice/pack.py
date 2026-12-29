"""Turns <folder>/de/*.wav and <folder>/en/*.wav into web/voice-de-<f or m>.bin and web/voice-en-<f or m>.bin.
Run: python3 pack.py <folder> <f or m>   (needs: pip install numpy soundfile lameenc soxr)"""
import json, pathlib, struct, sys
import lameenc, numpy as np, soundfile as sf, soxr
from phrases import phrases

RATE = 24000
src, web = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parents[2] / 'web'
for lang in ('de', 'en'):
    index, data = {}, b''
    for key in phrases(lang, sys.argv[2]):
        x, sr = sf.read(src / lang / f'{key.replace("#", "_")}.wav', dtype='float32')
        x = soxr.resample(x, sr, RATE)
        loud = x[np.abs(x) > 0.02]  # the same loudness for every clip
        x = x * min(0.16 / np.sqrt((loud ** 2).mean()), 0.97 / np.abs(x).max())
        e = lameenc.Encoder()
        e.set_bit_rate(48); e.set_in_sample_rate(RATE); e.set_channels(1); e.set_quality(2); e.silence()
        mp3 = bytes(e.encode((x * 32767).astype('<i2').tobytes()) + e.flush())
        index[key] = [len(data), len(mp3)]
        data += mp3
    head = json.dumps(index, separators=(',', ':')).encode()
    (web / f'voice-{lang}-{sys.argv[2]}.bin').write_bytes(struct.pack('<I', len(head)) + head + data)
    print(lang, len(index), 'clips', len(data) // 1024, 'KB')
