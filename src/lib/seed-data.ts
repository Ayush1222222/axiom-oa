import type { CalendarEvent, Mcq, Question } from "./types";

type SeedQuestion = Omit<Question, "id" | "isSolved" | "isBookmarked" | "createdAt">;
type SeedMcq = Omit<Mcq, "id" | "isBookmarked" | "createdAt">;
type SeedEvent = Omit<CalendarEvent, "id" | "createdAt">;

export const SEED_QUESTIONS: SeedQuestion[] = [
  {
    slug: "kruskal-minimum-spanning-tree",
    title: "Kruskal's Algorithm — Minimum Spanning Tree Network Cost",
    company: "Google",
    companyColor: "#4285F4",
    difficulty: "Medium",
    topics: ["Graph", "MST", "Union-Find", "Greedy"],
    acceptance: 64,
    dateAsked: "2026-12-22",
    description:
      "Given a connected, undirected, weighted graph with `n` vertices (labelled `0..n-1`) and `m` edges `[u, v, w]`, return the **total weight of a Minimum Spanning Tree (MST)**.\n\nSolve it using **Kruskal's Algorithm**: sort all edges by ascending weight and greedily add each edge unless it would form a cycle, tracked efficiently with a **Disjoint Set Union (Union-Find)** structure.\n\n**Input Format (stdin):**\n- Line 1: Two integers `n` and `m`\n- Next `m` lines: Three integers `u v w` representing an undirected edge of weight `w`\n\n**Output Format (stdout):**\n- A single integer: the total MST weight.",
    constraints: [
      "1 <= n <= 10^5",
      "n - 1 <= m <= 2 * 10^5",
      "0 <= u, v < n",
      "1 <= w <= 10^9",
    ],
    examples: [
      {
        input: "6 9\n0 1 1\n2 3 2\n1 2 3\n0 2 4\n3 4 5\n1 4 6\n4 5 7\n0 3 8\n2 5 9",
        output: "18",
        explanation:
          "Edges accepted: (0,1,1), (2,3,2), (1,2,3), (3,4,5), (4,5,7). Edges (0,2,4) and (1,4,6) form cycles and are rejected by Union-Find. Total = 1 + 2 + 3 + 5 + 7 = 18.",
      },
      {
        input: "4 5\n0 1 10\n0 2 6\n0 3 5\n1 3 15\n2 3 4",
        output: "19",
        explanation: "Selected edges: (2,3,4), (0,3,5), (0,1,10) -> total weight 19.",
      },
    ],
    testCases: [
      {
        input: "6 9\n0 1 1\n2 3 2\n1 2 3\n0 2 4\n3 4 5\n1 4 6\n4 5 7\n0 3 8\n2 5 9",
        expected: "18",
      },
      {
        input: "4 5\n0 1 10\n0 2 6\n0 3 5\n1 3 15\n2 3 4",
        expected: "19",
      },
      {
        input: "3 3\n0 1 5\n1 2 5\n0 2 5",
        expected: "10",
        isHidden: true,
      },
      {
        input: "5 7\n0 1 2\n0 3 6\n1 2 3\n1 3 8\n1 4 5\n2 4 7\n3 4 9",
        expected: "16",
        isHidden: true,
      },
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
let idx = 0;
const n = tokens[idx++], m = tokens[idx++];
const edges = [];
for (let i = 0; i < m; i++) {
  edges.push([tokens[idx++], tokens[idx++], tokens[idx++]]);
}

function kruskalMST(n, edges) {
  // Sort edges by weight and use Union-Find (DSU)
  return 0;
}

console.log(kruskalMST(n, edges));`,
      python: `import sys

def kruskal_mst(n, edges):
    # Sort edges by weight and use Union-Find (DSU)
    return 0

data = list(map(int, sys.stdin.read().split()))
if data:
    n, m = data[0], data[1]
    edges = [(data[2+3*i], data[3+3*i], data[4+3*i]) for i in range(m)]
    print(kruskal_mst(n, edges))`,
      cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    if (!(cin >> n >> m)) return 0;
    vector<array<long long, 3>> edges(m);
    for (int i = 0; i < m; i++) {
        cin >> edges[i][1] >> edges[i][2] >> edges[i][0]; // {w, u, v}
    }
    // Sort edges by weight and merge components with DSU
    cout << 0 << "\\n";
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt(), m = sc.nextInt();
        int[][] edges = new int[m][3];
        for (int i = 0; i < m; i++) {
            edges[i][0] = sc.nextInt();
            edges[i][1] = sc.nextInt();
            edges[i][2] = sc.nextInt();
        }
        System.out.println(0);
    }
}`,
    },
    solutionNotes:
      "Kruskal's algorithm builds the Minimum Spanning Tree **edge-by-edge** in increasing order of weight:\n\n1. **Sort** all `E` edges by ascending weight `w` (`O(E log E)`).\n2. **Initialize Disjoint Set Union (DSU)** with path compression & union by rank so each vertex starts in its own component.\n3. For each edge `(u, v, w)`: if `find(u) != find(v)`, **accept** it (`total += w`, `union(u, v)`); otherwise **reject** it because it forms a cycle.\n4. Stop once `n - 1` edges are accepted.\n\n**Complexity:** `O(E log E)` time, `O(V)` space.",
    solutionCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
let idx = 0;
const n = tokens[idx++], m = tokens[idx++];
const edges = [];
for (let i = 0; i < m; i++) {
  edges.push([tokens[idx++], tokens[idx++], tokens[idx++]]);
}

edges.sort((a, b) => a[2] - b[2]);
const parent = Array.from({ length: n }, (_, i) => i);
const rank = new Array(n).fill(0);

function find(x) {
  while (parent[x] !== x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

function unite(a, b) {
  let ra = find(a), rb = find(b);
  if (ra === rb) return false;
  if (rank[ra] < rank[rb]) [ra, rb] = [rb, ra];
  parent[rb] = ra;
  if (rank[ra] === rank[rb]) rank[ra]++;
  return true;
}

let total = 0, used = 0;
for (const [u, v, w] of edges) {
  if (unite(u, v)) {
    total += w;
    if (++used === n - 1) break;
  }
}
console.log(total);`,
      python: `import sys

data = list(map(int, sys.stdin.read().split()))
n, m = data[0], data[1]
edges = [(data[4+3*i], data[2+3*i], data[3+3*i]) for i in range(m)]
edges.sort()

parent = list(range(n))
rank = [0] * n

def find(x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x

def union(a, b):
    ra, rb = find(a), find(b)
    if ra == rb:
        return False
    if rank[ra] < rank[rb]:
        ra, rb = rb, ra
    parent[rb] = ra
    if rank[ra] == rank[rb]:
        rank[ra] += 1
    return True

total = 0
used = 0
for w, u, v in edges:
    if union(u, v):
        total += w
        used += 1
        if used == n - 1:
            break
print(total)`,
      cpp: `#include <bits/stdc++.h>
using namespace std;

struct DSU {
    vector<int> p, r;
    DSU(int n) : p(n), r(n, 0) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (r[a] < r[b]) swap(a, b);
        p[b] = a;
        if (r[a] == r[b]) r[a]++;
        return true;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<array<long long, 3>> edges(m);
    for (int i = 0; i < m; i++) {
        cin >> edges[i][1] >> edges[i][2] >> edges[i][0];
    }
    sort(edges.begin(), edges.end());
    DSU dsu(n);
    long long total = 0;
    int used = 0;
    for (auto &[w, u, v] : edges) {
        if (dsu.unite((int)u, (int)v)) {
            total += w;
            if (++used == n - 1) break;
        }
    }
    cout << total << "\\n";
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    static int[] p, r;
    static int find(int x) { return p[x] == x ? x : (p[x] = find(p[x])); }
    static boolean unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (r[a] < r[b]) { int t = a; a = b; b = t; }
        p[b] = a;
        if (r[a] == r[b]) r[a]++;
        return true;
    }
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), m = sc.nextInt();
        int[][] edges = new int[m][3];
        for (int i = 0; i < m; i++) {
            edges[i][0] = sc.nextInt();
            edges[i][1] = sc.nextInt();
            edges[i][2] = sc.nextInt();
        }
        Arrays.sort(edges, Comparator.comparingInt(a -> a[2]));
        p = new int[n]; r = new int[n];
        for (int i = 0; i < n; i++) p[i] = i;
        long total = 0; int used = 0;
        for (int[] e : edges) {
            if (unite(e[0], e[1])) {
                total += e[2];
                if (++used == n - 1) break;
            }
        }
        System.out.println(total);
    }
}`,
    },
    videoType: "mp4",
    videoUrl: "/uploads/videos/kruskal-mst.mp4",
    videoChapters: [
      {
        time: 0,
        label: "Intro: Connecting Cities at Minimum Cost",
        description: "The intuition behind Minimum Spanning Trees and greedy edge selection.",
      },
      {
        time: 14,
        label: "Initial Graph & Isolated Components",
        description: "Six vertices (0..5) and nine weighted edges, each starting in its own set.",
      },
      {
        time: 24,
        label: "Sorting Edges by Weight",
        description: "Ordering all edges from cheapest to most expensive.",
      },
      {
        time: 33,
        label: "Accepting (0,1), (2,3), and Bridge (1,2)",
        description: "Merging components via Union-Find as total weight grows to 6.",
      },
      {
        time: 80,
        label: "Cycle Detection: Rejecting (0,2) & (1,4)",
        description: "How Union-Find instantly catches redundant cycle-forming edges.",
      },
      {
        time: 130,
        label: "Final MST & Complexity O(E log E)",
        description: "Connecting vertex 5 for total weight 18, plus time & space analysis.",
      },
    ],
  },
  {
    slug: "renting-billboard-slots-budget",
    title: "Renting Billboard Slots With No Two Neighbours Under A Slot Budget",
    company: "Accenture",
    companyColor: "#A100FF",
    difficulty: "Medium",
    topics: ["Dynamic Programming", "Array"],
    acceptance: 54,
    dateAsked: "2026-11-14",
    description:
      "You are given `n` billboard slots arranged in a straight line along a highway. Slot `i` yields a profit `profit[i]` and requires a booking cost `cost[i]`. You have a total budget `B`.\n\nTo avoid visual clutter, **no two adjacent billboard slots** can be rented simultaneously. Return the **maximum total profit** you can achieve without exceeding budget `B`.\n\n**Input Format (stdin):**\n- Line 1: Two integers `n` and `B`\n- Line 2: `n` space-separated integers `profit[0..n-1]`\n- Line 3: `n` space-separated integers `cost[0..n-1]`\n\n**Output Format (stdout):**\n- A single integer: the maximum achievable profit.",
    constraints: [
      "1 <= n <= 200",
      "0 <= B <= 2000",
      "0 <= profit[i] <= 10^6",
      "1 <= cost[i] <= 2000",
    ],
    examples: [
      {
        input: "4 5\n10 20 15 30\n2 3 2 3",
        output: "40",
        explanation:
          "Rent slot 0 (profit 10, cost 2) and slot 3 (profit 30, cost 3). They are non-adjacent and total cost is 5 <= B, giving profit 40.",
      },
      {
        input: "3 4\n5 100 5\n2 4 2",
        output: "100",
        explanation: "Renting only slot 1 uses cost 4 and yields 100, beating slots 0 + 2 (profit 10).",
      },
    ],
    testCases: [
      { input: "4 5\n10 20 15 30\n2 3 2 3", expected: "40" },
      { input: "3 4\n5 100 5\n2 4 2", expected: "100" },
      { input: "5 6\n12 18 10 22 14\n2 3 2 3 2", expected: "40", isHidden: true },
      { input: "1 1\n50\n5", expected: "0", isHidden: true },
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
let idx = 0;
const n = tokens[idx++], B = tokens[idx++];
const profit = tokens.slice(idx, idx + n); idx += n;
const cost = tokens.slice(idx, idx + n);

function solve(n, B, profit, cost) {
  // Write your DP solution here
  return 0;
}

console.log(solve(n, B, profit, cost));`,
      python: `import sys

def solve(n, B, profit, cost):
    # Write your DP solution here
    return 0

data = list(map(int, sys.stdin.read().split()))
if data:
    n, B = data[0], data[1]
    profit = data[2:2+n]
    cost = data[2+n:2+2*n]
    print(solve(n, B, profit, cost))`,
      cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, B;
    if (!(cin >> n >> B)) return 0;
    vector<long long> profit(n), cost(n);
    for (int i = 0; i < n; i++) cin >> profit[i];
    for (int i = 0; i < n; i++) cin >> cost[i];

    // Write your DP solution here
    cout << 0 << "\\n";
    return 0;
}`,
      java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (!sc.hasNextInt()) return;
        int n = sc.nextInt(), B = sc.nextInt();
        long[] profit = new long[n];
        int[] cost = new int[n];
        for (int i = 0; i < n; i++) profit[i] = sc.nextLong();
        for (int i = 0; i < n; i++) cost[i] = sc.nextInt();

        System.out.println(0);
    }
}`,
    },
    solutionNotes:
      "This fuses **House Robber** (no two adjacent items) with **0/1 Knapsack** (budget constraint `B`).\n\nDefine `dp[i][b]` as the maximum profit using slots `0..i` with budget at most `b`:\n- **Skip slot `i`**: `dp[i - 1][b]`\n- **Take slot `i`** (if `b >= cost[i]`): `profit[i] + dp[i - 2][b - cost[i]]`\n\nCompressing rows to `prev2` and `prev1` yields `O(n * B)` time and `O(B)` space.",
    solutionCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
