# The caller's voice

- `phrases.py`: every text, in German and English. The male caller has lines of his own. Keys with `#` are versions of the same line; add more by adding to the list.
- `record.py`: speaks the texts with sherpa-onnx, on your own computer. The callers are Supertonic 3 voices 1 (female) and 5 (male) (Supertone Inc.; code under the MIT licence, model under OpenRAIL-M). Each clip is checked with speech recognition and tried again when it is not understood.
- `pack.py`: makes `web/voice-<language>-<f or m>.bin` from the recordings.

The models come from the sherpa-onnx releases on GitHub (`tts-models` and `asr-models`): `sherpa-onnx-supertonic-3-tts-int8-2026-05-11` and `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`.
