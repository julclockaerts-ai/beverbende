import { DatabaseSync } from 'node:sqlite';

// The development server runs the same queries and transactions as Pages.
export function localDatabase(path = ':memory:') {
  const sqlite = new DatabaseSync(path);
  function prepare(sql, args = []) {
    return {
      bind: (...values) => prepare(sql, values),
      run() { return { results: sqlite.prepare(sql).all(...args) }; },
    };
  }
  return {
    prepare,
    batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(stmt => stmt.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
