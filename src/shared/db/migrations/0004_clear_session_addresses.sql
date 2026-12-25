-- Sessions no longer store the visitor's address and browser; remove the ones already stored.
UPDATE "session" SET "ip_address" = NULL, "user_agent" = NULL;
