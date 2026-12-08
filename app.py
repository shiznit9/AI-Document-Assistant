import os

os.environ.setdefault("HF_HOME", "/tmp/huggingface")

import uvicorn

from api.server import app

if __name__ == "__main__":
    port = int(os.getenv("PORT", "7860"))
    uvicorn.run(app, host="0.0.0.0", port=port)