let idx = 0;
const n = tokens[idx++], B = tokens[idx++];
const profit = tokens.slice(idx, idx + n); idx += n;
const cost = tokens.slice(idx, idx + n);

let prev2 = new Array(B + 1).fill(0);
let prev1 = new Array(B + 1).fill(0);

for (let i = 0; i < n; i++) {
  const curr = prev1.slice();
  for (let b = cost[i]; b <= B; b++) {
    const take = profit[i] + prev2[b - cost[i]];
    if (take > curr[b]) curr[b] = take;
  }
  prev2 = prev1;
  prev1 = curr;
}

console.log(prev1[B]);`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
n, B = data[0], data[1]
profit = data[2:2+n]
cost = data[2+n:2+2*n]
prev2 = [0] * (B + 1)
prev1 = [0] * (B + 1)
for i in range(n):
    curr = prev1[:]
    c, p = cost[i], profit[i]
    for b in range(c, B + 1):
        cand = p + prev2[b - c]
        if cand > curr[b]:
            curr[b] = cand
    prev2, prev1 = prev1, curr
print(prev1[B])`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, B; cin >> n >> B;
    vector<long long> profit(n); vector<int> cost(n);
    for (int i = 0; i < n; i++) cin >> profit[i];
    for (int i = 0; i < n; i++) cin >> cost[i];
    vector<long long> prev2(B + 1, 0), prev1(B + 1, 0);
    for (int i = 0; i < n; i++) {
        vector<long long> curr = prev1;
        for (int b = cost[i]; b <= B; b++) curr[b] = max(curr[b], profit[i] + prev2[b - cost[i]]);
        prev2 = move(prev1); prev1 = move(curr);
    }
    cout << prev1[B] << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt(), B = sc.nextInt();
        long[] profit = new long[n]; int[] cost = new int[n];
        for (int i = 0; i < n; i++) profit[i] = sc.nextLong();
        for (int i = 0; i < n; i++) cost[i] = sc.nextInt();
        long[] prev2 = new long[B + 1], prev1 = new long[B + 1];
        for (int i = 0; i < n; i++) {
            long[] curr = Arrays.copyOf(prev1, B + 1);
            for (int b = cost[i]; b <= B; b++) curr[b] = Math.max(curr[b], profit[i] + prev2[b - cost[i]]);
            prev2 = prev1; prev1 = curr;
        }
        System.out.println(prev1[B]);
    }
}`,
    },
    videoType: null,
    videoUrl: null,
    videoChapters: [],
  },
  {
    slug: "cutting-sensor-log-largest-swing",
    title: "Cutting A Sensor Log Into Blocks With The Largest Total Swing Score",
    company: "Google",
    companyColor: "#4285F4",
    difficulty: "Hard",
    topics: ["Dynamic Programming", "Monotonic Stack", "Greedy"],
    acceptance: 46,
    dateAsked: "2026-11-18",
    description:
      "You are given an integer array `readings` of length `n` representing a telemetry sensor log. You may partition the log into **any number of contiguous non-empty blocks**.\n\nThe **swing score** of a block `[l..r]` is defined as `max(readings[l..r]) - min(readings[l..r])`. Find the **maximum possible sum of swing scores** across all blocks in an optimal partition.\n\n**Input Format (stdin):**\n- Line 1: Integer `n`\n- Line 2: `n` space-separated integers `readings[0..n-1]`\n\n**Output Format (stdout):**\n- A single integer: the maximum total swing score.",
    constraints: ["1 <= n <= 2 * 10^5", "-10^9 <= readings[i] <= 10^9"],
    examples: [
      {
        input: "5\n1 5 2 8 3",
        output: "10",
        explanation: "Partition as [1, 5] (swing 4) and [2, 8] (swing 6) and [3] (swing 0) -> 10.",
      },
      {
        input: "4\n1 3 5 7",
        output: "6",
        explanation: "One monotonic block [1, 3, 5, 7] gives 7 - 1 = 6.",
      },
    ],
    testCases: [
      { input: "5\n1 5 2 8 3", expected: "10" },
      { input: "4\n1 3 5 7", expected: "6" },
      { input: "6\n10 2 9 1 8 4", expected: "22", isHidden: true },
      { input: "1\n42", expected: "0", isHidden: true },
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const n = tokens[0];
const a = tokens.slice(1, 1 + n);

function solve(a) {
  return 0;
}

console.log(solve(a));`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
n = data[0]
a = data[1:1+n]
print(0)`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    vector<long long> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cout << 0 << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long[] a = new long[n];
        for (int i = 0; i < n; i++) a[i] = sc.nextLong();
        System.out.println(0);
    }
}`,
    },
    solutionNotes:
      "Track three DP states as we sweep `i` from `0` to `n - 1`:\n- `dp`: best closed score up to `i`\n- `bestPlus`: best `dp[prev] + a[j]` waiting for a `-a[i]`\n- `bestMinus`: best `dp[prev] - a[j]` waiting for a `+a[i]`\n\nRuns in **`O(n)` time and `O(1)` space**.",
    solutionCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const n = tokens[0];
