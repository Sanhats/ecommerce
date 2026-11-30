import assert from "node:assert/strict";

function canAccess(roles, path) {
  const owner = roles.includes("owner") || roles.includes("admin");
  const operator = owner || roles.includes("seller");
  const inventory = path.includes("inventario") || path.includes("inventory");
  const orders = path.includes("pedidos") || path.includes("orders");
  const catalog = ["products", "variants", "categorias", "categories", "colecciones", "collections"].some(value => path.includes(value));
  const sales = path.includes("ventas") || path.includes("sales");
  const customers = path.includes("clientes") || path.includes("customers");
  const team = path.includes("equipo") || path.includes("memberships");
  const dashboard = path === "/admin";
  return owner || (operator && (dashboard || orders || catalog || sales || customers)) || (roles.includes("warehouse") && (dashboard || inventory)) || (team && owner);
}

const cases = [
  [["owner"], "/admin/equipo", true],
  [["admin"], "/api/admin/products", true],
  [["seller"], "/admin/clientes", true],
  [["seller"], "/admin/products", true],
  [["seller"], "/admin/equipo", false],
  [["warehouse"], "/admin/inventario", true],
  [["warehouse"], "/admin/products", false],
  [["warehouse"], "/admin/ventas", false],
  [[], "/admin", false],
];
for (const [roles, path, expected] of cases) assert.equal(canAccess(roles, path), expected, `${roles.join(",")} → ${path}`);
console.log(`Permisos verificados: ${cases.length} casos`);
