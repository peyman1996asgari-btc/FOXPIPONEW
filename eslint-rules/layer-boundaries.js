// Dependency rule of architecture section 5, enforced on every import in src/.
// A module may use only core, shared, contracts and itself; it may never import another module (rule R3).
import path from 'node:path';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');

/** Which layer a src file belongs to. Anything outside src is not restricted. */
export function layerOf(absPath) {
  const rel = path.relative(SRC, absPath).split(path.sep);
  if (rel[0] === '..' || rel[0] === '') return null;
  if (rel[0] === 'modules' && rel[1]) return { layer: 'modules', id: rel[1] };
  return { layer: rel[0], id: null };
}

/** Layers each layer may import from. `app` is the only place that wires everything together. */
const ALLOWED = {
  contracts: ['contracts'],
  shared: ['shared', 'contracts'],
  core: ['core', 'shared', 'contracts'],
  shells: ['shells', 'shared', 'contracts', 'core'],
  modules: ['shared', 'contracts', 'core'],
};

function resolveSpecifier(specifier, fromFile) {
  if (specifier.startsWith('@/')) return path.join(SRC, specifier.slice(2));
  if (specifier.startsWith('.')) return path.resolve(path.dirname(fromFile), specifier);
  return null; // packages
}

/** Returns a message when `from` may not import `to`, otherwise null. */
export function violation(fromFile, toFile) {
  const from = layerOf(fromFile);
  const to = layerOf(toFile);
  if (!from || !to || from.layer === 'app') return null;
  if (from.layer === 'modules' && to.layer === 'modules') {
    return from.id === to.id
      ? null
      : `Module "${from.id}" must not import module "${to.id}". Modules talk only through the Event Bus (rule R3).`;
  }
  const allowed = ALLOWED[from.layer];
  if (!allowed) return null;
  return allowed.includes(to.layer)
    ? null
    : `Layer "${from.layer}" must not import from "${to.layer}" (architecture section 5).`;
}

export default {
  meta: { type: 'problem', schema: [], messages: { boundary: '{{ message }}' } },
  create(context) {
    const file = context.filename;
    const check = (node, source) => {
      if (!source || typeof source.value !== 'string') return;
      const target = resolveSpecifier(source.value, file);
      if (!target) return;
      const message = violation(file, target);
      if (message) context.report({ node, messageId: 'boundary', data: { message } });
    };
    return {
      ImportDeclaration: (node) => check(node, node.source),
      ExportAllDeclaration: (node) => check(node, node.source),
      ExportNamedDeclaration: (node) => check(node, node.source),
      ImportExpression: (node) => check(node, node.source.type === 'Literal' ? node.source : null),
    };
  },
};
