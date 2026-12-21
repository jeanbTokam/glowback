export function after(fn: () => unknown) {
  void fn();
}
