DIRBUCKET / FARAD BACKEND API
=============================

1. Extract the "farad" folder and "requirements.txt" into:
   Dir_Bucket/Backend/

   The final layout must look like:
   Backend/
     farad/
       __init__.py
       config.py
       engine.py
       schemas.py
       api.py
     outputs/
       retrieval_index.faiss
       retrieval_chunks.parquet
       retrieval_corpus.parquet
       attribution_index.faiss
       attribution_windows.parquet
       provider_secret_keys.json
       simhash_projection.npy
     requirements.txt

   Do not replace or delete the existing Backend/farad JSON dataset folder.
   IMPORTANT: Your current Backend/farad folder already contains numbered
   JSON files. To avoid overwriting it, extract these Python files into a
   NEW folder named "farad_api" instead, OR rename the existing JSON folder
   to "farad_data" only after making a backup.

2. Recommended safe layout:
   Backend/
     farad_api/
       __init__.py
       config.py
       engine.py
       schemas.py
       api.py
     outputs/
     main.ipynb
     requirements.txt

3. If using the safe "farad_api" folder, change imports in api.py:
   Replace:
       from . import config
       from .engine import FaradEngine
       from .schemas import (
   with:
       from . import config
       from .engine import FaradEngine
       from .schemas import (
   (No changes are needed; module package name is selected at launch.)

4. From the project root, install only the API server packages first:
   .\Backend\.venv\Scripts\python.exe -m pip install fastapi "uvicorn[standard]"

5. Start the server from the project root:
   .\Backend\.venv\Scripts\python.exe -m uvicorn farad_api.api:app --app-dir Backend --host 127.0.0.1 --port 8000

6. Open:
   http://127.0.0.1:8000/docs
   http://127.0.0.1:8000/health

NOTES
-----
- The API reads existing artifacts; it does not regenerate them.
- The attribution FAISS index is loaded only when /api/attribute is first used.
- Ollama must be running locally at http://localhost:11434 with llama3.2:latest.
- The .env OpenAI key is not read or used.
- Watermark scores are raw, uncalibrated directional scores, not a
  definitive watermark-presence verdict.
