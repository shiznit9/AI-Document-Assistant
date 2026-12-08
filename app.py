import os

os.environ.setdefault("HF_HOME", "/tmp/huggingface")

import uvicorn

try:
    import spaces

    @spaces.GPU
    def _zerogpu_ready() -> str:
        return "ready"
except ImportError:
    pass

from api.server import app

if __name__ == "__main__":
    port = int(os.getenv("PORT", "7860"))
    uvicorn.run(app, host="0.0.0.0", port=port)
