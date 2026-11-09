# Dockerfile: run the worker on a server. Build it with:  docker build -t my-harness .
FROM python:3.12-slim
WORKDIR /app

# Install the packages first, so Docker can reuse this step when only your code changes.
COPY pyproject.toml requirements.txt ./
COPY src ./src
RUN pip install --no-cache-dir -r requirements.txt && pip install --no-cache-dir -e .

COPY scripts ./scripts
COPY prompts ./prompts
COPY skills ./skills
COPY workspace ./workspace

# var/ holds jobs, results and checkpoints. Mount it from outside so a restart does not lose it.
VOLUME /app/var
CMD ["python", "scripts/worker.py"]
