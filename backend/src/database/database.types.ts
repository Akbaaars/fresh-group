export interface DatabaseResult<T> {
  rows: T[];
  rowCount: number;
}

export interface Queryable {
  query<T>(sql: string, params?: readonly unknown[]): Promise<DatabaseResult<T>>;
}

export interface Database extends Queryable {
  withTransaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>;
  ping(): Promise<void>;
}

export const DATABASE = Symbol('FRESH_GROUP_DATABASE');
