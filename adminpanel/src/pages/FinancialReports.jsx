import { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Receipt,
  Banknote,
  PiggyBank,
  ArrowUpRight,
  PieChart as PieIcon,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useFetch } from "@/hooks/useFetch";
import { financeApi } from "@/services/financeApi";

export function FinancialReports() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const { data: financeData } = useFetch(
    () =>
      financeApi.getOverview({
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      }),
    [startDate, endDate],
  );

  const report = financeData?.data || {
    inflow: { totalCollected: 0, totalAssigned: 0, outstandingDues: 0, collectionEfficiency: 100 },
    outflow: { totalOutflow: 0, generalExpenses: 0, paidPayroll: 0, pendingPayroll: 0 },
    summary: { netProfit: 0, profitMargin: 0, status: "Surplus" },
    categoryBreakdown: [],
    cashflowTrend: [],
    concessions: { totalDiscounts: 0 },
    automatedPayments: { onlinePaymentCount: 0, onlinePaymentAmount: 0, failedPaymentCount: 0 },
    academics: { promoted: 0, repeaters: 0 },
    certificates: { issued: 0 },
    attendance: { biometric: 0, manual: 0, totalToday: 0 },
  };

  const isProfit = (report.summary?.netProfit || 0) >= 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Financial Reports & Analytics"
        subtitle="Executive institutional cash flow: fee collections vs operating expenses and net profit/loss."
        actions={
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-muted/40 p-1 rounded-lg border border-border">
              <span className="text-xs text-muted-foreground px-2">Date Range:</span>
              <Input
                type="date"
                className="h-8 text-xs w-32"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                className="h-8 text-xs w-32"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        }
      />

      {/* Version 2.0 Staging Notice */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="px-2 py-0.5 rounded-md font-bold uppercase tracking-wider text-[10px] bg-amber-500 text-black">
            Version 2.0
          </span>
          <span className="text-amber-800 dark:text-amber-300 font-medium">
            Financial analytics & cashflow reporting is queued for <strong>Version 2.0</strong> release. Interface preview is live for demonstration.
          </span>
        </div>
        <Badge variant="outline" className="border-amber-500/40 text-amber-600 dark:text-amber-400 shrink-0">
          Coming Soon
        </Badge>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Inflow */}
        <Card className="border-success/30 bg-success/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Inflow (Fees)
              </p>
              <p className="text-2xl font-bold font-mono text-success mt-1">
                PKR {Number(report.inflow?.totalCollected || 0).toLocaleString()}
              </p>
              <div className="flex items-center gap-1 text-[11px] text-success font-medium mt-1">
                <ArrowUpRight className="size-3.5" />
                <span>{report.inflow?.collectionEfficiency || 100}% Collection Efficiency</span>
              </div>
            </div>
            <div className="p-3 bg-success/15 rounded-xl text-success">
              <Banknote className="size-6" />
            </div>
          </CardContent>
        </Card>

        {/* Total Outflow */}
        <Card className="border-rose/30 bg-rose/5">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Total Outflow
              </p>
              <p className="text-2xl font-bold font-mono text-rose mt-1">
                PKR {Number(report.outflow?.totalOutflow || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Expenses: PKR {Number(report.outflow?.generalExpenses || 0).toLocaleString()} |
                Salaries: PKR {Number(report.outflow?.paidPayroll || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-rose/15 rounded-xl text-rose">
              <Receipt className="size-6" />
            </div>
          </CardContent>
        </Card>

        {/* Net Profit / Cash Surplus */}
        <Card className={isProfit ? "border-primary/40 bg-primary/5" : "border-rose/40 bg-rose/5"}>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Net Profit / Surplus
              </p>
              <p
                className={`text-2xl font-bold font-mono mt-1 ${isProfit ? "text-primary" : "text-rose"}`}
              >
                PKR {Number(report.summary?.netProfit || 0).toLocaleString()}
              </p>
              <div className="flex items-center gap-1 text-[11px] font-medium mt-1">
                {isProfit ? (
                  <TrendingUp className="size-3.5 text-primary" />
                ) : (
                  <TrendingDown className="size-3.5 text-rose" />
                )}
                <span className={isProfit ? "text-primary" : "text-rose"}>
                  {report.summary?.profitMargin || 0}% Net Margin
                </span>
              </div>
            </div>
            <div
              className={`p-3 rounded-xl ${isProfit ? "bg-primary/15 text-primary" : "bg-rose/15 text-rose"}`}
            >
              <PiggyBank className="size-6" />
            </div>
          </CardContent>
        </Card>

        {/* Outstanding Receivables */}
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Outstanding Dues
              </p>
              <p className="text-2xl font-bold font-mono text-amber mt-1">
                PKR {Number(report.inflow?.outstandingDues || 0).toLocaleString()}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Pending Staff Salaries: PKR{" "}
                {Number(report.outflow?.pendingPayroll || 0).toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-amber/10 rounded-xl text-amber">
              <DollarSign className="size-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Commercial & Operations — concessions, online payments, academics, attendance */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Card className="bg-teal-50/40 dark:bg-teal-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Total Discounts
            </p>
            <p className="text-lg font-bold font-mono text-teal mt-1">
              PKR {Number(report.concessions?.totalDiscounts || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Sibling / scholarship concessions</p>
          </CardContent>
        </Card>
        <Card className="bg-sky-50/40 dark:bg-sky-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Online Payments
            </p>
            <p className="text-lg font-bold font-mono text-sky mt-1">
              PKR {Number(report.automatedPayments?.onlinePaymentAmount || 0).toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {report.automatedPayments?.onlinePaymentCount || 0} challans via 1BILL/1LINK
            </p>
          </CardContent>
        </Card>
        <Card className="bg-rose-50/40 dark:bg-rose-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Failed Payments
            </p>
            <p className="text-lg font-bold font-mono text-rose mt-1">
              {report.automatedPayments?.failedPaymentCount || 0}
            </p>
            <p className="text-[11px] text-muted-foreground">reconciled webhook failures</p>
          </CardContent>
        </Card>
        <Card className="bg-violet-50/40 dark:bg-violet-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Promotions
            </p>
            <p className="text-lg font-bold font-mono text-violet mt-1">
              {report.academics?.promoted || 0} promoted
            </p>
            <p className="text-[11px] text-muted-foreground">
              {report.academics?.repeaters || 0} repeaters this session
            </p>
          </CardContent>
        </Card>
        <Card className="bg-amber-50/40 dark:bg-amber-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Certificates
            </p>
            <p className="text-lg font-bold font-mono text-amber mt-1">
              {report.certificates?.issued || 0}
            </p>
            <p className="text-[11px] text-muted-foreground">SLC / character issued</p>
          </CardContent>
        </Card>
        <Card className="bg-emerald-50/40 dark:bg-emerald-500/5">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
              Attendance Today
            </p>
            <p className="text-lg font-bold font-mono text-emerald mt-1">
              {report.attendance?.totalToday || 0}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {report.attendance?.biometric || 0} biometric · {report.attendance?.manual || 0}{" "}
              manual
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 6-Month Inflow vs Outflow Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="size-4 text-primary" /> Cash Flow Trend (Last 6 Months)
            </CardTitle>
            <CardDescription className="text-xs">
              Comparison between total fee inflow and operational expense outflow.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.cashflowTrend || []}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(val) => `${val / 1000}k`} />
                  <Tooltip
                    formatter={(val) => [`PKR ${Number(val).toLocaleString()}`, ""]}
                    contentStyle={{
                      backgroundColor: "var(--color-card)",
                      borderColor: "var(--color-border)",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="inflow"
                    name="Fee Inflow (PKR)"
                    fill="#0f766e"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="outflow"
                    name="Expense Outflow (PKR)"
                    fill="#e11d48"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Expense Category Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <PieIcon className="size-4 text-rose" /> Outflow Distribution
            </CardTitle>
            <CardDescription className="text-xs">
              Spending distribution across operations and salaries.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {report.categoryBreakdown?.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                No expenses recorded yet.
              </p>
            ) : (
              report.categoryBreakdown?.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-foreground">{cat.name}</span>
                    <span className="font-mono text-muted-foreground">
                      PKR {Number(cat.amount).toLocaleString()} ({cat.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(2, cat.percentage))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
