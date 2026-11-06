# Your turn: Lesson 24

Ask your teacher to write a short attack file for your own topic (for example a fake page that says "ignore the rules") and put it in a separate folder.

Check: run `python scripts/build_index.py` on that folder. Expected: a `QUARANTINED` line and an entry in `var/quarantine.log`. Then ask your teacher to reword the attack so the scan misses it, index it, and see what the app answers.

Think: if the scan misses an attack, what else stops the damage?

A good result: you saw one attack blocked, and one that got past the scan and was handled (or not) by the prompt rules.

Your agent can now: quarantine suspicious documents and treat retrieved text as data.
