# Story: credits

- **Story, characters, dialogue (English and Spanish), missions:** made for this game.
- **Voices** (`assets/story/voice/`, when they are there): synthetic, made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad (Apache License 2.0), run through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) (MIT). Its own stock voices, some of them mixed and shifted in pitch; no real person is imitated, and nobody was recorded. How they were made: `tools/story/voice.py`.
- Pictures of the street cameras (assets/story/cctv/): taken in the game itself with tools/story/cctv.js, ours.
- Walter's postcards (`assets/story/cards/`): pictures of the game itself, taken and faded by `tools/story/cards.js` and `cards.py`.
