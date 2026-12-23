// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { MinHeap } from "./min-heap";

export interface Edge<E> {
  to: string;
  cost: number;
  data: E;
}

/** Adjacency list: node id -> its outgoing edges. */
export type Graph<E> = Map<string, Edge<E>[]>;

/**
 * Dijkstra's shortest path with a binary heap, O((V + E) log V).
 * Returns the edges walked from `start` to `goal`, or null if unreachable.
 */
export function shortestPath<E>(graph: Graph<E>, start: string, goal: string): { cost: number; edges: Edge<E>[] } | null {
  const best = new Map<string, number>([[start, 0]]);
  const cameBy = new Map<string, { from: string; edge: Edge<E> }>();
  const settled = new Set<string>();
  const queue = new MinHeap<{ node: string; cost: number }>((q) => q.cost);
  queue.push({ node: start, cost: 0 });

  while (queue.size > 0) {
    const { node, cost } = queue.pop()!;
    if (settled.has(node)) continue;
    settled.add(node);
    if (node === goal) break;
    for (const edge of graph.get(node) ?? []) {
      const next = cost + edge.cost;
      if (next < (best.get(edge.to) ?? Infinity)) {
        best.set(edge.to, next);
        cameBy.set(edge.to, { from: node, edge });
        queue.push({ node: edge.to, cost: next });
      }
    }
  }

  if (!settled.has(goal)) return null;
  const edges: Edge<E>[] = [];
  for (let at = goal; at !== start; ) {
    const step = cameBy.get(at)!;
    edges.push(step.edge);
    at = step.from;
  }
  return { cost: best.get(goal)!, edges: edges.reverse() };
}
