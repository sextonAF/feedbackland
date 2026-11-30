-- Atomic claims and invitation redemption through command tables.
-- No command records survive successful execution.
CREATE TABLE org_claim_command (
 orgId TEXT NOT NULL REFERENCES org(id), userId TEXT NOT NULL REFERENCES "user"(id)
);
CREATE TRIGGER org_claim_execute AFTER INSERT ON org_claim_command BEGIN
 SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM org WHERE id=NEW.orgId AND isClaimed=0)
 THEN RAISE(ABORT,'Organization already claimed or missing') END;
 INSERT INTO user_org(userId,orgId,role) VALUES(NEW.userId,NEW.orgId,'admin')
 ON CONFLICT(userId,orgId) DO UPDATE SET role='admin';
 UPDATE org SET isClaimed=1 WHERE id=NEW.orgId;
 DELETE FROM org_claim_command WHERE rowid=NEW.rowid;
END;
CREATE TABLE admin_invite_command (
 orgId TEXT NOT NULL REFERENCES org(id), userId TEXT NOT NULL REFERENCES "user"(id), token TEXT NOT NULL
);
CREATE TRIGGER admin_invite_execute AFTER INSERT ON admin_invite_command BEGIN
 SELECT CASE WHEN NOT EXISTS (
 SELECT 1 FROM admin_invites i JOIN "user" u ON u.id=NEW.userId
 WHERE i.orgId=NEW.orgId AND i.token=NEW.token AND lower(i.email)=lower(u.email)
 ) THEN RAISE(ABORT,'Invalid administrator invitation') END;
 INSERT INTO user_org(userId,orgId,role) VALUES(NEW.userId,NEW.orgId,'admin')
 ON CONFLICT(userId,orgId) DO UPDATE SET role='admin';
 DELETE FROM admin_invites WHERE orgId=NEW.orgId AND token=NEW.token;
 DELETE FROM admin_invite_command WHERE rowid=NEW.rowid;
END;