const a = tokens.slice(1, 1 + n);
let dp = 0, bestPlus = -Infinity, bestMinus = -Infinity;
for (const x of a) {
  const prev = dp;
  bestPlus = Math.max(bestPlus, prev + x);
  bestMinus = Math.max(bestMinus, prev - x);
  dp = Math.max(prev, bestPlus - x, bestMinus + x);
}
console.log(dp);`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
a = data[1:1+data[0]]
dp = 0
bp = bm = -10**30
for x in a:
    prev = dp
    bp = max(bp, prev + x)
    bm = max(bm, prev - x)
    dp = max(prev, bp - x, bm + x)
print(dp)`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    long long dp = 0, bp = -(1LL<<60), bm = -(1LL<<60);
    for (int i = 0; i < n; i++) {
        long long x; cin >> x;
        long long prev = dp;
        bp = max(bp, prev + x);
        bm = max(bm, prev - x);
        dp = max({prev, bp - x, bm + x});
    }
    cout << dp << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long dp = 0, bp = Long.MIN_VALUE / 4, bm = Long.MIN_VALUE / 4;
        for (int i = 0; i < n; i++) {
            long x = sc.nextLong(), prev = dp;
            bp = Math.max(bp, prev + x);
            bm = Math.max(bm, prev - x);
            dp = Math.max(prev, Math.max(bp - x, bm + x));
        }
        System.out.println(dp);
    }
}`,
    },
    videoType: null,
    videoUrl: null,
    videoChapters: [],
  },
  {
    slug: "smallest-rectangular-tray-footprint",
    title: "Smallest Rectangular Tray That Holds A Printed Part Footprint",
    company: "Salesforce",
    companyColor: "#00A1E0",
    difficulty: "Easy",
    topics: ["Array", "Simulation", "Matrix"],
    acceptance: 78,
    dateAsked: "2026-11-14",
    description:
      "A 3D printer outputs a part onto a binary grid of size `R x C`, where `1` represents part material and `0` represents empty space.\n\nFind the **area of the smallest axis-aligned rectangle** that completely encloses all `1` cells. If there are no `1` cells, return `0`.\n\n**Input Format (stdin):**\n- Line 1: Two integers `R` and `C`\n- Next `R` lines: `C` space-separated integers (`0` or `1`)\n\n**Output Format (stdout):**\n- A single integer: minimum enclosing rectangle area.",
    constraints: ["1 <= R, C <= 1000", "grid[r][c] in {0, 1}"],
    examples: [
      {
        input: "3 4\n0 1 0 0\n0 1 1 0\n0 0 0 0",
        output: "4",
        explanation: "Rows [0..1] and Cols [1..2] -> 2 * 2 = 4.",
      },
    ],
    testCases: [
      { input: "3 4\n0 1 0 0\n0 1 1 0\n0 0 0 0", expected: "4" },
      { input: "2 3\n0 0 0\n0 0 0", expected: "0" },
      { input: "3 3\n1 0 0\n0 0 0\n0 0 1", expected: "9", isHidden: true },
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const R = tokens[0], C = tokens[1];
let idx = 2, minR = R, maxR = -1, minC = C, maxC = -1;
for (let r = 0; r < R; r++) {
  for (let c = 0; c < C; c++) {
    if (tokens[idx++] === 1) {
      minR = Math.min(minR, r); maxR = Math.max(maxR, r);
      minC = Math.min(minC, c); maxC = Math.max(maxC, c);
    }
  }
}
console.log(maxR === -1 ? 0 : (maxR - minR + 1) * (maxC - minC + 1));`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
R, C = data[0], data[1]
min_r, max_r, min_c, max_c = R, -1, C, -1
idx = 2
for r in range(R):
    for c in range(C):
        if data[idx] == 1:
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_c, max_c = min(min_c, c), max(max_c, c)
        idx += 1
