# The caller's voice

- `phrases.py`: every text, in German and English. Keys with `#` are versions of the same line; add more by adding to the list.
- `record.py`: speaks the texts with sherpa-onnx, on your own computer. The female caller and the German male caller are Supertonic 3 voices 1 and 6 (Supertone Inc.; code under the MIT licence, model under OpenRAIL-M). The English male caller is Irish: speaker p245, from Dublin, of the Piper voice `en_GB-vctk-medium`, made from the CSTR VCTK Corpus (University of Edinburgh, CC BY 4.0). Each clip is checked with speech recognition and tried again when it is not understood.
- `pack.py`: makes `web/voice-<language>-<f or m>.bin` from the recordings.

The models come from the sherpa-onnx releases on GitHub (`tts-models` and `asr-models`): `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `vits-piper-en_GB-vctk-medium` and `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8`.
