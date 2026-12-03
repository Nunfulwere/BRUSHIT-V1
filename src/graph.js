const FORMAT = "brushit-graph";
const VERSION = 1;

function socketType(node, direction, socket) {
  if (node.type === "color" && direction === "output" && socket === "color") return "color";
  if (node.type === "output" && direction === "input" && socket === "surface") return "color";
  return null;
}

export function connectNodes(nodes, connections, from, to) {
  const source = nodes.find(node => node.id === from.node);
  const target = nodes.find(node => node.id === to.node);
  if (!source || !target) return { ok: false, reason: "A node is missing." };
  if (from.node === to.node) return { ok: false, reason: "A node cannot feed itself." };
  const outputType = socketType(source, "output", from.socket);
  const inputType = socketType(target, "input", to.socket);
  if (!outputType || !inputType) return { ok: false, reason: "That socket is not available." };
  if (outputType !== inputType) return { ok: false, reason: "Socket types do not match." };
  const next = connections.filter(edge => !(edge.to === to.node && (edge.toSocket || "surface") === to.socket));
  if (next.some(edge => edge.from === from.node && edge.to === to.node)) return { ok: false, reason: "Already connected." };
  next.push({ from: from.node, fromSocket: from.socket, to: to.node, toSocket: to.socket, type: outputType });
  return { ok: true, connections: next };
}

export function validateGraph(data) {
  if (!data || data.format !== FORMAT || !Array.isArray(data.nodes) || !Array.isArray(data.connections)) throw new Error("Not a BRUSHIT graph.");
  const ids = new Set();
  for (const node of data.nodes) {
    if (!node || typeof node.id !== "string" || ids.has(node.id)) throw new Error("Every node needs a unique ID.");
    if (!["color", "output"].includes(node.type)) throw new Error("Unknown node type.");
    if (!Number.isFinite(node.x) || !Number.isFinite(node.y)) throw new Error("Invalid node position.");
    ids.add(node.id);
    if (node.type === "color" && (typeof node.color !== "string" || !/^#[0-9a-f]{6}$/i.test(node.color))) throw new Error("Invalid color value.");
  }
  let checked = [];
  for (const edge of data.connections) {
    const result = connectNodes(data.nodes, checked,
      { node: edge.from, socket: edge.fromSocket || "color" },
      { node: edge.to, socket: edge.toSocket || "surface" });
    if (!result.ok) throw new Error("Invalid connection: " + result.reason);
    checked = result.connections;
  }
  const painterly = data.painterly || { facet: 0.72, bands: 4, variation: 0.055, seed: 7 };
  if (![painterly.facet, painterly.bands, painterly.variation, painterly.seed].every(Number.isFinite)
    || painterly.facet < 0 || painterly.facet > 1
    || painterly.bands < 2 || painterly.bands > 8
    || painterly.variation < 0 || painterly.variation > 0.16
    || painterly.seed < 0 || painterly.seed > 9999) throw new Error("Invalid painterly settings.");
  return { format: FORMAT, version: VERSION, nodes: data.nodes, connections: checked, painterly };
}

export function serializeGraph(nodes, connections) {
  return JSON.stringify({ format: FORMAT, version: VERSION, nodes, connections }, null, 2);
}

export function parseGraph(source) {
  let data;
  try { data = JSON.parse(source); } catch { throw new Error("Invalid JSON file."); }
  return validateGraph(data);
}

export function createGraphHistory(initialState, limit = 60) {
  const past = [], future = [];
  let present = structuredClone(initialState);
  return {
    current: () => structuredClone(present),
    commit(next) {
      past.push(present);
      if (past.length > limit) past.shift();
      present = structuredClone(next);
      future.length = 0;
    },
    undo() {
      if (!past.length) return null;
      future.push(present);
      present = past.pop();
      return structuredClone(present);
    },
    redo() {
      if (!future.length) return null;
      past.push(present);
      present = future.pop();
      return structuredClone(present);
    },
    get canUndo() { return past.length > 0; },
    get canRedo() { return future.length > 0; }
  };
}