print(0 if max_r == -1 else (max_r - min_r + 1) * (max_c - min_c + 1))`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int R, C; cin >> R >> C;
    int minR = R, maxR = -1, minC = C, maxC = -1;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            int v; cin >> v;
            if (v == 1) { minR = min(minR, r); maxR = max(maxR, r); minC = min(minC, c); maxC = max(maxC, c); }
        }
    cout << (maxR == -1 ? 0 : 1LL * (maxR - minR + 1) * (maxC - minC + 1)) << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int R = sc.nextInt(), C = sc.nextInt();
        int minR = R, maxR = -1, minC = C, maxC = -1;
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++)
                if (sc.nextInt() == 1) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
        System.out.println(maxR == -1 ? 0 : (long)(maxR - minR + 1) * (maxC - minC + 1));
    }
}`,
    },
    solutionNotes:
      "Track the bounding box extrema `(minR, maxR, minC, maxC)` in a single `O(R * C)` sweep.",
    solutionCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const R = tokens[0], C = tokens[1];
let idx = 2, minR = R, maxR = -1, minC = C, maxC = -1;
for (let r = 0; r < R; r++)
  for (let c = 0; c < C; c++)
    if (tokens[idx++] === 1) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
console.log(maxR === -1 ? 0 : (maxR - minR + 1) * (maxC - minC + 1));`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
R, C = data[0], data[1]
min_r, max_r, min_c, max_c = R, -1, C, -1
idx = 2
for r in range(R):
    for c in range(C):
        if data[idx] == 1:
            min_r, max_r = min(min_r, r), max(max_r, r)
            min_c, max_c = min(min_c, c), max(max_c, c)
        idx += 1
print(0 if max_r == -1 else (max_r - min_r + 1) * (max_c - min_c + 1))`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int R, C; cin >> R >> C;
    int minR = R, maxR = -1, minC = C, maxC = -1;
    for (int r = 0; r < R; r++)
        for (int c = 0; c < C; c++) {
            int v; cin >> v;
            if (v == 1) { minR = min(minR, r); maxR = max(maxR, r); minC = min(minC, c); maxC = max(maxC, c); }
        }
    cout << (maxR == -1 ? 0 : 1LL * (maxR - minR + 1) * (maxC - minC + 1)) << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int R = sc.nextInt(), C = sc.nextInt();
        int minR = R, maxR = -1, minC = C, maxC = -1;
        for (int r = 0; r < R; r++)
            for (int c = 0; c < C; c++)
                if (sc.nextInt() == 1) { minR = Math.min(minR, r); maxR = Math.max(maxR, r); minC = Math.min(minC, c); maxC = Math.max(maxC, c); }
        System.out.println(maxR == -1 ? 0 : (long)(maxR - minR + 1) * (maxC - minC + 1));
    }
}`,
    },
    videoType: null,
    videoUrl: null,
    videoChapters: [],
  },
  {
    slug: "cheapest-fibre-network-warehouses",
    title: "Cheapest Fibre Network Linking Warehouses By Grade Gap",
    company: "Flipkart",
    companyColor: "#F7CA00",
    difficulty: "Medium",
    topics: ["Graph", "MST", "Greedy"],
    acceptance: 60,
    dateAsked: "2026-11-14",
    description:
      "Flipkart operates `n` warehouses, where warehouse `i` has an integer infrastructure grade `grade[i]`. Connecting warehouse `i` and warehouse `j` with a fibre link costs `|grade[i] - grade[j]|`.\n\nFind the **minimum total cost** to connect all `n` warehouses into a single connected network.\n\n**Input Format (stdin):**\n- Line 1: Integer `n`\n- Line 2: `n` space-separated integers `grade[0..n-1]`\n\n**Output Format (stdout):**\n- A single integer: minimum spanning tree cost.",
    constraints: ["1 <= n <= 2 * 10^5", "-10^9 <= grade[i] <= 10^9"],
    examples: [
      {
        input: "4\n10 3 7 15",
        output: "12",
        explanation: "Sorted grades: 3, 7, 10, 15. Adjacent gaps telescope to 15 - 3 = 12.",
      },
    ],
    testCases: [
      { input: "4\n10 3 7 15", expected: "12" },
      { input: "3\n5 5 5", expected: "0" },
      { input: "5\n-10 4 20 0 7", expected: "30", isHidden: true },
    ],
    starterCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const n = tokens[0];
const grades = tokens.slice(1, 1 + n);
console.log(0);`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
grades = data[1:1+data[0]]
print(0)`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    vector<long long> g(n);
    for (int i = 0; i < n; i++) cin >> g[i];
    cout << 0 << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long[] g = new long[n];
        for (int i = 0; i < n; i++) g[i] = sc.nextLong();
        System.out.println(0);
    }
}`,
    },
    solutionNotes:
      "Every point lies on a 1D line! Sorting the grades and connecting consecutive nodes gives a telescoping sum `max(grade) - min(grade)` in `O(n)` time.",
    solutionCode: {
      javascript: `const fs = require("fs");
const tokens = fs.readFileSync(0, "utf8").trim().split(/\\s+/).map(Number);
const g = tokens.slice(1, 1 + tokens[0]);
console.log(Math.max(...g) - Math.min(...g));`,
      python: `import sys
data = list(map(int, sys.stdin.read().split()))
g = data[1:1+data[0]]
print(max(g) - min(g))`,
      cpp: `#include <bits/stdc++.h>
using namespace std;
int main() {
    int n; cin >> n;
    long long mn = LLONG_MAX, mx = LLONG_MIN;
    for (int i = 0; i < n; i++) { long long x; cin >> x; mn = min(mn, x); mx = max(mx, x); }
    cout << (mx - mn) << "\\n";
}`,
      java: `import java.util.*;
public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        int n = sc.nextInt();
        long mn = Long.MAX_VALUE, mx = Long.MIN_VALUE;
        for (int i = 0; i < n; i++) { long x = sc.nextLong(); mn = Math.min(mn, x); mx = Math.max(mx, x); }
        System.out.println(mx - mn);
    }
}`,
    },
    videoType: null,
    videoUrl: null,
    videoChapters: [],
  },
];

