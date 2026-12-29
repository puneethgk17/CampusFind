// The storage layer reads one versioned snapshot. All DSA work happens in memory.
export const selectBoard = "SELECT revision, payload FROM board WHERE id = 1";
export const insertBoard = "INSERT OR IGNORE INTO board(id, revision, payload) VALUES(1, 1, ?)";
export const updateBoard = "UPDATE board SET revision = revision + 1, payload = ? WHERE id = 1 AND revision = ?";
