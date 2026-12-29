"""Speaks every phrase and checks it with speech recognition. Finished clips are skipped, so it can be run again.
Run: python3 record.py <models folder> <output folder> <f or m> [part] [parts]   (needs: pip install numpy soundfile soxr sherpa-onnx)"""
import difflib, json, os, re, sys
import numpy as np, sherpa_onnx as s, soundfile as sf, soxr
from phrases import de, en, phrases

MODELS, OUT, CALLER = sys.argv[1:4]
PART, PARTS = (int(x) for x in (sys.argv[4:6] or (0, 1)))
VOICE, PITCH = {'f': (1, 1), 'm': (5, 1.3)}[CALLER]  # the funny male voice is raised like a cartoon character
SPEED = 0.88


def speaker(threads=1):
    t = MODELS + '/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'
    c = s.OfflineTtsConfig()
    m = c.model.supertonic
    m.duration_predictor, m.text_encoder = t + 'duration_predictor.int8.onnx', t + 'text_encoder.int8.onnx'
    m.vector_estimator, m.vocoder = t + 'vector_estimator.int8.onnx', t + 'vocoder.int8.onnx'
    m.tts_json, m.unicode_indexer, m.voice_style = t + 'tts.json', t + 'unicode_indexer.bin', t + 'voice.bin'
    c.model.num_threads = threads
    return s.OfflineTts(c)


def say(tts, text, lang, speed):
    g = s.GenerationConfig()
    g.sid, g.speed, g.num_steps, g.extra = VOICE, speed / PITCH, 10, {'lang': lang}
    a = tts.generate(text, g)
    x = np.array(a.samples, dtype=np.float32)
    # Spoken slower, then played faster: that raises the pitch and keeps the pace.
    return trim(x if PITCH == 1 else soxr.resample(x, a.sample_rate, a.sample_rate / PITCH), a.sample_rate), a.sample_rate


def trim(x, sr):
    loud = np.where(np.sqrt(np.convolve(x * x, np.ones(441) / 441, 'same')) > 0.006)[0]
    if not len(loud):
        return x[:0]
    x = x[max(0, loud[0] - int(0.02 * sr)):loud[-1] + int(0.06 * sr)].copy()
    n = int(0.008 * sr)
    x[:n] *= np.linspace(0, 1, n)
    x[-3 * n:] *= np.linspace(1, 0, 3 * n)
    return x


def listener(threads=1):
    p = MODELS + '/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8/'
    return s.OfflineRecognizer.from_transducer(encoder=p + 'encoder.int8.onnx', decoder=p + 'decoder.int8.onnx', joiner=p + 'joiner.int8.onnx', tokens=p + 'tokens.txt', model_type='nemo_transducer', num_threads=threads)


def hear(asr, x, sr):
    st = asr.create_stream()
    st.accept_waveform(sr, np.concatenate([np.zeros(sr // 3), x, np.zeros(sr // 2)]).astype(np.float32))
    asr.decode_stream(st)
    return st.result.text


def likeness(text, heard, lang):
    def plain(x):
        x = re.sub(r'\d+', lambda m: (de if lang == 'de' else en)(int(m[0])) if int(m[0]) < 200 else m[0], x)
        x = re.sub(r'[^a-zäöü]', '', x.lower().replace('ß', 'ss'))
        return x.replace('mist', 'missed') if lang == 'en' else x  # they sound the same
    return difflib.SequenceMatcher(None, plain(text), plain(heard)).ratio()


if __name__ == '__main__':
    tts, asr = speaker(), listener()
    for lang, key, text in [(l, k, t) for l in ('de', 'en') for k, t in phrases(l, CALLER).items()][PART::PARTS]:
        path = f'{OUT}/{lang}/{key.replace("#", "_")}'
        if os.path.exists(path + '.json'):
            continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        best = None
        for words, speed in ((text, 1), (text, 0.93), (text.rstrip('.!?') + '!', 1.0), (text, 1.07)):
            x, sr = say(tts, words, lang, SPEED * speed)
            heard = hear(asr, x, sr)
            score = likeness(text, heard, lang)
            if best is None or score > best[0]:
                best = (score, heard, x)
            if score > 0.97:
                break
        sf.write(path + '.wav', best[2], sr)
        json.dump([best[0], text, best[1], len(best[2]) / sr], open(path + '.json', 'w'))
