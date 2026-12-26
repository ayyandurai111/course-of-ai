-- New display names for two categories. The ids (and so the MCP addresses) stay the same.
UPDATE categories SET name = 'AI Engineer' WHERE id = 'developer';
UPDATE categories SET name = 'Founder' WHERE id = 'professional';
