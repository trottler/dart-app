# The caller's voice

- `phrases.py`: every text, in German and English. Keys with `#` are versions of the same line; add more by adding to the list.
- `record.py`: speaks the texts with Supertonic 3 (Supertone Inc.; code under the MIT licence, model under OpenRAIL-M), voice number 5, run locally with sherpa-onnx. Each clip is checked with speech recognition and tried again when it is not understood.
- `pack.py`: makes `web/voice-de.bin` and `web/voice-en.bin` from the recordings.

Both models come from the sherpa-onnx releases on GitHub (`tts-models` and `asr-models`): `sherpa-onnx-supertonic-3-tts-int8-2026-05-11` and `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`.
