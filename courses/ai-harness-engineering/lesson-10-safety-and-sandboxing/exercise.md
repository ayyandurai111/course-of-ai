# Your turn: Safety, Permissions, and Sandboxing

Your agent has no tool that runs commands, on purpose. If your goal needs one, it must run inside a container with no network, a read-only view of the workspace folder, a time limit and a memory limit. This is the Docker command your teacher can start from (the flags can differ on your system):

    docker run --rm --network none --read-only --tmpfs /tmp \
      --memory 512m --cpus 1 --pids-limit 100 \
      --cap-drop ALL --security-opt no-new-privileges \
      -v "$PWD/workspace":/work:ro -w /work \
      python:3.12-slim python -c "print('hello from the sandbox')"

Ask your teacher to write a `run_python(code)` tool for the server that starts this command with Python's `subprocess.run`, with a `timeout`, and returns at most a few thousand characters of output. It must be marked `readOnlyHint=False`, so the gate asks you every time.

Then answer this yourself: with this tool, which legs of the lethal trifecta does your agent have now?

Your agent can now: stay inside a fence, ask you before risky actions, treat outside text as data, and keep a record of every call.
