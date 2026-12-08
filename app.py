import os

os.environ.setdefault("HF_HOME", "/tmp/huggingface")

# IMPORTANT: `spaces` must be imported BEFORE any torch-importing module on ZeroGPU Spaces
try:
    import spaces  # type: ignore[import-not-found]
    import gradio as gr  # type: ignore[import-not-found]

    @spaces.GPU
    def _zerogpu_health(ping: str = "ping") -> str:
        return f"ok:{ping}"

    with gr.Blocks() as _zerogpu_blocks:
        _inp = gr.Textbox(value="ping")
        _out = gr.Textbox()
        _btn = gr.Button("Check")
        _btn.click(fn=_zerogpu_health, inputs=_inp, outputs=_out)

    _HAS_ZEROGPU_GRADIO = True
except ImportError:
    _HAS_ZEROGPU_GRADIO = False

import uvicorn

from api.server import app, mount_frontend_static

if _HAS_ZEROGPU_GRADIO:
    # Attaches ZeroGPUMiddleware so lifespan.startup sends POST /startup-report to ZeroGPU host
    app = gr.mount_gradio_app(app, _zerogpu_blocks, path="/_gradio")

# Mount React SPA static files & catch-all at '/' last so '/api/*' and '/_gradio' take priority
mount_frontend_static(app)

if __name__ == "__main__":
    host = os.getenv("GRADIO_SERVER_NAME") or "0.0.0.0"
    port = int(os.getenv("GRADIO_SERVER_PORT") or os.getenv("PORT") or "7860")
    uvicorn.run(app, host=host, port=port)