export const SEED_MCQS: SeedMcq[] = [
  {
    question: "Which scheduling algorithm can suffer from indefinite starvation of long processes, and how is it commonly resolved?",
    codeSnippet: null,
    options: [
      "Round Robin; resolved by increasing time quantum",
      "Shortest Remaining Time First (SRTF); resolved using aging",
      "First-Come First-Served (FCFS); resolved using priority inversion",
      "Multilevel Queue without feedback; resolved by busy waiting",
    ],
    correctIndex: 1,
    explanation:
      "SRTF (preemptive SJF) continuously preempts long jobs whenever shorter jobs arrive, causing starvation. Aging gradually increases the priority of waiting processes over time.",
    company: "Cisco",
    topic: "OS",
    difficulty: "Easy",
    dateAsked: "2026-11-15",
  },
  {
    question: "What is the time complexity of building a binary heap from an unsorted array of N elements using bottom-up heapify?",
    codeSnippet: `for (int i = n / 2 - 1; i >= 0; i--) {\n    heapify(arr, n, i);\n}`,
    options: ["O(N log N)", "O(N)", "O(log N)", "O(N^2)"],
    correctIndex: 1,
    explanation:
      "Most nodes sit near the leaves and sift down very few levels. The geometric series sum converges to O(N).",
    company: "Amazon",
    topic: "DSA Theory",
    difficulty: "Easy",
    dateAsked: "2026-11-18",
  },
  {
    question: "In C++, what happens if a base class destructor is NOT declared virtual when deleting a derived object through a base class pointer?",
    codeSnippet: `Base* ptr = new Derived();\ndelete ptr;`,
    options: [
      "Both Derived and Base destructors run safely",
      "Compilation error: virtual destructor required",
      "Undefined behavior (typically Derived's destructor is skipped, leaking resources)",
      "Only Derived's destructor runs, Base's destructor is skipped",
    ],
    correctIndex: 2,
    explanation:
      "Deleting a derived object through a base class pointer with a non-virtual destructor invokes undefined behavior in C++.",
    company: "Goldman Sachs",
    topic: "C++ / OOP",
    difficulty: "Medium",
    dateAsked: "2026-11-20",
  },
];

