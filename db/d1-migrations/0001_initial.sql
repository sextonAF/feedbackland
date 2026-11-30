-- Initial Cloudflare D1 schema; independent of the upstream PostgreSQL schema.
-- UUIDs use SQLite randomness; timestamps use UTC ISO 8601.
PRAGMA foreign_keys = ON;
CREATE TABLE "user" (
 id TEXT PRIMARY KEY NOT NULL, name TEXT, email TEXT NOT NULL, photoURL TEXT,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE org (
 id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 orgSubdomain TEXT NOT NULL UNIQUE, isClaimed INTEGER NOT NULL DEFAULT 0 CHECK(isClaimed IN (0,1)),
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 platformTitle TEXT NOT NULL DEFAULT 'Feedback board', platformDescription TEXT, logo TEXT, orgName TEXT, orgUrl TEXT
);
CREATE TABLE user_org (
 userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, orgId TEXT NOT NULL REFERENCES org(id) ON DELETE CASCADE,
 role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')), PRIMARY KEY(userId,orgId)
);
CREATE TABLE feedback (
 id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 authorId TEXT REFERENCES "user"(id) ON DELETE CASCADE, orgId TEXT NOT NULL REFERENCES org(id) ON DELETE CASCADE,
 title TEXT NOT NULL, description TEXT NOT NULL,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 category TEXT CHECK(category IN ('idea','issue','general feedback')),
 upvotes INTEGER NOT NULL DEFAULT 0 CHECK(upvotes>=0),
 status TEXT CHECK(status IN ('under consideration','planned','in progress','done','declined')),
 embedding TEXT
);
CREATE TABLE comment (
 id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 content TEXT NOT NULL, authorId TEXT NOT NULL REFERENCES "user"(id),
 postId TEXT NOT NULL REFERENCES feedback(id) ON DELETE CASCADE,
 parentCommentId TEXT REFERENCES comment(id) ON DELETE CASCADE,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 updatedAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 upvotes INTEGER NOT NULL DEFAULT 0 CHECK(upvotes>=0), embedding TEXT
);
CREATE TABLE user_upvote (
 userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, contentId TEXT NOT NULL,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY(userId,contentId)
);
CREATE TABLE activity_seen (
 userId TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE, itemId TEXT NOT NULL, PRIMARY KEY(userId,itemId)
);
CREATE TABLE admin_invites (
 id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 email TEXT NOT NULL, orgId TEXT NOT NULL REFERENCES org(id) ON DELETE CASCADE,
 token TEXT NOT NULL UNIQUE DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE rate_limit (
 key TEXT PRIMARY KEY NOT NULL, count INTEGER NOT NULL DEFAULT 0,
 windowStart TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE insights (
 id TEXT PRIMARY KEY NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(random() & 3),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
 orgId TEXT NOT NULL REFERENCES org(id) ON DELETE CASCADE, title TEXT NOT NULL, description TEXT NOT NULL,
 upvotes INTEGER NOT NULL DEFAULT 0, commentCount INTEGER NOT NULL DEFAULT 0,
 status TEXT CHECK(status IN ('under consideration','planned','in progress','done','declined')),
 ids TEXT NOT NULL CHECK(json_valid(ids) AND json_type(ids)='array'), priority REAL NOT NULL DEFAULT 0,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 category TEXT CHECK(category IN ('idea','issue','general feedback')), effort TEXT,
 reach REAL NOT NULL DEFAULT 0, momentum REAL NOT NULL DEFAULT 0,
 signals TEXT CHECK(signals IS NULL OR json_valid(signals)),
 firstSeenAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 lastSeenAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 isArchived INTEGER NOT NULL DEFAULT 0 CHECK(isArchived IN (0,1))
);
CREATE TABLE insight_reports (
 id INTEGER PRIMARY KEY AUTOINCREMENT, orgId TEXT NOT NULL REFERENCES org(id) ON DELETE CASCADE,
 createdAt TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 postsTotal INTEGER NOT NULL DEFAULT 0, postsAnalyzed INTEGER NOT NULL DEFAULT 0,
 postsClustered INTEGER NOT NULL DEFAULT 0, insightCount INTEGER NOT NULL DEFAULT 0,
 newInsightCount INTEGER NOT NULL DEFAULT 0, archivedInsightCount INTEGER NOT NULL DEFAULT 0, model TEXT
);
CREATE INDEX comment_author_id_index ON comment(authorId);
CREATE INDEX comment_parent_comment_id_index ON comment(parentCommentId);
CREATE INDEX comment_post_id_index ON comment(postId,createdAt,id);
CREATE INDEX feedback_orgid_idx ON feedback(orgId,createdAt,id);
CREATE INDEX feedback_status_idx ON feedback(orgId,status,createdAt,id);
CREATE INDEX idx_feedback_upvotes ON feedback(orgId,upvotes,id);
CREATE INDEX insights_org_archived_idx ON insights(orgId,isArchived);
CREATE INDEX insight_reports_org_created_idx ON insight_reports(orgId,createdAt DESC);
CREATE INDEX user_upvote_content_id_idx ON user_upvote(contentId);
CREATE INDEX user_org_org_id_idx ON user_org(orgId);
