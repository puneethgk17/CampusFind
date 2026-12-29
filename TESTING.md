# Reproduction notes

Run the commands in the README from the project root. The sample generator uses a fixed seed of 2026. The browser suite uses an in-memory database with a randomly generated reviewer key, isolated from the regular board.

## Observed checks

| Input | Expected result | Observed |
| --- | --- | --- |
| Linked list 1, 2, 3, 4. Remove 2, 1, 4, 3 | Both endpoints clear | size 0, head and tail null |
| A and B in one bucket. Change A to 3 | B remains distinct | A = 3, B = 2 |
| Empty queue and stack | No crash or state change | Both return null |
| Search NAVY BACKPACK with extra spaces | Repeated names retained | CF-0001 and CF-0009 first |
| zeppelin and CF-9999 | No results | Empty list and null |
| CF-0001 and CF-0013 | Explained match and empty case | CF-0009 first with three reasons, then no candidate for CF-0013 |
| Different name and location, three then four days apart | Only three qualifies | Inclusive boundary confirmed |
| Delete CF-0009 then CF-0002, reload, undo twice | Reverse order, both indexes updated | CF-0002 then CF-0009, match restored |
| Claim Q-2 before Q-1 | Refuse queue jump | HTTP-equivalent conflict, Q-1 still first |
| Reject Q-1 and approve Q-2 with competing Q-4 | Preserve unrelated claim | Open, Returned, Q-4 rejected, Q-3 remains |
| Unauthenticated decision, bad key | Deny both | HTTP 403, public view excludes alias and evidence |
| Two creates from revision zero | One accepted | 200 and 409, 61 records after restart |
| 2026-02-30, blank name, spoofed status | Block invalid fields | Invalid date/name rejected, status forced to Open |
| Desktop and phone widths | Forms fit and controls work | 1320 px desktop and 390 px mobile checks passed |

## Measurement rules

The benchmark warms up each operation three times. It times 3,000 exact lookups, 20 sorts at 50 and 100 records, then five sorts at 500 records. Mean time in microseconds includes the counters. Sort time includes a fresh shallow copy, while index and sample construction are outside the timed region. Tests compare both sorts with an independent oracle on empty, singleton, duplicate and larger inputs in both directions. Comparisons count keys, not individual characters.

The file [measurements.json](measurements.json) contains the measured Node run. Timings vary by machine and just-in-time compilation. The stable observation is the count of comparisons for these inputs. For 500 names the linear scan used 500 comparisons and the prebuilt hash index used one. Bubble sort used 124,009 comparisons and insertion sort 53,785. Sorted input needed only three comparisons for four elements in each sort.

## Explaining the core

- Draw four nodes, then remove the head, tail and only node. Which references change?
- Force a collision with a one-bucket table. Walk the chain and compare the actual keys.
- Trace a queue with two requests and a stack with two deletions. Explain why the first removed entry differs.
- Explain why moving equal keys would break stable ordering, and why a near date alone can be a false positive.
- Reimplement these routines independently, rerun the tests and replace the measurements if the code changes. Retain the actual development history and disclose assistance according to your course rules.
