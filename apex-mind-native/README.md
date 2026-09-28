# Existing owned Yui runtime

Source imported from the owner's existing `C:\Apex\apex-flow-digital-hq\apex-mind-native` checkout, without changing that checkout. This is the owner's custom PyTorch model/runtime; Ollama is not used. Training data and checkpoint files remain outside Git.

## Run on the existing PC

Use the existing Python environment at `C:\Apex\apex-flow-digital-hq\apex-mind-native\.venv\Scripts\python.exe`. It currently has PyTorch 2.13.0+cu130 and working CUDA support. Dependency portability to another machine has not yet been validated.

Set these server environment variables privately:

- `APEX_MIND_MODEL_FILE`: absolute path to `models/gen2-instruct-v2/yui-gen2-instruct-v2-best.pt` in the original installation.
- `APEX_MIND_TOKENIZER_DIR`: absolute path to its `tokenizer-gen2` directory.
- `APEX_INFERENCE_API_KEY`: a private random value of at least 32 characters, also supplied to the web/Core server.

From this directory run that Python executable with `-m apex_mind.api_server`. It binds to `127.0.0.1:8741`. Configure the web/Core server with `APEX_INFERENCE_URL=http://127.0.0.1:8741/v1` and `APEX_INFERENCE_MODEL=yui-apex-mind-gen2` when running natively on the same PC. Inside Docker, localhost refers to the container; a private host connection must be configured separately. Do not expose this development HTTP server directly to the internet.

The imported API now requires bearer authentication for completions, limits request size and serializes inference by rejecting overlapping requests. Model loading uses weights-only checkpoint deserialization. Model and tokenizer paths are configurable. Existing local originals and checkpoint bytes were preserved.

## Measured capability limits

Checkpoint: 81,941,120 parameters, 1,024-token context, 312.6 MiB file. On the owner's RTX 3050 6 GB, three short raw-model samples took 1.9–2.7 seconds each and peak allocated GPU memory was about 625 MiB. All three samples returned unrelated answers to basic operational reasoning, coding and arithmetic prompts. These timings do not measure correct task completion.

Identity self-test passes, but this checkpoint is not validated for autonomous business reasoning or Builder code generation. The deterministic tool router and actual model generation must be evaluated separately. Connecting it to the website does not fix model quality. The original runtime's self-reported source/verification fields are not independent evidence of correctness.

## Smoke test

Run `python -m unittest discover -s tests`. Tests exercise the HTTP authentication, request-size and concurrency guards with a stub response; no model or business data is loaded.
