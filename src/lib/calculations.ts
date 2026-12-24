export interface LineItemLike {
  type: string;
  quantity: number;
  unitPrice: number;
  totalPrice?: number;
}

export interface JobTotals {
  partsSubtotal: number;
  laborSubtotal: number;
  subtotal: number;
  taxAmount: number;
  grandTotal: number;
}

export function calculateJobTotals(
  lineItems: LineItemLike[],
  taxRate: number,
  discountAmount = 0
): JobTotals {
  let partsSubtotal = 0;
  let laborSubtotal = 0;

  for (const item of lineItems) {
    const lineTotal = item.totalPrice ?? item.quantity * item.unitPrice;
    if (item.type === "PART") {
      partsSubtotal += lineTotal;
    } else {
      laborSubtotal += lineTotal;
    }
  }

  const rawSubtotal = partsSubtotal + laborSubtotal;
  const discountedSubtotal = Math.max(0, rawSubtotal - discountAmount);
  const taxAmount = +(discountedSubtotal * (taxRate / 100)).toFixed(2);
  const grandTotal = +(discountedSubtotal + taxAmount).toFixed(2);

  return {
    partsSubtotal: +partsSubtotal.toFixed(2),
    laborSubtotal: +laborSubtotal.toFixed(2),
    subtotal: +rawSubtotal.toFixed(2),
    taxAmount,
    grandTotal,
  };
}

export function formatCurrency(amount: number, symbol = "$"): string {
  return `${symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
