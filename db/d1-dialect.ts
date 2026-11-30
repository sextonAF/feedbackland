import "server-only";
import {
  SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler,
  type CompiledQuery, type DatabaseConnection, type Dialect, type Driver,
  type Kysely, type QueryResult,
} from "kysely";

type Value = string | number | null | ArrayBuffer;
export interface D1Binding {
  prepare(sql: string): {
    bind(...values: Value[]): {
      all(): Promise<{success: boolean; results?: Record<string, unknown>[]; meta: {changes?: number; last_row_id?: number}; error?: string}>;
    };
  };
}
export function encodeD1Value(value: unknown): Value {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "boolean") return Number(value);
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "bigint") {
    const n=Number(value);
    if (!Number.isSafeInteger(n)) throw new Error("D1 integer exceeds safe range");
    return n;
  }
  if (value instanceof ArrayBuffer) return value;
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer,value.byteOffset,value.byteLength).slice().buffer;
  if (typeof value === "object") return JSON.stringify(value);
  throw new Error("Unsupported D1 parameter type");
}
const timestamps = new Set(["createdAt","updatedAt","firstSeenAt","lastSeenAt","windowStart"]);
const booleans = new Set(["isArchived","isClaimed","hasUserUpvote","isSeen","orgIsClaimed"]);
const numerics = new Set(["upvotes","commentCount","recentCommentCount","priority","reach","momentum","postsTotal","postsAnalyzed","postsClustered","insightCount","newInsightCount","archivedInsightCount","totalItemsCount"]);
export function decodeD1Row(row: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(row).map(([key,value])=>{
    if (value==null) return [key,value];
    if ((timestamps.has(key) || /(?:CreatedAt|UpdatedAt|_createdAt|_updatedAt)$/.test(key)) && typeof value==="string") return [key,new Date(value)];
    if ((booleans.has(key) || key==="org_isClaimed")) return [key,value===1 || value===true];
    if (numerics.has(key)) return [key,String(value)];
    if ((key==="ids" || key==="signals") && typeof value==="string") return [key,JSON.parse(value)];
    return [key,value];
  }));
}
class D1Connection implements DatabaseConnection {
  constructor(private readonly binding: D1Binding) {}
  async executeQuery<R>(query: CompiledQuery): Promise<QueryResult<R>> {
    const result=await this.binding.prepare(query.sql).bind(...query.parameters.map(encodeD1Value)).all();
    if (!result.success) throw new Error(result.error || "D1 query failed");
    const mutation = /^\s*(INSERT|UPDATE|DELETE|REPLACE)\b/i.test(query.sql);
    return {
      rows:(result.results ?? []).map(decodeD1Row) as R[],
      ...(mutation ? {numAffectedRows:BigInt(result.meta.changes ?? 0)} : {}),
    };
  }
  async *streamQuery<R>(): AsyncIterableIterator<QueryResult<R>> {
    throw new Error("D1 streaming queries are not supported");
  }
}
class D1Driver implements Driver {
  constructor(private readonly resolve: ()=>D1Binding) {}
  async init(): Promise<void> {}
  async acquireConnection(): Promise<DatabaseConnection> { return new D1Connection(this.resolve()); }
  async beginTransaction(): Promise<void> { throw new Error("Use an atomic D1 statement or batch instead of interactive transactions"); }
  async commitTransaction(): Promise<void> { throw new Error("Interactive transactions are not supported"); }
  async rollbackTransaction(): Promise<void> { throw new Error("Interactive transactions are not supported"); }
  async releaseConnection(): Promise<void> {}
  async destroy(): Promise<void> {}
}
export class CloudflareD1Dialect implements Dialect {
  constructor(private readonly resolve: ()=>D1Binding) {}
  createAdapter() { return new SqliteAdapter(); }
  createDriver() { return new D1Driver(this.resolve); }
  createQueryCompiler() { return new SqliteQueryCompiler(); }
  createIntrospector(db: Kysely<any>) { return new SqliteIntrospector(db); }
}
