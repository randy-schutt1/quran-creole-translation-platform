import React from "react";

type Op = { type: "same" | "add" | "del"; token: string };

function tokenize(s: string): string[] {
  // Keep whitespace as separate tokens so we can preserve spacing.
  return s.match(/(\s+|[^\s]+)/g) ?? [];
}

/** Patience-style LCS diff on tokens. Adequate for sentence-sized diffs. */
function diffTokens(a: string[], b: string[]): Op[] {
  const n = a.length;
  const m = b.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: "same", token: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: "del", token: a[i] });
      i++;
    } else {
      ops.push({ type: "add", token: b[j] });
      j++;
    }
  }
  while (i < n) ops.push({ type: "del", token: a[i++] });
  while (j < m) ops.push({ type: "add", token: b[j++] });
  return ops;
}

export function WordDiff({ before, after }: { before: string; after: string }) {
  const ops = diffTokens(tokenize(before), tokenize(after));
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-[14px] leading-relaxed">
      {ops.map((op, i) => {
        if (op.type === "same") {
          return <span key={i}>{op.token}</span>;
        }
        if (op.type === "add") {
          return (
            <span
              key={i}
              className="bg-emerald-100 text-approval-ink rounded-sm px-0.5"
            >
              {op.token}
            </span>
          );
        }
        return (
          <span
            key={i}
            className="bg-red-100 text-haiti-red/90 line-through rounded-sm px-0.5"
          >
            {op.token}
          </span>
        );
      })}
    </div>
  );
}

export function diffCounts(before: string, after: string) {
  const ops = diffTokens(tokenize(before), tokenize(after));
  let added = 0;
  let removed = 0;
  for (const op of ops) {
    if (/^\s+$/.test(op.token)) continue;
    if (op.type === "add") added++;
    else if (op.type === "del") removed++;
  }
  return { added, removed, changed: Math.min(added, removed) };
}
