CREATE TABLE users (
  id TEXT PRIMARY KEY, provider TEXT NOT NULL, sub TEXT NOT NULL, name TEXT NOT NULL,
  terms TEXT NOT NULL, created INTEGER NOT NULL, apple_refresh TEXT, banned INTEGER NOT NULL DEFAULT 0, UNIQUE (provider, sub));
CREATE TABLE sessions (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions (user_id);
-- rev는 목록마다 1씩 커지는 변경 번호. 앱은 마지막 rev 뒤에 바뀐 것만 받는다. 지운 글은 deleted=1, 내용은 비운다
CREATE TABLE entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT, list TEXT NOT NULL, rev INTEGER NOT NULL, user_id TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL DEFAULT '', value TEXT, dedupe TEXT, at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0);
CREATE UNIQUE INDEX entries_rev ON entries (list, rev);
CREATE INDEX entries_user ON entries (user_id, list, deleted, at);
CREATE UNIQUE INDEX entries_dedupe ON entries (dedupe) WHERE dedupe IS NOT NULL;
