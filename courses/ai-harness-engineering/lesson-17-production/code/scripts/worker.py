# worker.py: run every job in var/jobs/ and write the answers to var/results/.
import asyncio

from minihar import worker

asyncio.run(worker.main())
