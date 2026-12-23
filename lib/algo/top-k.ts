// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

import { MinHeap } from "./min-heap";

/**
 * The k best items, best first, without sorting the rest: a heap of size k,
 * O(n log k). Equal scores keep their original order.
 */
export function topK<T>(items: Iterable<T>, k: number, score: (item: T) => number): T[] {
  const heap = new MinHeap<{ item: T; rank: number }>((x) => x.rank);
  let i = 0;
  for (const item of items) {
    heap.push({ item, rank: score(item) - i++ * 1e-9 });
    if (heap.size > k) heap.pop();
  }
  const out: T[] = [];
  while (heap.size > 0) out.push(heap.pop()!.item);
  return out.reverse();
}
