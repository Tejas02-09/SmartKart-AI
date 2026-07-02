/** Normalize legacy roles to marketplace roles: customer | seller | admin */
function normalizeRole(role) {
  if (role === "admin") return "admin";
  if (role === "seller") return "seller";
  return "customer";
}

function isCustomer(role) {
  return normalizeRole(role) === "customer";
}

function isSeller(role) {
  return normalizeRole(role) === "seller";
}

function isAdmin(role) {
  return normalizeRole(role) === "admin";
}

module.exports = { normalizeRole, isCustomer, isSeller, isAdmin };