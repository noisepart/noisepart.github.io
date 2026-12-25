-- 닉네임을 바꾼 날과 그날 바꾼 횟수. name_day가 오늘보다 뒤면 그날까지 바꿀 수 없다 (관리자가 초기화한 이름)
ALTER TABLE users ADD COLUMN name_day INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN name_count INTEGER NOT NULL DEFAULT 0;
CREATE INDEX users_name ON users (name COLLATE NOCASE);
