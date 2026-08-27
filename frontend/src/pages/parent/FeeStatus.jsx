/**
 * ============================================================================
 * PARENT FEE STATUS & ONLINE PAYMENT CENTER
 * ============================================================================
 * 
 * Features:
 * 1. Live status tracking (UNPAID, UNDER VERIFICATION, PARTIAL, PAID).
 * 2. 1-Click Multi-Gateway Interactive Payment Modal:
 *    - Mode 1: Mobile Wallets (JazzCash, Easypaisa direct prompt simulation).
 *    - Mode 2: Raast / Bank Transfer (Verified IBAN, Raast ID, 1-Click Copy, Deep-Link App Switcher, Screenshot/TID proof upload).
 *    - Mode 3: Debit / ATM Card (PayPak, Visa, Mastercard).
 * 3. 3-Part Bank Challan PDF download & Official Stamped Digital Receipt.
 */

import { useState } from "react";
import {
  Banknote,
  ReceiptText,
  Users,
  FileDown,
  CreditCard,
  Smartphone,
  Building2,
  Copy,
  Check,
  UploadCloud,
  CheckCircle2,
  Clock,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/common/PageHeader";
import { Card } from "@/components/common/Card";
import { EmptyState, Skeleton } from "@/components/common/Loader";
import { Badge } from "@/components/common/Badge";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { feeApi } from "@/services/feeApi";

const fmt = (d) => {
  if (!d) return "—";
  try {
    return new Date(d).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
};

export default function ParentFeeStatus() {
  const { user } = useAuth();
  const firstChildId = user?.childrenIds?.[0] || user?.children?.[0]?.id;
  const [activeTab, setActiveTab] = useState("challans"); // "challans" | "payments"

  // Active Pay Modal State
  const [selectedChallan, setSelectedChallan] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);

  const {
    data: challansData,
    loading: challansLoading,
    refetch: refetchChallans,
  } = useFetch(
    () =>
      firstChildId
        ? feeApi.getChallans({ studentId: firstChildId })
        : Promise.resolve({ data: [] }),
    [firstChildId],
  );

  const { data: paymentsData, loading: paymentsLoading } = useFetch(
    () => (firstChildId ? feeApi.getChildStatus(firstChildId) : Promise.resolve({ data: [] })),
    [firstChildId],
  );

  const { data: bankData } = useFetch(() => feeApi.getBankDetails(), []);
  const bankDetails = bankData?.data || bankData || {};

  const loading = challansLoading || paymentsLoading;
  if (loading)
    return (
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 w-full rounded-2xl" />
        ))}
      </div>
    );

  const challans = Array.isArray(challansData)
    ? challansData
    : Array.isArray(challansData?.data)
      ? challansData.data
      : [];
  const collections = Array.isArray(paymentsData)
    ? paymentsData
    : Array.isArray(paymentsData?.data)
      ? paymentsData.data
      : [];

  if (!firstChildId) {
    return (
      <div className="space-y-6">
        <PageHeader title="Fee Status" subtitle="Your child's fee payment history." />
        <Card className="p-0">
          <EmptyState
            title="No child linked yet"
            description="Contact the school office to link your child to this parent account."
            icon={<Users className="size-6" />}
          />
        </Card>
      </div>
    );
  }

  const openPayModal = (challan) => {
    setSelectedChallan(challan);
    setPayModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Fee Status & Bank Challans"
        subtitle="Pay fees online via Raast, JazzCash, Easypaisa, or download printable bank challans."
      />

      {/* Tabs */}
      <div className="flex border-b border-border gap-4">
        <button
          onClick={() => setActiveTab("challans")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "challans"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Monthly Fee Challans ({challans.length})
        </button>
        <button
          onClick={() => setActiveTab("payments")}
          className={`pb-2.5 text-sm font-semibold transition border-b-2 ${
            activeTab === "payments"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Payment Receipts ({collections.length})
        </button>
      </div>

      {activeTab === "challans" ? (
        challans.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              title="No fee challans issued yet"
              description="When the school generates monthly fee vouchers, they will be available here for online payment and download."
              icon={<Banknote className="size-6" />}
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {challans.map((c) => {
              const isPaid = c.status === "paid";
              const isUnderVerification = c.status === "under_verification";
              const isPartial = c.status === "partial";
              const pdfUrl = feeApi.getChallanPdfUrl(c.id || c._id);
              const remainingDue = (c.payableWithinDueDate || 0) - (c.paidAmount || 0);

              return (
                <Card
                  key={c.id || c._id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-5 gap-4 transition-all border border-border hover:border-primary/40 shadow-sm"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2.5">
                      <p className="font-bold text-base text-foreground">{c.month}</p>
                      {isPaid ? (
                        <Badge variant="success" className="flex items-center gap-1 font-semibold">
                          <CheckCircle2 className="size-3.5" /> PAID
                        </Badge>
                      ) : isUnderVerification ? (
                        <Badge variant="warning" className="flex items-center gap-1 bg-amber-500/10 text-amber-500 border-amber-500/20 font-semibold">
                          <Clock className="size-3.5" /> UNDER VERIFICATION
                        </Badge>
                      ) : isPartial ? (
                        <Badge variant="warning" className="font-semibold">
                          PARTIAL
                        </Badge>
                      ) : (
                        <Badge variant="danger" className="font-semibold">
                          UNPAID
                        </Badge>
                      )}
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">
                      Challan #: <span className="text-foreground font-medium">{c.challanNo}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Due Date: <strong className="text-foreground">{fmt(c.dueDate)}</strong>
                      {c.arrears > 0 && (
                        <span className="text-rose-500 font-semibold ml-2">
                          Arrears: PKR {Number(c.arrears).toLocaleString()}
                        </span>
                      )}
                    </p>
                    {isUnderVerification && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                        Payment proof submitted (Txn #{c.paymentProof?.transactionId || "N/A"}). Awaiting school accounts approval.
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 justify-between sm:justify-end">
                    <div className="text-left sm:text-right pr-2">
                      <span className="text-xs text-muted-foreground block">
                        {isPaid ? "Total Paid" : "Payable Amount"}
                      </span>
                      <span className="font-mono text-lg font-bold text-foreground">
                        PKR {Number(isPaid ? c.paidAmount : remainingDue > 0 ? remainingDue : c.payableWithinDueDate).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Printable 3-Part PDF */}
                      <a
                        href={pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-muted/60 hover:bg-muted text-foreground border border-border transition"
                      >
                        <FileDown className="size-4 text-primary" />
                        <span>Challan PDF</span>
                      </a>

                      {/* Pay Online Button */}
                      {!isPaid && !isUnderVerification && (
                        <button
                          onClick={() => openPayModal(c)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shadow transition"
                        >
                          <CreditCard className="size-4" />
                          <span>Pay Online</span>
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* Payments Tab */
        collections.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              title="No payment records found"
              description="Confirmed fee payments and digital receipts will appear here."
              icon={<ReceiptText className="size-6" />}
            />
          </Card>
        ) : (
          <div className="space-y-3">
            {collections.map((col) => (
              <Card
                key={col.id || col._id}
                className="flex items-center justify-between p-4 border border-border"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{col.remarks || "Fee Collection"}</span>
                    <Badge variant="success">PAID</Badge>
                  </div>
                  <p className="font-mono text-xs text-muted-foreground mt-0.5">
                    Receipt #: {col.receiptNo} | Method: {col.paymentMethod}
                  </p>
                  <p className="text-xs text-muted-foreground">{fmt(col.paymentDate)}</p>
                </div>
                <div className="text-right">
                  <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400">
                    PKR {Number(col.amountPaid).toLocaleString()}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )
      )}

      {/* Interactive Multi-Gateway Pay Modal */}
      {payModalOpen && selectedChallan && (
        <PayOnlineModal
          challan={selectedChallan}
          bankDetails={bankDetails}
          onClose={() => {
            setPayModalOpen(false);
            setSelectedChallan(null);
          }}
          onSuccess={() => {
            setPayModalOpen(false);
            setSelectedChallan(null);
            void refetchChallans();
          }}
        />
      )}
    </div>
  );
}

/**
 * ============================================================================
 * INTERACTIVE MULTI-GATEWAY PAY MODAL
 * ============================================================================
 */
function PayOnlineModal({ challan, bankDetails, onClose, onSuccess }) {
  const [method, setMethod] = useState("raast"); // "raast" | "wallet" | "card"
  const [walletType, setWalletType] = useState("jazzcash"); // "jazzcash" | "easypaisa"
  const [mobileNumber, setMobileNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [screenshotUrl, setScreenshotUrl] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedField, setCopiedField] = useState("");

  const payableAmount = (challan.payableWithinDueDate || 0) - (challan.paidAmount || 0);

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(""), 2000);
    toast.success(`${fieldName} copied to clipboard!`);
  };

  const handlePay = async () => {
    setBusy(true);
    try {
      let payload = {
        amount: payableAmount,
      };

      if (method === "wallet") {
        if (!mobileNumber || mobileNumber.length < 10) {
          toast.error("Please enter a valid mobile number");
          setBusy(false);
          return;
        }
        payload = {
          ...payload,
          method: walletType,
          mobileNumber,
        };
      } else if (method === "card") {
        if (!cardNumber || cardNumber.length < 12) {
          toast.error("Please enter a valid card number");
          setBusy(false);
          return;
        }
        payload = {
          ...payload,
          method: "card",
          cardData: {
            cardholderName: cardName || "Parent",
            cardLast4: cardNumber.slice(-4),
            cardBrand: cardNumber.startsWith("4") ? "Visa" : "Mastercard",
          },
        };
      } else {
        // Raast / Bank Transfer Proof Submission
        if (!transactionId && !screenshotUrl) {
          toast.error("Please provide the Transaction ID (TID) or Screenshot of your transfer");
          setBusy(false);
          return;
        }
        payload = {
          ...payload,
          method: "raast",
          transactionId: transactionId || `TXN-${Date.now()}`,
          screenshotUrl,
          mobileNumber,
        };
      }

      const res = await feeApi.submitOnlinePayment(challan.id || challan._id, payload);
      if (res.success) {
        toast.success(res.message || "Payment processed successfully!");
        onSuccess();
      } else {
        toast.error(res.message || "Payment failed");
      }
    } catch (err) {
      toast.error(err.message || "Payment request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border-b border-border flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              Pay School Fee Online
            </h3>
            <p className="text-xs text-muted-foreground">
              Challan #{challan.challanNo} • {challan.month}
            </p>
          </div>
          <div className="text-right">
            <span className="text-xs text-muted-foreground block">Amount</span>
            <span className="font-mono text-xl font-extrabold text-primary">
              PKR {Number(payableAmount).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Method Selector Tabs */}
        <div className="grid grid-cols-3 border-b border-border p-1 bg-muted/40 text-xs font-semibold">
          <button
            onClick={() => setMethod("raast")}
            className={`py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
              method === "raast" ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="size-4" />
            <span>Raast / Bank</span>
          </button>
          <button
            onClick={() => setMethod("wallet")}
            className={`py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
              method === "wallet" ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Smartphone className="size-4" />
            <span>JazzCash / EasyPaisa</span>
          </button>
          <button
            onClick={() => setMethod("card")}
            className={`py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition ${
              method === "card" ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CreditCard className="size-4" />
            <span>Debit / ATM Card</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm flex-1">
          {/* TAB 1: RAAST / BANK TRANSFER */}
          {method === "raast" && (
            <div className="space-y-4">
              <div className="p-3.5 bg-primary/5 rounded-xl border border-primary/20 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">School Bank / Wallet</span>
                  <span className="font-bold text-foreground">{bankDetails.bankName || "EasyPaisa / Bank Transfer"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Account Title</span>
                  <span className="font-bold text-foreground">{bankDetails.accountTitle || "School Administration"}</span>
                </div>

                {/* Raast ID Box */}
                <div className="flex items-center justify-between p-2.5 bg-card rounded-lg border border-border">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-primary block">Account No / Raast ID / IBAN</span>
                    <span className="font-mono text-xs font-bold text-foreground">
                      {bankDetails.raastId || bankDetails.iban || bankDetails.accountNumber || "03053158512"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(bankDetails.raastId || bankDetails.iban || bankDetails.accountNumber || "03053158512", "Account ID")}
                    className="p-1.5 text-xs text-muted-foreground hover:text-primary rounded-md bg-muted transition flex items-center gap-1"
                  >
                    {copiedField === "Account ID" ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                    <span>{copiedField === "Account ID" ? "Copied" : "Copy"}</span>
                  </button>
                </div>

                {/* Instructions from Admin */}
                {bankDetails.instructions && (
                  <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-xs text-blue-600 dark:text-blue-400">
                    <p className="font-semibold">⚠️ Note:</p>
                    <p className="mt-0.5">{bankDetails.instructions}</p>
                  </div>
                )}
              </div>

              {/* 1-Tap App Deep Link Switchers */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground block">Quick Open Banking Apps:</label>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="easypaisa://"
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-border text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition"
                  >
                    <ExternalLink className="size-3.5" />
                    <span>Open Easypaisa</span>
                  </a>
                  <a
                    href="jazzcash://"
                    className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-border text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition"
                  >
                    <ExternalLink className="size-3.5" />
                    <span>Open JazzCash</span>
                  </a>
                </div>
              </div>

              {/* Proof Submission Inputs */}
              <div className="space-y-3 pt-2 border-t border-border">
                <label className="text-xs font-bold text-foreground block">Submit Payment Proof after Transfer:</label>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Bank Transaction ID (TID / RRN) *</label>
                  <input
                    type="text"
                    placeholder="e.g. 9845124501"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Sender Mobile / Account Number (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. 03001234567"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground block mb-1">Payment Receipt / Screenshot Image URL (Optional)</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={screenshotUrl}
                    onChange={(e) => setScreenshotUrl(e.target.value)}
                    className="w-full h-9 px-3 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MOBILE WALLET (JAZZCASH / EASYPAISA) */}
          {method === "wallet" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWalletType("jazzcash")}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                    walletType === "jazzcash"
                      ? "border-rose-500 bg-rose-500/10 text-rose-500"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>🔴 JazzCash Wallet</span>
                </button>
                <button
                  type="button"
                  onClick={() => setWalletType("easypaisa")}
                  className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition ${
                    walletType === "easypaisa"
                      ? "border-emerald-500 bg-emerald-500/10 text-emerald-500"
                      : "border-border text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span>🟢 EasyPaisa Wallet</span>
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">
                  Enter {walletType === "jazzcash" ? "JazzCash" : "EasyPaisa"} Mobile Number
                </label>
                <input
                  type="tel"
                  placeholder="03001234567"
                  value={mobileNumber}
                  onChange={(e) => setMobileNumber(e.target.value)}
                  className="w-full h-10 px-3 text-sm font-mono rounded-xl border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
                  <AlertCircle className="size-3.5 text-primary" />
                  You will receive an instant MPIN prompt on your handset to authorize PKR {Number(payableAmount).toLocaleString()}.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: DEBIT / ATM CARD */}
          {method === "card" && (
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Cardholder Name</label>
                <input
                  type="text"
                  placeholder="Muhammad Ali"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full h-9 px-3 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-foreground block mb-1">Card Number (PayPak / Visa / Mastercard)</label>
                <input
                  type="text"
                  placeholder="4242 •••• •••• 4242"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">Expiry Date</label>
                  <input
                    type="text"
                    placeholder="MM/YY"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-foreground block mb-1">CVV / CVC</label>
                  <input
                    type="password"
                    placeholder="123"
                    maxLength={4}
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-muted/40 border-t border-border flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl border border-border bg-card text-foreground hover:bg-muted transition"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handlePay}
            className="px-5 py-2 text-xs font-bold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 shadow transition flex items-center gap-1.5"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
            <span>{method === "raast" ? "Submit Payment Proof" : `Pay PKR ${Number(payableAmount).toLocaleString()}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
