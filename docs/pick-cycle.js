// Tocar una carta suma copias hasta el máximo y luego las va quitando:
// con dos copias, 1 → 2 → 1 → 0. Cada lista recuerda el sentido por carta.
export function createPickCycle() {
  const directions = new Map();
  return function step(scope, list, id, capacity, available) {
    const key = scope + ":" + id;
    const count = list.filter(item => item === id).length;
    const canAdd = count < available && list.length < capacity;
    if (!count) directions.delete(key);
    if (directions.get(key) !== "down" && canAdd) return "add";
    if (count > 0) {
      directions.set(key, count > 1 ? "down" : "up");
      return "remove";
    }
    return count < available ? "replace" : "none";
  };
}
