export type Transaction = {
  orderId: string;
  date: string;
  amount: number;
  paymentMethod: "UPI" | "Credit Card" | "Debit Card" | "Net Banking";
  bank: string;
  gateway: "Razorpay" | "PayU" | "Cashfree";
  studentName: string;
  partnerPricingFlat: number;
  partnerPricingPercent: number;
  merchantPricingFlat: number;
  merchantPricingPercent: number;
  edvironBuyingFlat: number;
  edvironBuyingPercent: number;
  status: "SUCCESS" | "FAILED" | "PENDING";
  captureStatus: "CAPTURED" | "PENDING";
  partner: "ERP A" | "ERP B" | "ERP C";
};

// Generate 500 mock transactions
const generateMockData = (): Transaction[] => {
  const data: Transaction[] = [];
  const paymentMethods = ["UPI", "Credit Card", "Debit Card", "Net Banking"] as const;
  const gateways = ["Razorpay", "PayU", "Cashfree"] as const;
  const statuses = ["SUCCESS", "FAILED", "PENDING", "SUCCESS", "SUCCESS"] as const;
  const captureStatuses = ["CAPTURED", "PENDING", "CAPTURED", "CAPTURED"] as const;
  const partners = ["ERP A", "ERP B", "ERP C"] as const;
  const banks = ["HDFC", "SBI", "ICICI", "Axis"];

  const now = new Date();

  for (let i = 1; i <= 500; i++) {
    const amount = Math.floor(Math.random() * 50000) + 1000;
    const isFlat = Math.random() > 0.5;
    
    // Random date within last 30 days
    const date = new Date(now.getTime() - Math.floor(Math.random() * 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    
    data.push({
      orderId: `ORD-${10000 + i}`,
      date,
      amount,
      paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
      bank: banks[Math.floor(Math.random() * banks.length)],
      gateway: gateways[Math.floor(Math.random() * gateways.length)],
      studentName: `Student ${Math.floor(Math.random() * 200)}`, // Simulating returning users
      partnerPricingFlat: isFlat ? 10 : 0,
      partnerPricingPercent: isFlat ? 0 : 1.5,
      merchantPricingFlat: isFlat ? 15 : 0,
      merchantPricingPercent: isFlat ? 0 : 2.0,
      edvironBuyingFlat: isFlat ? 5 : 0,
      edvironBuyingPercent: isFlat ? 0 : 1.0,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      captureStatus: captureStatuses[Math.floor(Math.random() * captureStatuses.length)],
      partner: partners[Math.floor(Math.random() * partners.length)],
    });
  }

  return data.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const MOCK_DATA = generateMockData();

// Helper to compute values for a single transaction
export const computeTransactionMetrics = (tx: Transaction) => {
  const partnerPricingINR = tx.partnerPricingFlat || (tx.amount * tx.partnerPricingPercent) / 100;
  const merchantPricingINR = tx.merchantPricingFlat || (tx.amount * tx.merchantPricingPercent) / 100;
  const edvironBuyingINR = tx.edvironBuyingFlat || (tx.amount * tx.edvironBuyingPercent) / 100;

  const erpRevenue = merchantPricingINR - partnerPricingINR;
  const edvironNetRevenue = partnerPricingINR - edvironBuyingINR;
  const edvironGrossRevenue = erpRevenue + edvironNetRevenue;

  return {
    erpRevenue,
    edvironNetRevenue,
    edvironGrossRevenue,
  };
};
