"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConstruction } from "@/lib/store";
import { PaymentMode, ExpenseCategory } from "@/lib/types";
import { AlertCircle, CheckCircle2, ShieldAlert, Calculator, X } from "lucide-react";
import { evaluateExcelFormula, calculateShiftWage } from "@/lib/wageCalculator";

interface ActionModalsProps {
  defaultSiteId?: string;
  preselectedVendorId?: string;
  preselectedWorkerId?: string;
  preselectedSiteId?: string;

  // Modal states
  isOpenPurchase?: boolean;
  onClosePurchase?: () => void;

  isOpenWorkLog?: boolean;
  onCloseWorkLog?: () => void;

  isOpenVendorPay?: boolean;
  onCloseVendorPay?: () => void;

  isOpenWorkerPay?: boolean;
  onCloseWorkerPay?: () => void;

  isOpenIncome?: boolean;
  onCloseIncome?: () => void;

  isOpenExpense?: boolean;
  onCloseExpense?: () => void;
}

export function ActionModals({
  defaultSiteId,
  preselectedVendorId,
  preselectedWorkerId,
  preselectedSiteId,
  isOpenPurchase = false,
  onClosePurchase = () => { },
  isOpenWorkLog = false,
  onCloseWorkLog = () => { },
  isOpenVendorPay = false,
  onCloseVendorPay = () => { },
  isOpenWorkerPay = false,
  onCloseWorkerPay = () => { },
  isOpenIncome = false,
  onCloseIncome = () => { },
  isOpenExpense = false,
  onCloseExpense = () => { },
}: ActionModalsProps) {
  const {
    role,
    canAccessPage,
    sites,
    vendors,
    workers,
    recordMaterialPurchase,
    recordVendorPayment,
    assignWorkerWorkLog,
    recordWorkerPayment,
    recordSiteIncome,
    recordCompanyExpense,
  } = useConstruction();

  const getTodayDate = () => new Date().toISOString().split("T")[0];

  // 1. Vendor Material Purchase State
  const [purchaseVendorId, setPurchaseVendorId] = useState("");
  const [purchaseSiteId, setPurchaseSiteId] = useState(defaultSiteId || "");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [purchaseAmount, setPurchaseAmount] = useState("");
  const [purchaseVoucherNo, setPurchaseVoucherNo] = useState("");
  const [purchaseNotes, setPurchaseNotes] = useState("");

  // 2. Worker Work Log State
  const [workLogWorkerId, setWorkLogWorkerId] = useState("");
  const [workLogSiteId, setWorkLogSiteId] = useState(defaultSiteId || "");
  const [workLogDate, setWorkLogDate] = useState("");
  const [workLogWageAmount, setWorkLogWageAmount] = useState("");
  const [workLogNotes, setWorkLogNotes] = useState("");

  // Excel Wage Calculator State for Worker Work Log
  const [isWageCalcOpen, setIsWageCalcOpen] = useState(false);
  const [calcBaseSalary, setCalcBaseSalary] = useState("1000");
  const [calcShiftHours, setCalcShiftHours] = useState("8");
  const [calcHoursWorked, setCalcHoursWorked] = useState("4");
  const calculatedShiftWage = calculateShiftWage(
    parseFloat(calcBaseSalary) || 0,
    parseFloat(calcShiftHours) || 8,
    parseFloat(calcHoursWorked) || 0
  );

  // 3. Vendor Payment State
  const [payVendorId, setPayVendorId] = useState("");
  const [payVendorSiteId, setPayVendorSiteId] = useState(defaultSiteId || "");
  const [payVendorDate, setPayVendorDate] = useState("");
  const [payVendorAmount, setPayVendorAmount] = useState("");
  const [payVendorMode, setPayVendorMode] = useState<PaymentMode>("CASH");
  const [payVendorVoucher, setPayVendorVoucher] = useState("");
  const [payVendorNotes, setPayVendorNotes] = useState("");

  // 4. Worker Payment State
  const [payWorkerId, setPayWorkerId] = useState("");
  const [payWorkerDate, setPayWorkerDate] = useState("");
  const [payWorkerAmount, setPayWorkerAmount] = useState("");
  const [payWorkerMode, setPayWorkerMode] = useState<PaymentMode>("CASH");
  const [payWorkerVoucher, setPayWorkerVoucher] = useState("");
  const [payWorkerNotes, setPayWorkerNotes] = useState("");

  // 5. Site Income State
  const [incomeSiteId, setIncomeSiteId] = useState(defaultSiteId || "");
  const [incomeDate, setIncomeDate] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeMode, setIncomeMode] = useState<PaymentMode>("CASH");
  const [incomeReceivedFrom, setIncomeReceivedFrom] = useState("");
  const [incomeRefNo, setIncomeRefNo] = useState("");
  const [incomeNotes, setIncomeNotes] = useState("");

  // 6. Company Expense State
  const [expenseSiteId, setExpenseSiteId] = useState<string>(defaultSiteId || "");
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>("OUTSIDE_LABOR");
  const [expenseDate, setExpenseDate] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseMode, setExpenseMode] = useState<PaymentMode>("CASH");
  const [expenseVoucher, setExpenseVoucher] = useState("");
  const [expenseNotes, setExpenseNotes] = useState("");

  React.useEffect(() => {
    if (isOpenExpense) {
      setExpenseCategory("OUTSIDE_LABOR");
      setExpenseAmount("");
      setExpenseVoucher("");
      setExpenseNotes("");
      setExpenseMode("CASH");
      setExpenseDate(new Date().toISOString().split("T")[0]);
    }
  }, [isOpenExpense]);

  React.useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    setPurchaseDate((d) => d || today);
    setWorkLogDate((d) => d || today);
    setPayVendorDate((d) => d || today);
    setPayWorkerDate((d) => d || today);
    setIncomeDate((d) => d || today);
    setExpenseDate((d) => d || today);
  }, [isOpenPurchase, isOpenWorkLog, isOpenVendorPay, isOpenWorkerPay, isOpenIncome, isOpenExpense]);

  React.useEffect(() => {
    if (preselectedVendorId) {
      setPurchaseVendorId(preselectedVendorId);
      setPayVendorId(preselectedVendorId);
    }
  }, [preselectedVendorId]);

  React.useEffect(() => {
    if (preselectedWorkerId) {
      setWorkLogWorkerId(preselectedWorkerId);
      setPayWorkerId(preselectedWorkerId);
    }
  }, [preselectedWorkerId]);

  React.useEffect(() => {
    if (workLogWorkerId) {
      const w = workers.find((w) => w.id === workLogWorkerId);
      if (w && w.defaultDailyWage > 0) {
        setCalcBaseSalary(w.defaultDailyWage.toString());
      }
    }
  }, [workLogWorkerId, workers]);

  React.useEffect(() => {
    const sId = preselectedSiteId || defaultSiteId;
    if (sId) {
      setPurchaseSiteId(sId);
      setWorkLogSiteId(sId);
      setPayVendorSiteId(sId);
      setIncomeSiteId(sId);
      setExpenseSiteId(sId);
    }
  }, [preselectedSiteId, defaultSiteId]);

  // Sync defaultSiteId when passed
  React.useEffect(() => {
    if (defaultSiteId) {
      setPurchaseSiteId(defaultSiteId);
      setWorkLogSiteId(defaultSiteId);
      setPayVendorSiteId(defaultSiteId);
      setIncomeSiteId(defaultSiteId);
      setExpenseSiteId(defaultSiteId);
    }
  }, [defaultSiteId, isOpenPurchase, isOpenWorkLog, isOpenVendorPay, isOpenIncome, isOpenExpense]);

  // Handlers
  const handlePurchaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!purchaseVendorId || !purchaseSiteId || !purchaseAmount) return;

    recordMaterialPurchase({
      vendorId: purchaseVendorId,
      siteId: purchaseSiteId,
      purchaseDate: purchaseDate || getTodayDate(),
      amount: parseFloat(purchaseAmount),
      voucherNo: purchaseVoucherNo || undefined,
      notes: purchaseNotes || undefined,
    });
    // Reset
    setPurchaseAmount("");
    setPurchaseVoucherNo("");
    setPurchaseNotes("");
    setPurchaseDate(getTodayDate());
    onClosePurchase();
  };

  const handleWorkLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!workLogWorkerId || !workLogSiteId || !workLogWageAmount) return;

    // Evaluate Excel math expression if user typed a formula (e.g. =1000/8*4)
    const evaluated = evaluateExcelFormula(workLogWageAmount);
    const parsedAmount = evaluated !== null ? evaluated : parseFloat(workLogWageAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;

    assignWorkerWorkLog({
      workerId: workLogWorkerId,
      siteId: workLogSiteId,
      workDate: workLogDate || getTodayDate(),
      wageAmount: parsedAmount,
      notes: workLogNotes || undefined,
    });
    setWorkLogWageAmount("");
    setWorkLogNotes("");
    setWorkLogDate(getTodayDate());
    setIsWageCalcOpen(false);
    onCloseWorkLog();
  };

  const handleVendorPaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payVendorId || !payVendorAmount) return;

    recordVendorPayment({
      vendorId: payVendorId,
      siteId: payVendorSiteId || undefined,
      paymentDate: payVendorDate || getTodayDate(),
      amount: parseFloat(payVendorAmount),
      paymentMode: payVendorMode,
      voucherNo: payVendorVoucher || undefined,
      notes: payVendorNotes || undefined,
    });
    setPayVendorAmount("");
    setPayVendorMode("CASH");
    setPayVendorVoucher("");
    setPayVendorNotes("");
    setPayVendorDate(getTodayDate());
    onCloseVendorPay();
  };

  const handleWorkerPaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payWorkerId || !payWorkerAmount) return;

    recordWorkerPayment({
      workerId: payWorkerId,
      paymentDate: payWorkerDate || getTodayDate(),
      amount: parseFloat(payWorkerAmount),
      paymentMode: payWorkerMode,
      voucherNo: payWorkerVoucher || undefined,
      notes: payWorkerNotes || undefined,
    });
    setPayWorkerAmount("");
    setPayWorkerMode("CASH");
    setPayWorkerVoucher("");
    setPayWorkerNotes("");
    setPayWorkerDate(getTodayDate());
    onCloseWorkerPay();
  };

  const handleIncomeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "OWNER") return;
    if (!incomeSiteId || !incomeAmount) return;

    recordSiteIncome({
      siteId: incomeSiteId,
      incomeDate: incomeDate || getTodayDate(),
      amount: parseFloat(incomeAmount),
      paymentMode: incomeMode,
      receivedFrom: incomeReceivedFrom || undefined,
      referenceNo: incomeRefNo || undefined,
      notes: incomeNotes || undefined,
    });
    setIncomeAmount("");
    setIncomeMode("CASH");
    setIncomeReceivedFrom("");
    setIncomeRefNo("");
    setIncomeNotes("");
    setIncomeDate(getTodayDate());
    onCloseIncome();
  };

  const handleExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseAmount) return;

    recordCompanyExpense({
      siteId: expenseSiteId ? expenseSiteId : undefined,
      category: expenseCategory,
      expenseDate: expenseDate || getTodayDate(),
      amount: parseFloat(expenseAmount),
      paymentMode: expenseMode,
      voucherNo: expenseVoucher || undefined,
      notes: expenseNotes || undefined,
    });
    setExpenseAmount("");
    setExpenseMode("CASH");
    setExpenseVoucher("");
    setExpenseNotes("");
    setExpenseDate(getTodayDate());
    setExpenseCategory("OUTSIDE_LABOR");
    onCloseExpense();
  };

  return (
    <>
      {/* 1. RECORD MATERIAL PURCHASE MODAL */}
      <Modal
        isOpen={isOpenPurchase && canAccessPage("vendors")}
        onClose={onClosePurchase}
        title="Record Site Material Purchase (Credit / Payable)"
        description="Records a new site material expense and adds to vendor credit without itemized material lists."
      >
        <form onSubmit={handlePurchaseSubmit} className="space-y-4">
          <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800 flex items-start gap-2 border border-amber-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <span>
              <strong>Dual Action:</strong> 1. Accrues as an expense for the selected site. 2. Recorded as credit/balance owed to the vendor.
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Vendor *
            </label>
            <select
              value={purchaseVendorId}
              onChange={(e) => setPurchaseVendorId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Vendor --</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.tradeCategory})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Site *
            </label>
            <select
              value={purchaseSiteId}
              onChange={(e) => setPurchaseSiteId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Site --</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.clientName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Date *
              </label>
              <Input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher / Bill No.
              </label>
              <Input
                type="text"
                placeholder="e.g. PMR-109"
                value={purchaseVoucherNo}
                onChange={(e) => setPurchaseVoucherNo(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Purchase Amount (₹) *
            </label>
            <Input
              type="number"
              placeholder="e.g. 45000"
              value={purchaseAmount}
              onChange={(e) => setPurchaseAmount(e.target.value)}
              required
              min="1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes (Optional)
            </label>
            <Input
              type="text"
              placeholder="e.g. 50 bags OPC cement, voucher attached"
              value={purchaseNotes}
              onChange={(e) => setPurchaseNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClosePurchase}>
              Cancel
            </Button>
            <Button type="submit">Record Purchase</Button>
          </div>
        </form>
      </Modal>

      {/* 2. ASSIGN WORKER & LOG DAILY WAGE */}
      <Modal
        isOpen={isOpenWorkLog && canAccessPage("workers")}
        onClose={onCloseWorkLog}
        title="Assign Worker to Site (Log Daily Wage)"
        description="Records the worker's earned salary and immediately adds a labor expense for the site."
      >
        <form onSubmit={handleWorkLogSubmit} className="space-y-4">
          <div className="rounded-lg bg-blue-50 p-3 text-xs text-blue-800 flex items-start gap-2 border border-blue-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
            <span>
              <strong>Dual Action:</strong> 1. Site incurs labor expense. 2. Worker balance increases as salary earned (payable anytime).
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Worker *
            </label>
            <select
              value={workLogWorkerId}
              onChange={(e) => {
                setWorkLogWorkerId(e.target.value);
                const w = workers.find((w) => w.id === e.target.value);
                if (w) {
                  setWorkLogWageAmount(w.defaultDailyWage.toString());
                  if (w.defaultDailyWage > 0) {
                    setCalcBaseSalary(w.defaultDailyWage.toString());
                  }
                }
              }}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Worker --</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} - {w.trade} (Default: ₹{w.defaultDailyWage})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Site Assigned *
            </label>
            <select
              value={workLogSiteId}
              onChange={(e) => setWorkLogSiteId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Site --</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.clientName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Work / Attendance Date *
              </label>
              <Input
                type="date"
                value={workLogDate}
                onChange={(e) => setWorkLogDate(e.target.value)}
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">
                  Daily Wage Amount (₹) *
                </label>
                <button
                  type="button"
                  onClick={() => setIsWageCalcOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded transition-colors border ${
                    isWageCalcOpen
                      ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                      : "text-amber-800 bg-amber-50 hover:bg-amber-100 border-amber-300"
                  }`}
                  title="Open Excel Shift Wage Calculator"
                >
                  <span className="font-mono font-black text-xs">=</span>
                  <span>{isWageCalcOpen ? "Hide Calc" : "Excel Calc"}</span>
                </button>
              </div>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="e.g. 1000 or type =1000/8*4"
                  value={workLogWageAmount}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWorkLogWageAmount(val);
                    if (val.startsWith("=")) {
                      setIsWageCalcOpen(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && workLogWageAmount.startsWith("=")) {
                      e.preventDefault();
                      const evaluated = evaluateExcelFormula(workLogWageAmount);
                      if (evaluated !== null) {
                        setWorkLogWageAmount(evaluated.toString());
                      }
                    }
                  }}
                  required
                  className="font-mono pr-10 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setIsWageCalcOpen((prev) => !prev)}
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center font-mono font-bold text-xs h-6 px-2 rounded border transition-colors ${
                    isWageCalcOpen
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                  }`}
                  title="Click = to open Excel wage calculator"
                >
                  =
                </button>
              </div>

              {/* Inline formula preview if user typed =... in input */}
              {workLogWageAmount.startsWith("=") && (
                <div className="mt-1 text-xs text-emerald-800 font-medium flex items-center justify-between bg-emerald-50 px-2 py-1 rounded border border-emerald-300">
                  <span>
                    Excel Result:{" "}
                    <strong>
                      {evaluateExcelFormula(workLogWageAmount) !== null
                        ? `₹${evaluateExcelFormula(workLogWageAmount)}`
                        : "..."}
                    </strong>
                  </span>
                  {evaluateExcelFormula(workLogWageAmount) !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = evaluateExcelFormula(workLogWageAmount);
                        if (res !== null) setWorkLogWageAmount(res.toString());
                      }}
                      className="text-[11px] bg-emerald-600 text-white px-2 py-0.5 rounded hover:bg-emerald-700 font-semibold"
                    >
                      Apply
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Excel Wage Calculator Model Card */}
          {isWageCalcOpen && (
            <div className="rounded-xl border-2 border-amber-400 bg-amber-50/80 p-3.5 space-y-3 shadow-md animate-in fade-in-50 duration-150">
              <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <Calculator className="h-4 w-4 text-amber-600" />
                  <span>Excel Wage Calculator</span>
                  <span className="text-[10px] font-mono font-semibold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded border border-amber-300">
                    Salary ÷ Shift × Hours
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsWageCalcOpen(false)}
                  className="text-slate-400 hover:text-slate-700 font-bold p-1 rounded hover:bg-amber-100 text-xs leading-none"
                  title="Close calculator"
                >
                  ✕
                </button>
              </div>

              {/* 3 Formula inputs: Base Salary, Shift Hours, Hours Worked */}
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Base Salary (₹) *
                  </label>
                  <Input
                    type="number"
                    step="any"
                    value={calcBaseSalary}
                    onChange={(e) => setCalcBaseSalary(e.target.value)}
                    placeholder="1000"
                    className="h-8 text-xs bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Shift Hours *
                  </label>
                  <Input
                    type="number"
                    step="any"
                    value={calcShiftHours}
                    onChange={(e) => setCalcShiftHours(e.target.value)}
                    placeholder="8"
                    className="h-8 text-xs bg-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Hours Worked *
                  </label>
                  <Input
                    type="number"
                    step="any"
                    value={calcHoursWorked}
                    onChange={(e) => setCalcHoursWorked(e.target.value)}
                    placeholder="4"
                    className="h-8 text-xs bg-white font-mono"
                  />
                </div>
              </div>

              {/* Quick Hours Presets */}
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Quick Hours:</span>
                {[
                  { label: "Half Day (4h)", hours: "4" },
                  { label: "Full Day (8h)", hours: "8" },
                  { label: "3/4 Day (6h)", hours: "6" },
                  { label: "Quarter (2h)", hours: "2" },
                  { label: "OT (10h)", hours: "10" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setCalcHoursWorked(preset.hours);
                      if (!calcShiftHours) setCalcShiftHours("8");
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                      calcHoursWorked === preset.hours
                        ? "bg-amber-600 text-white border-amber-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-amber-100 hover:border-amber-300"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {/* Live Excel Formula Banner */}
              <div className="bg-white rounded-lg p-2.5 border border-amber-300 shadow-xs flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-[11px] font-mono text-slate-600 font-semibold flex items-center gap-1">
                    <span className="text-amber-800 font-bold bg-amber-100 px-1 rounded text-[10px]">=</span>
                    <span>
                      {calcBaseSalary || 0} / {calcShiftHours || 8} * {calcHoursWorked || 0}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-slate-800 truncate">
                    ₹{calcBaseSalary || 0} ÷ {calcShiftHours || 8}h × {calcHoursWorked || 0}h ={" "}
                    <span className="text-emerald-700 font-extrabold text-sm">
                      ₹{calculatedShiftWage.toFixed(2)}
                    </span>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setWorkLogWageAmount(calculatedShiftWage.toString());
                    if (!workLogNotes) {
                      const noteText =
                        calcHoursWorked === "4"
                          ? "Half Day (4 hrs)"
                          : calcHoursWorked === "8"
                          ? "Full Day (8 hrs)"
                          : `${calcHoursWorked} hrs work (${calcBaseSalary}/${calcShiftHours}h)`;
                      setWorkLogNotes(noteText);
                    }
                    setIsWageCalcOpen(false);
                  }}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs px-3 shrink-0 shadow-xs"
                >
                  Apply ₹{calculatedShiftWage.toFixed(2)}
                </Button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Work Description / Notes
            </label>
            <Input
              type="text"
              placeholder="e.g. Plinth beam concreting work"
              value={workLogNotes}
              onChange={(e) => setWorkLogNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCloseWorkLog}>
              Cancel
            </Button>
            <Button type="submit">Log Attendance & Wage</Button>
          </div>
        </form>
      </Modal>

      {/* 3. SETTLE VENDOR PAYMENT */}
      <Modal
        isOpen={isOpenVendorPay && canAccessPage("vendors")}
        onClose={onCloseVendorPay}
        title="Pay Vendor (Settle Credit / Partial Payment)"
        description="Records an actual cash outflow from the company and reduces the vendor's outstanding credit."
      >
        <form onSubmit={handleVendorPaySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Vendor *
            </label>
            <select
              value={payVendorId}
              onChange={(e) => setPayVendorId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Vendor --</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.tradeCategory})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Site Allocated (Optional)
            </label>
            <select
              value={payVendorSiteId}
              onChange={(e) => setPayVendorSiteId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- General Vendor Payment (Not Site Specific) --</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.clientName})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Date *
              </label>
              <Input
                type="date"
                value={payVendorDate}
                onChange={(e) => setPayVendorDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount Paid (₹) *
              </label>
              <Input
                type="number"
                placeholder="e.g. 25000"
                value={payVendorAmount}
                onChange={(e) => setPayVendorAmount(e.target.value)}
                required
                min="1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Mode *
              </label>
              <select
                value={payVendorMode}
                onChange={(e) => setPayVendorMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="CASH">Cash</option>
                <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI</option>
                <option value="CHEQUE">Cheque</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher / Cheque No.
              </label>
              <Input
                type="text"
                placeholder="e.g. PV-102"
                value={payVendorVoucher}
                onChange={(e) => setPayVendorVoucher(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes
            </label>
            <Input
              type="text"
              placeholder="e.g. Part payment for steel delivery"
              value={payVendorNotes}
              onChange={(e) => setPayVendorNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCloseVendorPay}>
              Cancel
            </Button>
            <Button type="submit" variant="success">
              Disburse Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* 4. DISBURSE WORKER PAYMENT */}
      <Modal
        isOpen={isOpenWorkerPay && canAccessPage("workers")}
        onClose={onCloseWorkerPay}
        title="Pay Worker (Weekly / Partial Wage Settlement)"
        description="Records an actual company cash outflow and deducts from the worker's accumulated wage credit."
      >
        <form onSubmit={handleWorkerPaySubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Select Worker *
            </label>
            <select
              value={payWorkerId}
              onChange={(e) => setPayWorkerId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- Choose Worker --</option>
              {workers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} ({w.trade})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Date *
              </label>
              <Input
                type="date"
                value={payWorkerDate}
                onChange={(e) => setPayWorkerDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount Paid (₹) *
              </label>
              <Input
                type="number"
                placeholder="e.g. 5000"
                value={payWorkerAmount}
                onChange={(e) => setPayWorkerAmount(e.target.value)}
                required
                min="1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Mode *
              </label>
              <select
                value={payWorkerMode}
                onChange={(e) => setPayWorkerMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher / Receipt No.
              </label>
              <Input
                type="text"
                placeholder="e.g. WAGE-105"
                value={payWorkerVoucher}
                onChange={(e) => setPayWorkerVoucher(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes
            </label>
            <Input
              type="text"
              placeholder="e.g. Saturday weekly settlement"
              value={payWorkerNotes}
              onChange={(e) => setPayWorkerNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCloseWorkerPay}>
              Cancel
            </Button>
            <Button type="submit" variant="success">
              Disburse Wage Payment
            </Button>
          </div>
        </form>
      </Modal>

      {/* 5. RECORD CLIENT SITE INCOME (OWNER ONLY RBAC) */}
      <Modal
        isOpen={isOpenIncome && role === "OWNER"}
        onClose={onCloseIncome}
        title="Record Client Payment (Site Inflow)"
        description="Records funds received from a client for a project. Increases company cash balance."
      >
        {role !== "OWNER" ? (
          <div className="space-y-3 py-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Access Restricted (RBAC)
            </h3>
            <p className="text-xs text-slate-500">
              Only users with the <strong>Owner</strong> role are authorized to record client incomes and direct financial receipts. Switch to Owner role using the top bar to test this action.
            </p>
            <Button variant="outline" onClick={onCloseIncome} className="mt-2">
              Close
            </Button>
          </div>
        ) : (
          <form onSubmit={handleIncomeSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Select Site *
              </label>
              <select
                value={incomeSiteId}
                onChange={(e) => setIncomeSiteId(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="">-- Choose Site --</option>
                {sites.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.clientName})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Receipt Date *
                </label>
                <Input
                  type="date"
                  value={incomeDate}
                  onChange={(e) => setIncomeDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount Received (₹) *
                </label>
                <Input
                  type="number"
                  placeholder="e.g. 100000"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  required
                  min="1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Mode *
                </label>
                <select
                  value={incomeMode}
                  onChange={(e) => setIncomeMode(e.target.value as PaymentMode)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="CASH">Cash</option>
                  <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS)</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="UPI">UPI</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Reference / Cheque / UTR No.
                </label>
                <Input
                  type="text"
                  placeholder="e.g. HDFC-90218"
                  value={incomeRefNo}
                  onChange={(e) => setIncomeRefNo(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Received From / Client Rep
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Rajesh Kumar (Self)"
                  value={incomeReceivedFrom}
                  onChange={(e) => setIncomeReceivedFrom(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes
                </label>
                <Input
                  type="text"
                  placeholder="e.g. Phase 2 slab casting milestone payment"
                  value={incomeNotes}
                  onChange={(e) => setIncomeNotes(e.target.value)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onCloseIncome}>
                Cancel
              </Button>
              <Button type="submit">Record Cash Inflow</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* 6. RECORD COMPANY OVERHEAD & SITE MISC */}
      <Modal
        isOpen={isOpenExpense && canAccessPage("company-expenses")}
        onClose={onCloseExpense}
        title="Record Company Overhead / Site Misc Expense"
        description="Records operational cash outflows like petrol for site visits, tea/snacks, or equipment."
      >
        <form onSubmit={handleExpenseSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Expense Category *
            </label>
            <select
              value={expenseCategory}
              onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="OUTSIDE_LABOR">👷 Outside Labour Wages (Immediate Payment)</option>
              <option value="ROOM_RENT">🏠 Room / Labour Camp Rent</option>
              <option value="PETROL_FUEL">⛽ Company Petrol & Vehicle Fuel</option>
              <option value="FOOD_TEA_REFRESHMENTS">🍵 Worker Mess & Tea Refreshments</option>
              <option value="MACHINERY_RENT">🚜 Machinery & Equipment Rental</option>
              <option value="OFFICE_OVERHEAD">🏢 Office Overhead / Electricity</option>
              <option value="SITE_PERMIT_FEES">📄 Site Permit & Municipal Fees</option>
              <option value="MISCELLANEOUS">📦 Other Miscellaneous</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Associate with Site (Optional)
            </label>
            <select
              value={expenseSiteId}
              onChange={(e) => setExpenseSiteId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <option value="">-- General Company Overhead (No Site) --</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.clientName})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400 mt-1">
              Select a site if this petrol or expense was incurred specifically for that project.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Expense Date *
              </label>
              <Input
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Amount (₹) *
              </label>
              <Input
                type="number"
                placeholder="e.g. 1500"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                required
                min="1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Payment Mode *
              </label>
              <select
                value={expenseMode}
                onChange={(e) => setExpenseMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                <option value="CASH">Cash</option>
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Voucher / Bill No.
              </label>
              <Input
                type="text"
                placeholder="e.g. PETROL-54"
                value={expenseVoucher}
                onChange={(e) => setExpenseVoucher(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes
            </label>
            <Input
              type="text"
              placeholder={expenseCategory === "OUTSIDE_LABOR" ? "e.g. 3 casual daily helpers for unloading / concrete work" : "e.g. Site supervisor visit to Sector 45"}
              value={expenseNotes}
              onChange={(e) => setExpenseNotes(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onCloseExpense}>
              Cancel
            </Button>
            <Button type="submit">Record Expense</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}

