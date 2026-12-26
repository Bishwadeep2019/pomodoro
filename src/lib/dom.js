/** Middle of an element in viewport pixels: where its celebration goes off. */
export function centerOf(el) {
  const box = el.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
}
