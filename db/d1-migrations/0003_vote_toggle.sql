-- A conflict update is used only by the explicit toggle path.
CREATE TRIGGER vote_toggle AFTER UPDATE OF contentId ON user_upvote
WHEN NEW.contentId=OLD.contentId AND NEW.userId=OLD.userId
BEGIN
 DELETE FROM user_upvote WHERE userId=NEW.userId AND contentId=NEW.contentId;
END;
