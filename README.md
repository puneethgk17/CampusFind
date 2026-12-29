# CampusFind

A campus lost and found board with 60 fictional reports, explained matches, private FIFO claim review and a repeatable performance comparison. This is an AI-assisted reference implementation for individual study. The student must write and explain the assessed algorithms before claiming individual authorship.

**Repository** · https://github.com/puneethgk17/CampusFind

**Public deployment** · https://campusfind-3qc7.onrender.com/

The free demo can take time to wake up. Changes may reset after a restart. Use synthetic data only.

![The CampusFind item board showing the first eight synthetic reports](board.png)

## Run locally

Use Node.js 24 LTS, or Node.js 22.13 or newer with the built-in SQLite module. There are no runtime dependencies.

```sh
node server.js
```

Open http://127.0.0.1:3000 in a browser. The terminal prints a temporary local reviewer key on each start. Keep it private. The SQLite file is created at `.data/board.sqlite`. Restarting preserves the data. Stop with Ctrl+C. If the port is in use, set the PORT environment variable.

## Walkthrough

1. Open CF-0001. The first candidate is CF-0009, a backpack at the same location two days apart. CF-0013 initially has no match.
2. Search part of a name or category. Change to **Exact ID** for a hash lookup. Try CF-9999. Switch between the two sorts and either date or name order.
3. Post a fictional report. Save a change, delete it and use **Undo delete**. Report authors can manage their own open reports. The reviewer can also manage the sample items. Browser ownership lasts seven days unless cookies are removed.
4. Claim CF-0002 and CF-0003 with fictional clues. Open **My claims**. No actual personal information should be entered.
5. In a separate browser session open **Review desk** and use the key. Compare the first clue with the physical item, then check the verification box. Approve only after handover. Reject if the evidence fails. Refresh the claimant view to see the outcome. Use **Lock desk** when done.
6. Open **Performance** and try both name and date. The measurements use deterministic data independent of current board changes.

## Implementation

| Requirement | Main code | How it is used |
| --- | --- | --- |
| F1 | dsa.js, board.js | A singly linked list holds non-deleted reports. Tail insertion is O(1). Removal scans O(n). Returned reports are read-only. |
| F2 | dsa.js | Normalized substring search scans the list. A rolling hash with separate chaining resolves exact report IDs. A miss returns null. |
| F3 | dsa.js, app.js | Bubble sort exits on a clean pass. Insertion sort shifts a sorted prefix. Both are stable and run on a copy of references. |
| F4 | Catalogue.matches | A category hash table indexes open found items. Exact names or shared words of at least three characters, exact locations and dates within three days add one reason each. At least one clue is needed. Insertion sort ranks by reason count. |
| F5 | Board.apply | A linked FIFO queue accepts claims. A server-side key, explicit verification and the correct queue head are required. Approval closes competing claims for that item and keeps unrelated claims in order. Rejection leaves the item open. |
| F6 | Board.deleted | The deletion stack is shared. Only the author of the top report or reviewer can undo it. Restore updates both indexes. |
| F7 | bench.js | Paired lookups target the last ID. Sorts use identical input and must agree on every ID. The table includes elapsed time, comparisons and complexity. |

The server reads a single versioned snapshot and rebuilds the linked structures on each request. The user interface rebuilds public indexes after each response. SQLite stores the data without doing any assessed search, sorting or matching. A stale revision returns HTTP 409. Refresh before resubmitting changes. The snapshot design adds linear work to requests, even when the in-memory operation is constant time.

## Reproduce the evidence

```sh
node --test core.test.js http.test.js
node measure.js
```

The test suite uses disposable databases. Built-in sorting is used only as a test oracle. The optional browser suite requires Playwright and installed Google Chrome. Install with `npm install --no-save --package-lock=false playwright`, then run `node browser.cjs`. Set CF_SHOTS to an output directory to capture fresh screenshots. See [the test notes](TESTING.md) for measured outcomes.

## Host the Node service

Use a single web service with HTTPS termination. Select this public repository and branch main. Use Node 24, build command `node --version`, start command `node server.js`, HOST set to 0.0.0.0 and the platform-provided PORT. Set REVIEW_KEY privately to a random value at least 24 characters long. Never put it in a URL, source file or screenshot. A service with an ephemeral filesystem resets changes on restart or redeployment. For persistent storage, mount a disk and set DB_PATH to a writable SQLite file on that mount.

Do not expose the project root as a static website.

## Scope

This is a small teaching demo. It has browser-based ownership, one shared review key, no account recovery and no abuse controls. Evidence is private from other visitors but stored as plain text in the database. Use synthetic data only. A suggestion is not proof. No real inventory or identity is verified automatically. A returned found report does not automatically close a lost report because a suggestion can be wrong. The service caps reports and claims at 1,000 each, subject to the snapshot byte limit.
