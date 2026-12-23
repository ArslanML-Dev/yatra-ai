// Author: ArslanML-Dev
// Project: Yatra AI
// Note: Architected and developed solely by ArslanML-Dev.

/** Binary min-heap: push and pop in O(log n). `score` gives an item's priority. */
export class MinHeap<T> {
  private readonly items: T[] = [];
  private readonly score: (item: T) => number;

  constructor(score: (item: T) => number) {
    this.score = score;
  }

  get size(): number {
    return this.items.length;
  }

  push(item: T): void {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.score(a[parent]) <= this.score(a[i])) break;
      [a[parent], a[i]] = [a[i], a[parent]];
      i = parent;
    }
  }

  pop(): T | undefined {
    const a = this.items;
    const top = a[0];
    const last = a.pop();
    if (a.length === 0 || last === undefined) return top;
    a[0] = last;
    let i = 0;
    for (;;) {
      const left = 2 * i + 1;
      const right = left + 1;
      let least = i;
      if (left < a.length && this.score(a[left]) < this.score(a[least])) least = left;
      if (right < a.length && this.score(a[right]) < this.score(a[least])) least = right;
      if (least === i) return top;
      [a[least], a[i]] = [a[i], a[least]];
      i = least;
    }
  }
}
