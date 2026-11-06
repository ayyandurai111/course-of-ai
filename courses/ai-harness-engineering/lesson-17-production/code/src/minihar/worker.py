# worker.py  (Lesson 17: runs the jobs in var/jobs/ and writes the answers to var/results/)
import asyncio
import glob
import json
import os

os.environ["MINIHAR_NONINTERACTIVE"] = "1"  # no person is at the keyboard
os.environ["MINIHAR_STREAM"] = "0"  # nobody is watching, so do not stream

import openai  # noqa: E402  (the settings above must be set before minihar is imported)

from minihar import config, loop  # noqa: E402

MAX_AT_ONCE = 2


async def handle(path, gate):
    with open(path, encoding="utf-8") as f:
        job = json.load(f)
    out_path = config.RESULTS_DIR / (job["id"] + ".json")
    if out_path.exists():
        return  # this job is already done
    async with gate:
        try:
            answer = await loop.run_once(job["goal"], run_id=job["id"])
            result = {"id": job["id"], "status": "done", "answer": answer}
        except (openai.RateLimitError, openai.InternalServerError) as e:
            result = {"id": job["id"], "status": "retry_later", "error": type(e).__name__}
        except Exception as e:
            result = {"id": job["id"], "status": "failed", "error": str(e)}
    if result["status"] != "retry_later":
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(result, f)
    print(job["id"], result["status"])


async def main():
    config.JOBS_DIR.mkdir(parents=True, exist_ok=True)
    config.RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    gate = asyncio.Semaphore(MAX_AT_ONCE)  # at most this many jobs at a time
    paths = sorted(glob.glob(str(config.JOBS_DIR / "*.json")))
    await asyncio.gather(*(handle(p, gate) for p in paths))


if __name__ == "__main__":
    asyncio.run(main())
