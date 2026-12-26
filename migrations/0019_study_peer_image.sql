-- Group study call: each person's Google profile picture (a Google image address, checked before it is stored),
-- shown in their tile while their camera is off.
ALTER TABLE study_peers ADD COLUMN image TEXT NOT NULL DEFAULT '' CHECK (length(image) <= 400);
