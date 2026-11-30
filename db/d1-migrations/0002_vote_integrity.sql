-- Keep cached vote totals synchronized with the canonical user_upvote table.
-- D1 executes each trigger in the same atomic statement as the vote change.
CREATE TRIGGER vote_insert AFTER INSERT ON user_upvote BEGIN
 UPDATE feedback SET upvotes=upvotes+1 WHERE id=NEW.contentId;
 UPDATE comment SET upvotes=upvotes+1 WHERE id=NEW.contentId;
END;
CREATE TRIGGER vote_delete AFTER DELETE ON user_upvote BEGIN
 UPDATE feedback SET upvotes=MAX(0,upvotes-1) WHERE id=OLD.contentId;
 UPDATE comment SET upvotes=MAX(0,upvotes-1) WHERE id=OLD.contentId;
END;
CREATE TRIGGER feedback_vote_cleanup AFTER DELETE ON feedback BEGIN
 DELETE FROM user_upvote WHERE contentId=OLD.id;
 DELETE FROM activity_seen WHERE itemId=OLD.id;
END;
CREATE TRIGGER comment_vote_cleanup AFTER DELETE ON comment BEGIN
 DELETE FROM user_upvote WHERE contentId=OLD.id;
 DELETE FROM activity_seen WHERE itemId=OLD.id;
END;
-- Repair totals if the migration is applied to populated D1 tables.
UPDATE feedback SET upvotes=(SELECT count(*) FROM user_upvote WHERE contentId=feedback.id);
UPDATE comment SET upvotes=(SELECT count(*) FROM user_upvote WHERE contentId=comment.id);
