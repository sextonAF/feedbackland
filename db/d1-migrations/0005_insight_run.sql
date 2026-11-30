-- One atomic write for the entire insights run, including archive changes and report.
CREATE TABLE insight_run_command (
 orgId TEXT NOT NULL REFERENCES org(id),
 payload TEXT NOT NULL CHECK(json_valid(payload)),
 createdAt TEXT NOT NULL
);
CREATE TRIGGER insight_run_execute AFTER INSERT ON insight_run_command BEGIN
 UPDATE insights SET
 title=json_extract(j.value,'$.title'), description=json_extract(j.value,'$.description'),
 ids=json_extract(j.value,'$.ids'), priority=json_extract(j.value,'$.priority'),
 reach=json_extract(j.value,'$.reach'), momentum=json_extract(j.value,'$.momentum'),
 upvotes=json_extract(j.value,'$.upvotes'), commentCount=json_extract(j.value,'$.commentCount'),
 category=json_extract(j.value,'$.category'), effort=json_extract(j.value,'$.effort'),
 signals=json_extract(j.value,'$.signals'), lastSeenAt=NEW.createdAt, isArchived=0
 FROM json_each(NEW.payload,'$.insights') AS j
 WHERE insights.orgId=NEW.orgId AND insights.id=json_extract(j.value,'$.existingId');
 INSERT INTO insights(orgId,title,description,ids,priority,reach,momentum,upvotes,commentCount,category,effort,signals,createdAt,firstSeenAt,lastSeenAt)
 SELECT NEW.orgId,json_extract(value,'$.title'),json_extract(value,'$.description'),json_extract(value,'$.ids'),
 json_extract(value,'$.priority'),json_extract(value,'$.reach'),json_extract(value,'$.momentum'),
 json_extract(value,'$.upvotes'),json_extract(value,'$.commentCount'),json_extract(value,'$.category'),
 json_extract(value,'$.effort'),json_extract(value,'$.signals'),NEW.createdAt,NEW.createdAt,NEW.createdAt
 FROM json_each(NEW.payload,'$.insights') WHERE json_extract(value,'$.existingId') IS NULL;
 UPDATE insights SET isArchived=1 WHERE orgId=NEW.orgId AND id IN
 (SELECT value FROM json_each(NEW.payload,'$.archiveIds'));
 INSERT INTO insight_reports(orgId,createdAt,postsTotal,postsAnalyzed,postsClustered,insightCount,newInsightCount,archivedInsightCount,model)
 VALUES(NEW.orgId,NEW.createdAt,json_extract(NEW.payload,'$.run.postsTotal'),
 json_extract(NEW.payload,'$.run.postsAnalyzed'),json_extract(NEW.payload,'$.run.postsClustered'),
 json_extract(NEW.payload,'$.run.insightCount'),json_extract(NEW.payload,'$.run.newInsightCount'),
 json_extract(NEW.payload,'$.run.archivedInsightCount'),json_extract(NEW.payload,'$.run.model'));
 DELETE FROM insight_run_command WHERE rowid=NEW.rowid;
END;
