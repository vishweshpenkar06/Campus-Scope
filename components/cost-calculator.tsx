'use client'

import { useState } from 'react'
import { Calculator } from 'lucide-react'
import { formatINR } from '@/lib/format'

export function CostCalculator({
  fees,
  hostelFees,
  hostelAvailable,
}: {
  fees: number
  hostelFees: number
  hostelAvailable: boolean
}) {
  const [loanPct, setLoanPct] = useState('80')
  const [interestPct, setInterestPct] = useState('10.5')
  const [tenureYears, setTenureYears] = useState('7')

  if (fees === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">
        <p className="font-semibold text-foreground">Cost calculator — Not verified</p>
        <p className="mt-1">Fees are not verified for this institute yet, so we can&apos;t estimate the total cost or EMI.</p>
      </div>
    )
  }

  const annualCost = fees + (hostelAvailable ? hostelFees : 0)
  const totalCost = annualCost * 4
  const loanPctNum = Math.min(100, Math.max(0, Number(loanPct) || 0))
  const interestPctNum = Math.max(0, Number(interestPct) || 0)
  const tenureNum = Math.max(1, Math.round(Number(tenureYears) || 1))
  const principal = (totalCost * loanPctNum) / 100
  const monthlyRate = interestPctNum / 100 / 12
  const months = tenureNum * 12
  const emi =
    principal === 0
      ? 0
      : monthlyRate === 0
        ? principal / months
        : (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1)
  const totalInterest = Math.max(0, emi * months - principal)

  const inputClass =
    'h-11 w-full rounded-lg border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring'

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <Calculator className="size-4 text-primary" />
        <h3 className="font-serif text-xl font-semibold">Cost &amp; loan calculator</h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        4-year cost: tuition {formatINR(fees)}/yr
        {hostelAvailable ? ` + hostel ${formatINR(hostelFees)}/yr` : ''}.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="grid gap-2 text-sm font-semibold">
          Loan amount (%)
          <input
            value={loanPct}
            onChange={(e) => setLoanPct(e.target.value)}
            type="number"
            min="0"
            max="100"
            step="5"
            className={inputClass}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Interest (% per year)
          <input
            value={interestPct}
            onChange={(e) => setInterestPct(e.target.value)}
            type="number"
            min="0"
            step="0.1"
            className={inputClass}
          />
        </label>
        <label className="grid gap-2 text-sm font-semibold">
          Tenure (years)
          <input
            value={tenureYears}
            onChange={(e) => setTenureYears(e.target.value)}
            type="number"
            min="1"
            step="1"
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
        <div className="rounded-lg bg-muted px-3 py-2">
          <p className="text-xs text-muted-foreground">Total cost (4 years)</p>
          <p className="font-semibold">{formatINR(Math.round(totalCost))}</p>
        </div>
        <div className="rounded-lg bg-muted px-3 py-2">
          <p className="text-xs text-muted-foreground">Loan amount ({loanPctNum}%)</p>
          <p className="font-semibold">{formatINR(Math.round(principal))}</p>
        </div>
        <div className="rounded-lg bg-muted px-3 py-2">
          <p className="text-xs text-muted-foreground">EMI / month</p>
          <p className="font-semibold">{formatINR(Math.round(emi))}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">
        Total interest over {tenureNum} years: {formatINR(Math.round(totalInterest))}. Estimate only — confirm
        rates and sanction terms with the lender.
      </p>
    </div>
  )
}
