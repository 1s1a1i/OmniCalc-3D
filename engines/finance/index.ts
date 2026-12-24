export interface FinanceSummary {
  simpleInterest: number;
  compoundAmount: number;
  compoundInterest: number;
  emi: number;
  totalPayment: number;
  totalInterest: number;
  sipFutureValue: number;
  cagr: number;
  schedule: { month: number; payment: number; principal: number; interest: number; balance: number }[];
}

export function calculateFinance(
  principal: number,
  annualRatePct: number,
  years: number,
  compoundsPerYear = 12,
  monthlyContribution = 500
): FinanceSummary {
  const r = annualRatePct / 100;
  const n = Math.max(1, Math.round(years * 12));
  const simpleInterest = principal * r * years;
  const compoundAmount = principal * Math.pow(1 + r / compoundsPerYear, compoundsPerYear * years);
  const compoundInterest = compoundAmount - principal;

  const monthlyRate = r / 12;
  const emi =
    monthlyRate === 0
      ? principal / n
      : (principal * monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - principal;

  const sipFutureValue =
    monthlyRate === 0
      ? monthlyContribution * n
      : monthlyContribution * ((Math.pow(1 + monthlyRate, n) - 1) / monthlyRate) * (1 + monthlyRate);

  const cagr = principal > 0 && years > 0 ? (Math.pow(compoundAmount / principal, 1 / years) - 1) * 100 : 0;

  let balance = principal;
  const schedule: FinanceSummary["schedule"] = [];
  for (let m = 1; m <= Math.min(n, 360); m++) {
    const interest = balance * monthlyRate;
    const princPaid = Math.min(balance, emi - interest);
    balance = Math.max(0, balance - princPaid);
    if (m <= 24 || m % 12 === 0 || m === n) {
      schedule.push({
        month: m,
        payment: Number(emi.toFixed(2)),
        principal: Number(princPaid.toFixed(2)),
        interest: Number(interest.toFixed(2)),
        balance: Number(balance.toFixed(2)),
      });
    }
  }

  return {
    simpleInterest,
    compoundAmount,
    compoundInterest,
    emi,
    totalPayment,
    totalInterest,
    sipFutureValue,
    cagr,
    schedule,
  };
}