export const SEED_EVENTS: SeedEvent[] = [
  {
    company: "Google",
    companyColor: "#4285F4",
    role: "SWE Intern / New Grad 2027",
    roundType: "OA",
    eventDate: "2026-12-26",
    eventTime: "19:00 IST",
    platform: "Google Hiring Assessment",
    durationMins: 90,
    status: "Upcoming",
    notes: "2 Medium-Hard DSA (DP / Graphs / Monotonic Stack). Focus on O(n log n) clean proofs.",
  },
  {
    company: "Flipkart",
    companyColor: "#F7CA00",
    role: "SDE-1 Campus Drive",
    roundType: "OA",
    eventDate: "2026-12-29",
    eventTime: "20:00 IST",
    platform: "SHL / AMCAT",
    durationMins: 90,
    status: "Upcoming",
    notes: "3 DSA questions (1 Easy, 2 Medium-Hard). Watch for 64-bit integer overflow.",
  },
  {
    company: "Cisco",
    companyColor: "#1BA0D7",
    role: "Software Engineer (Networking)",
    roundType: "Technical",
    eventDate: "2027-01-03",
    eventTime: "11:00 IST",
    platform: "Webex Live",
    durationMins: 60,
    status: "Shortlisted",
    notes: "DSA + OS + Computer Networks (TCP/UDP, subnetting, mutexes).",
  },
  {
    company: "Salesforce",
    companyColor: "#00A1E0",
    role: "AMTS Intern",
    roundType: "OA",
    eventDate: "2026-12-18",
    eventTime: "18:30 IST",
    platform: "HackerRank",
    durationMins: 75,
    status: "Completed",
    notes: "2 DSA + 10 CS Core MCQs. Solved both DSA in 45 mins.",
  },
];
