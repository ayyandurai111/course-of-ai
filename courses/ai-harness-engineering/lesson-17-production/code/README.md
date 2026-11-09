# my-harness

A small agent harness called `minihar`. It has a loop, file tools served over MCP, context
trimming, a prompt in a file, notes, helper agents, a fence and a gate, traces and evals, skills,
hooks, answer checks, streaming and a worker for background jobs.

## Set up

    python -m venv .venv
    source .venv/bin/activate        (Windows: .venv\Scripts\activate)
    pip install -r requirements.txt
    pip install -e .
    cp .env.example .env             then paste your key from https://build.nvidia.com into .env
    python scripts/check_setup.py

## Run

    python scripts/run.py "Which Python file in the workspace folder is the longest?"
    python scripts/worker.py         runs the jobs in var/jobs/
    python scripts/make_evals.py     then: python scripts/run_evals.py
    python scripts/skills.py status
    pytest                           fast checks, no network

The agent works inside `workspace/` and nowhere else. It never touches its own code. Everything
the program makes (notes, traces, checkpoints, jobs, results) goes to `var/`, which is not in git.

## Run in Docker

    docker build -t my-harness .
    docker run --rm --env-file .env -v "$PWD/var:/app/var" my-harness
