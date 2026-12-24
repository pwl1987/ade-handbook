/**
 * 棕地接管示例：遗留计费与折扣计算模块
 * 改造原则：先用特征测试锁定现有合法行为，再修复边界缺陷，禁止无测试大拆大改。
 */

export function calculateInvoiceTotal(items, options = {}) {
  if (!Array.isArray(items)) {
    throw new TypeError('items must be an array');
  }

  let subtotalCents = 0;
  for (const item of items) {
    const qty = Number(item?.qty ?? 0);
    const unitPriceCents = Number(item?.unitPriceCents ?? 0);
    if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(unitPriceCents) || unitPriceCents < 0) {
      throw new RangeError('invalid item qty or unitPriceCents');
    }
    subtotalCents += Math.round(qty * unitPriceCents);
  }

  const rate = Number(options.discountRate ?? 0);
  if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
    throw new RangeError('discountRate must be between 0 and 1');
  }

  const discountCents = Math.round(subtotalCents * rate);
  const totalCents = Math.max(0, subtotalCents - discountCents);

  return {
    subtotalCents,
    discountCents,
    totalCents,
    currency: options.currency || 'CNY'
  };
}
