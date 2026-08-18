import { DollarSign } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { useFetch } from "@/hooks/useFetch";
import { payrollApi } from "@/services/payrollApi";

export default function TeacherSalarySlips() {
  const { data: slipsData, loading } = useFetch(() => payrollApi.getMySlips(), []);
  const slips = Array.isArray(slipsData?.data)
    ? slipsData.data
    : Array.isArray(slipsData)
      ? slipsData
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Salary Payslips"
        subtitle="Monthly compensation vouchers, attendance summaries, and disbursement history."
      />

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-muted/40 animate-pulse border border-border"
            />
          ))}
        </div>
      ) : slips.length === 0 ? (
        <Card className="p-8 text-center text-muted-foreground">
          <DollarSign className="size-8 mx-auto mb-2 text-muted-foreground/60" />
          <p className="text-sm font-medium">No salary payslips generated yet.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {slips.map((slip) => {
            const isPaid = slip.status === "paid";
            return (
              <Card key={slip.id || slip._id} className="p-5 space-y-4 border border-border">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-base text-foreground">
                      {slip.month}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Status:{" "}
                      <span
                        className={
                          isPaid ? "text-success font-semibold" : "text-amber font-semibold"
                        }
                      >
                        {slip.status?.toUpperCase()}
                      </span>
                      {slip.paymentDate &&
                        ` · Paid on ${new Date(slip.paymentDate).toLocaleDateString()}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-muted-foreground block">Net Payable</span>
                    <span className="font-mono text-xl font-bold text-primary">
                      PKR {Number(slip.netSalary).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Breakdown Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/20 p-3 rounded-lg border border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground block">Base Salary</span>
                    <span className="font-mono font-semibold">
                      PKR {Number(slip.baseSalary).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Allowances</span>
                    <span className="font-mono font-semibold text-success">
                      +PKR {Number(slip.totalAllowances || 0).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Attendance</span>
                    <span className="font-medium text-[11px]">
                      Present: <strong>{slip.attendanceSummary?.presentDays || 0}</strong> | Absent:{" "}
                      <strong className="text-rose">
                        {slip.attendanceSummary?.absentDays || 0}
                      </strong>
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">Absence Deductions</span>
                    <span className="font-mono font-semibold text-rose">
                      -PKR {Number(slip.leaveDeductions || 0).toLocaleString()}
                    </span>
                  </div>
                </div>

                {slip.transactionRef && (
                  <p className="text-[11px] font-mono text-muted-foreground">
                    Transaction Reference: {slip.transactionRef}{" "}
                    {slip.paymentMethod ? `(${slip.paymentMethod})` : ""}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
