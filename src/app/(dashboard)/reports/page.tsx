"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  FileBarChart,
  Printer,
  Calendar,
  Building2,
  Truck,
  Users,
  IndianRupee,
  Receipt,
  Layers,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  RotateCcw,
  Filter,
  FileSpreadsheet,
} from "lucide-react";
import { exportToExcel } from "@/lib/excelExport";
import { useConstruction } from "@/lib/store";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { ReportsSkeleton } from "@/components/ui/page-skeletons";

type ReportType =
  | "SITE_STATEMENT"
  | "VENDOR_LEDGER"
  | "WORKER_PAYROLL"
  | "CASH_BOOK"
  | "EXPENSE_CATEGORY";

export default function ReportsPage() {
  const {
    role,
    isDbLoading,
    companyName,
    sites,
    vendors,
    workers,
    vendorPurchases,
    vendorPayments,
    workerWorkLogs,
    workerPayments,
    siteIncomes,
    companyExpenses,
    getMasterCashFlow,
  } = useConstruction();

  const [activeReport, setActiveReport] = useState<ReportType>("SITE_STATEMENT");

  // Filters - Defaults to ALL for consolidated views
  const [selectedSiteId, setSelectedSiteId] = useState<string>("ALL");
  const [selectedVendorId, setSelectedVendorId] = useState<string>("ALL");
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>("ALL");
  const [selectedExpenseCategory, setSelectedExpenseCategory] = useState<string>("ALL");

  // Date Filtering
  const [datePreset, setDatePreset] = useState<string>("ALL");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [generatedDate, setGeneratedDate] = useState("");

  useEffect(() => {
    setGeneratedDate(
      new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    );
  }, []);

  // Reset statement vendor, worker & expense filters when switching site
  useEffect(() => {
    if (activeReport === "SITE_STATEMENT") {
      setSelectedVendorId("ALL");
      setSelectedWorkerId("ALL");
      setSelectedExpenseCategory("ALL");
    }
  }, [selectedSiteId]);

  // Quick Preset Date selector
  const handlePresetSelect = (preset: string) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === "ALL") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "THIS_MONTH") {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      const today = now.toISOString().split("T")[0];
      setStartDate(firstDay);
      setEndDate(today);
    } else if (preset === "LAST_MONTH") {
      const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        .toISOString()
        .split("T")[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth(), 0)
        .toISOString()
        .split("T")[0];
      setStartDate(firstDay);
      setEndDate(lastDay);
    } else if (preset === "THIS_WEEK") {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(now.setDate(diff)).toISOString().split("T")[0];
      const today = new Date().toISOString().split("T")[0];
      setStartDate(monday);
      setEndDate(today);
    }
    setCurrentPage(1);
  };

  const isDateInRange = (dateStr: string) => {
    if (!startDate && !endDate) return true;
    const d = new Date(dateStr).getTime();
    if (startDate && d < new Date(startDate).getTime()) return false;
    if (endDate && d > new Date(endDate).getTime() + 86400000) return false;
    return true;
  };

  // ─── 1. Site Statement Dataset ───────────────────────────────────────────
  const siteTransactions = useMemo(() => {
    const list: any[] = [];
    const isTargetSite = (siteId?: string) => {
      if (selectedSiteId === "ALL" || !selectedSiteId) return true;
      return siteId === selectedSiteId;
    };

    const hasVendorFilter = selectedVendorId !== "ALL";
    const hasWorkerFilter = selectedWorkerId !== "ALL";
    const hasExpenseFilter = selectedExpenseCategory !== "ALL";

    // Purchases
    if ((!hasWorkerFilter && !hasExpenseFilter) || hasVendorFilter) {
      vendorPurchases
        .filter((p) => {
          if (!isTargetSite(p.siteId) || !isDateInRange(p.purchaseDate)) return false;
          if (hasVendorFilter && p.vendorId !== selectedVendorId) return false;
          return true;
        })
        .forEach((p) => {
          const v = vendors.find((ven) => ven.id === p.vendorId);
          const s = sites.find((site) => site.id === p.siteId);
          list.push({
            id: p.id,
            date: p.purchaseDate,
            type: "MATERIAL_PURCHASE",
            party: hasVendorFilter
              ? (s?.name || "Site Purchase")
              : `${v?.name || "Vendor"} (${v?.tradeCategory || "Material"})${selectedSiteId === "ALL" && s ? ` • ${s.name}` : ""}`,
            voucher: p.voucherNo,
            notes: p.notes,
            debit: hasVendorFilter ? 0 : p.amount,
            credit: hasVendorFilter ? p.amount : 0,
            billAmount: p.amount,
            paidAmount: 0,
            siteName: s?.name || "Site Purchase",
            clientOrMode: s?.clientName ? `Client: ${s.clientName}` : "Client: Client",
            paymentMode: "BILL",
          });
        });
    }

    // When Vendor filter is selected, ALSO include payments made to this vendor (Paid Cash / Settlements)
    if (hasVendorFilter) {
      vendorPayments
        .filter((pm) => {
          if (!isDateInRange(pm.paymentDate)) return false;
          if (pm.vendorId !== selectedVendorId) return false;
          if (selectedSiteId !== "ALL" && pm.siteId && pm.siteId !== selectedSiteId) return false;
          return true;
        })
        .forEach((pm) => {
          const s = sites.find((site) => site.id === pm.siteId);
          list.push({
            id: pm.id,
            date: pm.paymentDate,
            type: "PAYMENT_SETTLEMENT",
            party: s?.name ? `${s.name} (Settlement)` : "General Vendor Settlement",
            voucher: pm.voucherNo,
            notes: pm.notes,
            debit: pm.amount,
            credit: 0,
            billAmount: 0,
            paidAmount: pm.amount,
            siteName: s?.name || "General Vendor Settlement",
            clientOrMode: `Paid via ${pm.paymentMode || "CASH"}`,
            paymentMode: pm.paymentMode || "CASH",
          });
        });
    }

    // Labor
    if ((!hasVendorFilter && !hasExpenseFilter) || hasWorkerFilter) {
      workerWorkLogs
        .filter((w) => {
          if (!isTargetSite(w.siteId) || !isDateInRange(w.workDate)) return false;
          if (hasWorkerFilter && w.workerId !== selectedWorkerId) return false;
          return true;
        })
        .forEach((w) => {
          const wk = workers.find((wrk) => wrk.id === w.workerId);
          const s = sites.find((site) => site.id === w.siteId);
          list.push({
            id: w.id,
            date: w.workDate,
            type: "LABOR_WAGE",
            party: hasWorkerFilter
              ? (wk?.name || "Worker")
              : `${wk?.name || "Worker"} (${wk?.trade || "Labor"})${selectedSiteId === "ALL" && s ? ` • ${s.name}` : ""}`,
            voucher: undefined,
            notes: w.notes,
            debit: w.wageAmount,
            credit: 0,
            earnedAmount: w.wageAmount,
            paidAmount: 0,
            siteName: s?.name || "Site",
            workerName: wk?.name || "Worker",
            trade: wk?.trade || "Labor",
          });
        });
    }

    // When Worker filter is selected, ALSO include wage payments made to this worker
    if (hasWorkerFilter) {
      workerPayments
        .filter((wp) => {
          if (!isDateInRange(wp.paymentDate)) return false;
          if (wp.workerId !== selectedWorkerId) return false;
          return true;
        })
        .forEach((wp) => {
          const wk = workers.find((w) => w.id === wp.workerId);
          list.push({
            id: wp.id,
            date: wp.paymentDate,
            type: "WAGE_PAYMENT",
            party: `Wage Disbursement (${wp.paymentMode || "CASH"})`,
            voucher: wp.voucherNo,
            notes: wp.notes,
            debit: 0,
            credit: wp.amount,
            earnedAmount: 0,
            paidAmount: wp.amount,
            siteName: "Disbursement",
            workerName: wk?.name || "Worker",
            trade: wk?.trade || "Labor",
            clientOrMode: `Paid via ${wp.paymentMode || "CASH"}`,
            paymentMode: wp.paymentMode || "CASH",
          });
        });
    }

    // Misc / Expenses
    if ((!hasVendorFilter && !hasWorkerFilter) || hasExpenseFilter) {
      companyExpenses
        .filter((e) => {
          if (!isDateInRange(e.expenseDate)) return false;
          if (e.siteId ? !isTargetSite(e.siteId) : selectedSiteId !== "ALL") return false;
          if (hasExpenseFilter) {
            if (selectedExpenseCategory === "PETROL_FUEL") {
              if (e.category !== "PETROL_FUEL" && e.category !== "FUEL_TRAVEL") return false;
            } else if (selectedExpenseCategory === "FOOD_TEA_REFRESHMENTS") {
              if (e.category !== "FOOD_TEA_REFRESHMENTS" && e.category !== "TEA_REFRESHMENTS") return false;
            } else if (selectedExpenseCategory === "MACHINERY_RENT") {
              if (e.category !== "MACHINERY_RENT" && e.category !== "EQUIPMENT_RENT") return false;
            } else if (e.category !== selectedExpenseCategory) {
              return false;
            }
          }
          if (hasWorkerFilter) {
            return (e as any).workerId === selectedWorkerId;
          }
          return true;
        })
        .forEach((e) => {
          const s = sites.find((site) => site.id === e.siteId);
          list.push({
            id: e.id,
            date: e.expenseDate,
            type: "SITE_EXPENSE",
            party: `Overhead: ${e.category.replace("_", " ")}${s ? ` • ${s.name}` : ""}`,
            voucher: e.voucherNo,
            notes: e.notes,
            debit: e.amount,
            credit: 0,
            siteName: s?.name || "General HQ",
          });
        });
    }

    // Incomes
    if (role === "OWNER" && !hasVendorFilter && !hasWorkerFilter && !hasExpenseFilter) {
      siteIncomes
        .filter((i) => isTargetSite(i.siteId) && isDateInRange(i.incomeDate))
        .forEach((i) => {
          const s = sites.find((site) => site.id === i.siteId);
          list.push({
            id: i.id,
            date: i.incomeDate,
            type: "CLIENT_INCOME",
            party: `Client Payment (${i.receivedFrom || "Client"})${selectedSiteId === "ALL" && s ? ` • ${s.name}` : ""}`,
            voucher: i.referenceNo,
            notes: i.notes,
            debit: 0,
            credit: i.amount,
            siteName: s?.name || "Site",
          });
        });
    }

    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let runBal = 0;
    return list.map((item) => {
      if (hasVendorFilter) {
        runBal += (item.billAmount || 0) - (item.paidAmount || 0);
        return { ...item, balance: runBal };
      }
      if (hasWorkerFilter) {
        runBal += (item.earnedAmount || 0) - (item.paidAmount || 0);
        return { ...item, balance: runBal };
      }
      runBal += item.credit - item.debit;
      return { ...item, balance: runBal };
    });
  }, [
    selectedSiteId,
    selectedVendorId,
    selectedWorkerId,
    selectedExpenseCategory,
    vendorPurchases,
    vendorPayments,
    workerWorkLogs,
    workerPayments,
    companyExpenses,
    siteIncomes,
    vendors,
    workers,
    sites,
    role,
    startDate,
    endDate,
  ]);

  // ─── 2. Vendor Ledger Dataset ────────────────────────────────────────────
  const vendorTransactions = useMemo(() => {
    const list: any[] = [];
    const targetPurchases =
      selectedVendorId === "ALL"
        ? vendorPurchases
        : vendorPurchases.filter((p) => p.vendorId === selectedVendorId);

    const targetPayments =
      selectedVendorId === "ALL"
        ? vendorPayments
        : vendorPayments.filter((p) => p.vendorId === selectedVendorId);

    targetPurchases
      .filter((p) => isDateInRange(p.purchaseDate))
      .forEach((p) => {
        const v = vendors.find((ven) => ven.id === p.vendorId);
        const s = sites.find((site) => site.id === p.siteId);
        list.push({
          id: p.id,
          date: p.purchaseDate,
          party: v?.name || "Vendor",
          site: s?.name || "Site",
          siteName: s?.name || "Site",
          type: "PURCHASE_BILL",
          voucher: p.voucherNo,
          notes: p.notes,
          billedCredit: p.amount,
          paidDebit: 0,
          billAmount: p.amount,
          paidAmount: 0,
          clientOrMode: s?.clientName ? `Client: ${s.clientName}` : "Client: Client",
          paymentMode: "BILL",
        });
      });

    targetPayments
      .filter((p) => isDateInRange(p.paymentDate))
      .forEach((p) => {
        const v = vendors.find((ven) => ven.id === p.vendorId);
        const s = sites.find((site) => site.id === p.siteId);
        list.push({
          id: p.id,
          date: p.paymentDate,
          party: v?.name || "Vendor",
          site: s?.name || "General Payment",
          siteName: s?.name || "General Vendor Settlement",
          type: "PAYMENT_SETTLEMENT",
          voucher: p.voucherNo,
          notes: p.notes,
          billedCredit: 0,
          paidDebit: p.amount,
          billAmount: 0,
          paidAmount: p.amount,
          clientOrMode: `Paid via ${p.paymentMode || "CASH"}`,
          paymentMode: p.paymentMode || "CASH",
        });
      });

    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let runBal = 0;
    return list.map((item) => {
      runBal += item.billedCredit - item.paidDebit;
      return { ...item, balance: runBal };
    });
  }, [selectedVendorId, vendorPurchases, vendorPayments, vendors, sites, startDate, endDate]);

  // ─── 3. Worker Payroll Register Dataset ───────────────────────────────────
  const workerTransactions = useMemo(() => {
    const list: any[] = [];
    const targetLogs =
      selectedWorkerId === "ALL"
        ? workerWorkLogs
        : workerWorkLogs.filter((w) => w.workerId === selectedWorkerId);

    const targetPayments =
      selectedWorkerId === "ALL"
        ? workerPayments
        : workerPayments.filter((p) => p.workerId === selectedWorkerId);

    targetLogs
      .filter((w) => isDateInRange(w.workDate))
      .forEach((w) => {
        const worker = workers.find((wrk) => wrk.id === w.workerId);
        const site = sites.find((s) => s.id === w.siteId);
        list.push({
          id: w.id,
          date: w.workDate,
          workerName: worker?.name || "Worker",
          trade: worker?.trade || "Labor",
          siteName: site?.name || "Site",
          type: "WAGE_EARNED",
          notes: w.notes,
          voucher: "-",
          earnedCredit: w.wageAmount,
          paidDebit: 0,
          earnedAmount: w.wageAmount,
          paidAmount: 0,
        });
      });

    targetPayments
      .filter((p) => isDateInRange(p.paymentDate))
      .forEach((p) => {
        const worker = workers.find((wrk) => wrk.id === p.workerId);
        list.push({
          id: p.id,
          date: p.paymentDate,
          workerName: worker?.name || "Worker",
          trade: worker?.trade || "Labor",
          siteName: "Disbursement",
          type: "WAGE_PAYMENT",
          notes: p.notes,
          voucher: p.voucherNo || "-",
          earnedCredit: 0,
          paidDebit: p.amount,
          earnedAmount: 0,
          paidAmount: p.amount,
          clientOrMode: `Paid via ${p.paymentMode || "CASH"}`,
          paymentMode: p.paymentMode || "CASH",
        });
      });

    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let runBal = 0;
    return list.map((item) => {
      runBal += item.earnedCredit - item.paidDebit;
      return { ...item, balance: runBal };
    });
  }, [selectedWorkerId, workerWorkLogs, workerPayments, workers, sites, startDate, endDate]);

  // ─── 4. Master Cash Flow Ledger Dataset ──────────────────────────────────
  const cashFlowTransactions = useMemo(() => {
    const list: any[] = [];

    if (role === "OWNER") {
      siteIncomes
        .filter((i) => isDateInRange(i.incomeDate))
        .forEach((i) => {
          const s = sites.find((site) => site.id === i.siteId);
          list.push({
            id: i.id,
            date: i.incomeDate,
            category: "Client Site Inflow",
            party: i.receivedFrom || "Client",
            site: s?.name || "Site",
            voucher: i.referenceNo || "-",
            inflow: i.amount,
            outflow: 0,
          });
        });
    }

    vendorPayments
      .filter((p) => isDateInRange(p.paymentDate))
      .forEach((p) => {
        const v = vendors.find((ven) => ven.id === p.vendorId);
        const s = sites.find((site) => site.id === p.siteId);
        list.push({
          id: p.id,
          date: p.paymentDate,
          category: "Vendor Bill Settlement",
          party: v?.name || "Vendor",
          site: s?.name || "General",
          voucher: p.voucherNo || "-",
          inflow: 0,
          outflow: p.amount,
        });
      });

    workerPayments
      .filter((p) => isDateInRange(p.paymentDate))
      .forEach((p) => {
        const w = workers.find((wrk) => wrk.id === p.workerId);
        list.push({
          id: p.id,
          date: p.paymentDate,
          category: "Labor Wage Disbursement",
          party: w?.name || "Worker",
          site: "Wage Settlement",
          voucher: p.voucherNo || "-",
          inflow: 0,
          outflow: p.amount,
        });
      });

    companyExpenses
      .filter((e) => isDateInRange(e.expenseDate))
      .forEach((e) => {
        const s = sites.find((site) => site.id === e.siteId);
        list.push({
          id: e.id,
          date: e.expenseDate,
          category: `Overhead: ${e.category.replace("_", " ")}`,
          party: e.category,
          site: s?.name || "General HQ",
          voucher: e.voucherNo || "-",
          inflow: 0,
          outflow: e.amount,
        });
      });

    list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    let runCash = 0;
    return list.map((item) => {
      runCash += item.inflow - item.outflow;
      return { ...item, netCash: runCash };
    });
  }, [
    siteIncomes,
    vendorPayments,
    workerPayments,
    companyExpenses,
    vendors,
    workers,
    sites,
    role,
    startDate,
    endDate,
  ]);

  // Current active dataset
  const activeDataset = useMemo(() => {
    switch (activeReport) {
      case "SITE_STATEMENT":
        return siteTransactions;
      case "VENDOR_LEDGER":
        return vendorTransactions;
      case "WORKER_PAYROLL":
        return workerTransactions;
      case "CASH_BOOK":
      case "EXPENSE_CATEGORY":
        return cashFlowTransactions;
      default:
        return [];
    }
  }, [
    activeReport,
    siteTransactions,
    vendorTransactions,
    workerTransactions,
    cashFlowTransactions,
  ]);

  const currentSiteObj = sites.find((s) => s.id === selectedSiteId);
  const currentVendorObj = vendors.find((v) => v.id === selectedVendorId);
  const currentWorkerObj = workers.find((w) => w.id === selectedWorkerId);

  const isVendorView =
    activeReport === "VENDOR_LEDGER" ||
    (activeReport === "SITE_STATEMENT" && selectedVendorId !== "ALL");

  const isWorkerView =
    activeReport === "WORKER_PAYROLL" ||
    (activeReport === "SITE_STATEMENT" && selectedWorkerId !== "ALL");

  // Aggregate Totals for active dataset
  const summaryTotals = useMemo(() => {
    let totalDebit = 0;
    let totalCredit = 0;

    const hasVendorFilter = selectedVendorId !== "ALL";
    const hasWorkerFilter = selectedWorkerId !== "ALL";

    if (activeReport === "SITE_STATEMENT") {
      if (hasVendorFilter) {
        activeDataset.forEach((item) => {
          totalCredit += item.billAmount || 0;
          totalDebit += item.paidAmount || 0;
        });
      } else if (hasWorkerFilter) {
        activeDataset.forEach((item) => {
          totalCredit += item.earnedAmount || 0;
          totalDebit += item.paidAmount || 0;
        });
      } else {
        activeDataset.forEach((item) => {
          totalDebit += item.debit || 0;
          totalCredit += item.credit || 0;
        });
      }
    } else if (activeReport === "VENDOR_LEDGER") {
      activeDataset.forEach((item) => {
        totalCredit += item.billedCredit || item.billAmount || 0;
        totalDebit += item.paidDebit || item.paidAmount || 0;
      });
    } else if (activeReport === "WORKER_PAYROLL") {
      activeDataset.forEach((item) => {
        totalCredit += item.earnedCredit || item.earnedAmount || 0;
        totalDebit += item.paidDebit || item.paidAmount || 0;
      });
    } else {
      activeDataset.forEach((item) => {
        totalCredit += item.inflow || 0;
        totalDebit += item.outflow || 0;
      });
    }

    return {
      totalDebit,
      totalCredit,
      netBalance: totalCredit - totalDebit,
    };
  }, [activeDataset, activeReport, selectedVendorId, selectedWorkerId]);

  const billsCount = useMemo(() => {
    return activeDataset.filter(
      (item) =>
        (item.billAmount || 0) > 0 ||
        item.type === "MATERIAL_PURCHASE" ||
        item.type === "PURCHASE_BILL"
    ).length;
  }, [activeDataset]);

  const paymentsCount = useMemo(() => {
    return activeDataset.filter(
      (item) =>
        (item.paidAmount || 0) > 0 ||
        item.type === "PAYMENT_SETTLEMENT" ||
        item.type === "PAYMENT"
    ).length;
  }, [activeDataset]);

  // Paginated slice
  const paginatedItems = useMemo(() => {
    const size = Math.max(1, Number(pageSize) || 5);
    const totalPages = Math.max(1, Math.ceil(activeDataset.length / size));
    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const start = (safePage - 1) * size;
    return activeDataset.slice(start, start + size);
  }, [activeDataset, currentPage, pageSize]);

  useEffect(() => {
    const size = Math.max(1, Number(pageSize) || 5);
    const totalPages = Math.max(1, Math.ceil(activeDataset.length / size));
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [activeDataset.length, currentPage, pageSize]);

  const handleExportExcel = () => {
    const todayStr = new Date().toISOString().split("T")[0];
    const periodStr = `${startDate || "All Time"} to ${endDate || "Present"}`;

    if (activeReport === "SITE_STATEMENT") {
      const siteObj = sites.find((s) => s.id === selectedSiteId);
      const siteName = siteObj ? siteObj.name : "All Sites (Consolidated)";
      exportToExcel({
        fileName: `Client_Statement_${siteName.replace(/\s+/g, "_")}_${todayStr}`,
        sheetName: "Client Statement",
        companyName: "MK BUILDERS",
        reportTitle: `CLIENT BILLING STATEMENT: ${siteName.toUpperCase()}`,
        reportSubtitle: `Period: ${periodStr} • Generated: ${new Date().toLocaleDateString("en-IN")}`,
        summaryCards: [
          { label: "Total Debit / Cost (-)", value: formatCurrency(summaryTotals.totalDebit) },
          { label: "Total Credit / Inflow (+)", value: formatCurrency(summaryTotals.totalCredit) },
          { label: "Net Margin", value: formatCurrency(summaryTotals.netBalance) },
        ],
        columns: [
          { header: "Date", align: "center" },
          { header: "Particulars / Party", align: "left" },
          { header: "Voucher / Ref", align: "center" },
          { header: "Description / Notes", align: "left" },
          { header: "Debit / Cost (-)", align: "right", isNumeric: true },
          { header: "Credit / Inflow (+)", align: "right", isNumeric: true },
          { header: "Net Margin (₹)", align: "right", isNumeric: true },
        ],
        rows: activeDataset.map((item) => [
          formatDate(item.date),
          item.party || item.site || "-",
          item.voucher || "-",
          item.description || "-",
          item.debit > 0 ? item.debit : "",
          item.credit > 0 ? item.credit : "",
          item.netBalance,
        ]),
        totalsRow: [
          "TOTALS",
          "",
          "",
          "",
          summaryTotals.totalDebit,
          summaryTotals.totalCredit,
          summaryTotals.netBalance,
        ],
      });
    } else if (activeReport === "VENDOR_LEDGER") {
      const vObj = vendors.find((v) => v.id === selectedVendorId);
      const vName = vObj ? vObj.name : "All Vendors (Consolidated)";
      exportToExcel({
        fileName: `Vendor_Payables_${vName.replace(/\s+/g, "_")}_${todayStr}`,
        sheetName: "Vendor Payables",
        companyName: "MK BUILDERS",
        reportTitle: `VENDOR PAYABLES STATEMENT: ${vName.toUpperCase()}`,
        reportSubtitle: `Category: ${vObj?.tradeCategory || "All Vendors"} • Period: ${periodStr}`,
        summaryCards: [
          { label: "Total Billed (+)", value: formatCurrency(summaryTotals.totalCredit) },
          { label: "Total Paid (-)", value: formatCurrency(summaryTotals.totalDebit) },
          { label: "Balance Owed", value: formatCurrency(summaryTotals.netBalance) },
        ],
        columns: [
          { header: "Date", align: "center" },
          { header: "Site Project / Particulars", align: "left" },
          { header: "Client / Payment Mode", align: "left" },
          { header: "Voucher / Ref #", align: "center" },
          { header: "Bill Amount (+)", align: "right", isNumeric: true },
          { header: "Paid Amount (-)", align: "right", isNumeric: true },
          { header: "Balance (₹)", align: "right", isNumeric: true },
        ],
        rows: activeDataset.map((item) => [
          formatDate(item.date),
          item.type === "PAYMENT" || item.type === "PAYMENT_SETTLEMENT"
            ? (item.site || "General Vendor Settlement")
            : (item.site || item.particulars || "-"),
          item.type === "PAYMENT" || item.type === "PAYMENT_SETTLEMENT"
            ? `Paid via ${item.paymentMode || "CASH"}`
            : (item.client || "-"),
          item.voucher || "-",
          (item.billedCredit || item.billAmount) > 0 ? (item.billedCredit || item.billAmount) : "",
          (item.paidDebit || item.paidAmount) > 0 ? (item.paidDebit || item.paidAmount) : "",
          item.balance !== undefined ? item.balance : item.netBalance,
        ]),
        totalsRow: [
          "TOTALS",
          "",
          "",
          "",
          summaryTotals.totalCredit,
          summaryTotals.totalDebit,
          summaryTotals.netBalance,
        ],
      });
    } else if (activeReport === "WORKER_PAYROLL") {
      const wObj = workers.find((w) => w.id === selectedWorkerId);
      const wName = wObj ? wObj.name : "All Workers (Consolidated)";
      exportToExcel({
        fileName: `Wage_Register_${wName.replace(/\s+/g, "_")}_${todayStr}`,
        sheetName: "Wage Register",
        companyName: "MK BUILDERS",
        reportTitle: `WORKER DAILY WAGE & DISBURSEMENT REGISTER: ${wName.toUpperCase()}`,
        reportSubtitle: `Trade: ${wObj?.trade || "All Workers"} • Period: ${periodStr}`,
        summaryCards: [
          { label: "Wages Earned (+)", value: formatCurrency(summaryTotals.totalCredit) },
          { label: "Wages Paid (-)", value: formatCurrency(summaryTotals.totalDebit) },
          { label: "Unpaid Balance", value: formatCurrency(summaryTotals.netBalance) },
        ],
        columns: [
          { header: "Date", align: "center" },
          { header: "Worker / Particulars", align: "left" },
          { header: "Site Assigned", align: "left" },
          { header: "Voucher / Ref #", align: "center" },
          { header: "Notes", align: "left" },
          { header: "Wages Earned (+)", align: "right", isNumeric: true },
          { header: "Wages Paid (-)", align: "right", isNumeric: true },
          { header: "Balance (₹)", align: "right", isNumeric: true },
        ],
        rows: activeDataset.map((item) => [
          formatDate(item.date),
          item.worker || item.party || "-",
          item.site || "-",
          item.voucher || "-",
          item.description || item.notes || "-",
          (item.earnedCredit || item.earnedAmount) > 0 ? (item.earnedCredit || item.earnedAmount) : "",
          (item.paidDebit || item.paidAmount) > 0 ? (item.paidDebit || item.paidAmount) : "",
          item.balance !== undefined ? item.balance : item.netBalance,
        ]),
        totalsRow: [
          "TOTALS",
          "",
          "",
          "",
          "",
          summaryTotals.totalCredit,
          summaryTotals.totalDebit,
          summaryTotals.netBalance,
        ],
      });
    } else {
      exportToExcel({
        fileName: `Cash_Flow_Ledger_${todayStr}`,
        sheetName: "Cash Flow",
        companyName: "MK BUILDERS",
        reportTitle: "COMPANY CASH FLOW LEDGER",
        reportSubtitle: `Period: ${periodStr} • Generated: ${new Date().toLocaleDateString("en-IN")}`,
        summaryCards: [
          { label: "Total Cash Inflow (+)", value: formatCurrency(summaryTotals.totalCredit) },
          { label: "Total Cash Outflow (-)", value: formatCurrency(summaryTotals.totalDebit) },
          { label: "Net Cash Position", value: formatCurrency(summaryTotals.netBalance) },
        ],
        columns: [
          { header: "Date", align: "center" },
          { header: "Category", align: "left" },
          { header: "Party / Particulars", align: "left" },
          { header: "Site Allocation", align: "left" },
          { header: "Voucher / Ref #", align: "center" },
          { header: "Cash Inflow (+)", align: "right", isNumeric: true },
          { header: "Cash Outflow (-)", align: "right", isNumeric: true },
          { header: "Net Running Cash (₹)", align: "right", isNumeric: true },
        ],
        rows: activeDataset.map((item) => [
          formatDate(item.date),
          item.category || "-",
          item.party || "-",
          item.site || "-",
          item.voucher || "-",
          item.inflow > 0 ? item.inflow : "",
          item.outflow > 0 ? item.outflow : "",
          item.netCash || item.netBalance || 0,
        ]),
        totalsRow: [
          "TOTALS",
          "",
          "",
          "",
          "",
          summaryTotals.totalCredit,
          summaryTotals.totalDebit,
          summaryTotals.netBalance,
        ],
      });
    }
  };

  if (isDbLoading) {
    return <ReportsSkeleton />;
  }

  return (
    <div className="space-y-4">
      {/* ── Page Header ───────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4 print:hidden">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="rounded-lg bg-amber-500 text-slate-950 p-2 shadow-xs">
              <FileBarChart className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Financial Accounting Reports
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Certified multi-site statements, vendor payables ledger, and daily wage registers.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            className="h-8.5 px-3 text-xs text-emerald-700 bg-white border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 shadow-2xs cursor-pointer font-semibold"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 mr-1.5 text-emerald-600" />
            Excel Report
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="h-8.5 px-3 text-xs bg-white text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 mr-1.5" />
            Print Active Report
          </Button>
        </div>
      </div>

      {/* ── Sleek Segmented Navigation Tabs (Centered) ──────────────────── */}
      <div className="flex items-center justify-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto mx-auto w-fit max-w-full shadow-2xs print:hidden">
        {[
          { id: "SITE_STATEMENT", label: "Client Statement", icon: Building2 },
          { id: "VENDOR_LEDGER", label: "Vendor Payables", icon: Truck },
          { id: "WORKER_PAYROLL", label: "Wage Register", icon: Users },
          { id: "CASH_BOOK", label: "Cash Flow Ledger", icon: IndianRupee },
          { id: "EXPENSE_CATEGORY", label: "Category Summary", icon: Layers },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeReport === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveReport(tab.id as ReportType);
                setCurrentPage(1);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                isSelected
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200/80 font-extrabold"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/40"
              }`}
            >
              <Icon className={`h-4 w-4 ${isSelected ? "text-amber-600" : "text-slate-400"}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Unified Filter Toolbar (Mobile Responsive & Clean) ──────────── */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 sm:p-4 shadow-2xs print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 sm:gap-4">
          
          {/* 1. Filter Target Section */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-2.5 w-full lg:w-auto">
            <span className="text-[11px] font-bold text-slate-500 font-mono uppercase tracking-wider shrink-0 flex items-center gap-1">
              <Filter className="h-3 w-3 text-amber-600" />
              Filter Target:
            </span>

            {activeReport === "SITE_STATEMENT" && (
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
                {/* Site Dropdown */}
                <select
                  value={selectedSiteId}
                  onChange={(e) => {
                    setSelectedSiteId(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="h-9.5 sm:h-9 w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-2xs focus:ring-2 focus:ring-amber-500 focus:outline-none sm:min-w-[210px] cursor-pointer"
                >
                  <option value="ALL">All Sites (Consolidated Statement)</option>
                  {sites.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.clientName ? `(${s.clientName})` : ""}
                    </option>
                  ))}
                </select>

                {/* Vendor & Worker Filters Container on Mobile */}
                <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
                  {/* Vendor Filter */}
                  <div className="flex items-center justify-between sm:justify-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50/70 px-2.5 h-9.5 sm:h-9 shadow-2xs w-full sm:w-auto">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-none">
                      <Truck className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                      <span className="text-amber-800 font-semibold text-[11px] shrink-0">Vendor:</span>
                      <select
                        value={selectedVendorId}
                        onChange={(e) => {
                          setSelectedVendorId(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="bg-transparent text-xs font-bold text-amber-950 focus:outline-none cursor-pointer w-full sm:max-w-[160px] truncate"
                      >
                        <option value="ALL">All Vendors ({vendors.length})</option>
                        {vendors.map((v) => {
                          const count = (selectedSiteId === "ALL"
                            ? vendorPurchases
                            : vendorPurchases.filter((p) => p.siteId === selectedSiteId)
                          ).filter((p) => p.vendorId === v.id).length;
                          return (
                            <option key={v.id} value={v.id}>
                              {v.name} ({v.tradeCategory}){count > 0 ? ` • ${count} bills` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    {selectedVendorId !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVendorId("ALL");
                          setCurrentPage(1);
                        }}
                        className="ml-1 text-slate-400 hover:text-rose-600 font-bold text-xs shrink-0 cursor-pointer"
                        title="Clear vendor filter"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Worker Filter */}
                  <div className="flex items-center justify-between sm:justify-start gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 h-9.5 sm:h-9 shadow-2xs w-full sm:w-auto">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-none">
                      <Users className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                      <span className="text-blue-800 font-semibold text-[11px] shrink-0">Worker:</span>
                      <select
                        value={selectedWorkerId}
                        onChange={(e) => {
                          setSelectedWorkerId(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="bg-transparent text-xs font-bold text-blue-950 focus:outline-none cursor-pointer w-full sm:max-w-[160px] truncate"
                      >
                        <option value="ALL">All Workers ({workers.length})</option>
                        {workers.map((w) => {
                          const count = (selectedSiteId === "ALL"
                            ? workerWorkLogs
                            : workerWorkLogs.filter((l) => l.siteId === selectedSiteId)
                          ).filter((l) => l.workerId === w.id).length;
                          return (
                            <option key={w.id} value={w.id}>
                              {w.name} ({w.trade}){count > 0 ? ` • ${count} logs` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    {selectedWorkerId !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedWorkerId("ALL");
                          setCurrentPage(1);
                        }}
                        className="ml-1 text-slate-400 hover:text-rose-600 font-bold text-xs shrink-0 cursor-pointer"
                        title="Clear worker filter"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Expense Category Filter */}
                  <div className="flex items-center justify-between sm:justify-start gap-1.5 rounded-lg border border-purple-200 bg-purple-50/70 px-2.5 h-9.5 sm:h-9 shadow-2xs w-full sm:w-auto">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-none">
                      <Receipt className="h-3.5 w-3.5 text-purple-700 shrink-0" />
                      <span className="text-purple-800 font-semibold text-[11px] shrink-0">Expense:</span>
                      <select
                        value={selectedExpenseCategory}
                        onChange={(e) => {
                          setSelectedExpenseCategory(e.target.value);
                          setCurrentPage(1);
                        }}
                        className="bg-transparent text-xs font-bold text-purple-950 focus:outline-none cursor-pointer w-full sm:max-w-[160px] truncate"
                      >
                        <option value="ALL">All Expenses</option>
                        <option value="OUTSIDE_LABOR">👷 Outside Labour</option>
                        <option value="PETROL_FUEL">⛽ Petrol &amp; Fuel</option>
                        <option value="FOOD_TEA_REFRESHMENTS">🍵 Mess &amp; Tea</option>
                        <option value="ROOM_RENT">🏠 Camp Rent</option>
                        <option value="MACHINERY_RENT">🚜 Machinery</option>
                        <option value="OFFICE_OVERHEAD">🏢 Office Overhead</option>
                        <option value="SITE_PERMIT_FEES">📄 Permit Fees</option>
                        <option value="SALARY_ADVANCE">💵 Salaried Advance</option>
                        <option value="MISCELLANEOUS">📦 Miscellaneous</option>
                      </select>
                    </div>
                    {selectedExpenseCategory !== "ALL" && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedExpenseCategory("ALL");
                          setCurrentPage(1);
                        }}
                        className="ml-1 text-slate-400 hover:text-rose-600 font-bold text-xs shrink-0 cursor-pointer"
                        title="Clear expense filter"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                {/* Reset Filters Button */}
                {(selectedVendorId !== "ALL" || selectedWorkerId !== "ALL" || selectedExpenseCategory !== "ALL") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVendorId("ALL");
                      setSelectedWorkerId("ALL");
                      setSelectedExpenseCategory("ALL");
                      setCurrentPage(1);
                    }}
                    className="inline-flex items-center justify-center gap-1 px-3 h-9 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg border border-rose-200 shadow-2xs transition-colors cursor-pointer w-full sm:w-auto"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Filters
                  </button>
                )}
              </div>
            )}

            {activeReport === "VENDOR_LEDGER" && (
              <select
                value={selectedVendorId}
                onChange={(e) => {
                  setSelectedVendorId(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9.5 sm:h-9 w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-2xs focus:ring-2 focus:ring-amber-500 focus:outline-none sm:min-w-[220px] cursor-pointer"
              >
                <option value="ALL">All Vendors (Combined Credit)</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.tradeCategory})
                  </option>
                ))}
              </select>
            )}

            {activeReport === "WORKER_PAYROLL" && (
              <select
                value={selectedWorkerId}
                onChange={(e) => {
                  setSelectedWorkerId(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-9.5 sm:h-9 w-full sm:w-auto rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 shadow-2xs focus:ring-2 focus:ring-amber-500 focus:outline-none sm:min-w-[220px] cursor-pointer"
              >
                <option value="ALL">All Workers (Complete Register)</option>
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.trade})
                  </option>
                ))}
              </select>
            )}

            {(activeReport === "CASH_BOOK" || activeReport === "EXPENSE_CATEGORY") && (
              <Badge variant="outline" className="text-xs font-mono font-medium text-center w-fit">
                Company-wide Consolidated Book
              </Badge>
            )}
          </div>

          {/* Clean Divider on large screens */}
          <div className="hidden lg:block h-6 w-px bg-slate-200" />

          {/* 2. Date Controls (Mobile Responsive) */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full lg:w-auto pt-2 sm:pt-0 border-t border-slate-100 lg:border-t-0">
            {/* Presets */}
            <div className="grid grid-cols-2 xs:grid-cols-4 sm:flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 shadow-2xs w-full sm:w-auto">
              {[
                { id: "ALL", label: "All Time" },
                { id: "THIS_MONTH", label: "This Month" },
                { id: "LAST_MONTH", label: "Last Month" },
                { id: "THIS_WEEK", label: "This Week" },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => handlePresetSelect(p.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold text-center transition-all cursor-pointer ${
                    datePreset === p.id
                      ? "bg-slate-900 text-white shadow-2xs font-bold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Custom Range */}
            <div className="flex flex-wrap items-center justify-between sm:justify-start gap-1.5 text-xs text-slate-600 font-medium w-full sm:w-auto">
              <span className="text-slate-400 font-mono text-[11px] uppercase shrink-0">Period:</span>
              <div className="flex items-center gap-1.5 flex-1 sm:flex-none">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setDatePreset("CUSTOM");
                    setCurrentPage(1);
                  }}
                  className="h-8.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-mono text-center shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 w-full sm:w-auto"
                />
                <span className="text-slate-400 shrink-0">to</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setDatePreset("CUSTOM");
                    setCurrentPage(1);
                  }}
                  className="h-8.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-mono text-center shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 w-full sm:w-auto"
                />
              </div>
              {(startDate || endDate) && (
                <button
                  onClick={() => handlePresetSelect("ALL")}
                  className="text-xs text-rose-600 hover:text-rose-700 hover:underline font-semibold cursor-pointer ml-1 shrink-0"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Certified Accountant Statement Letterhead Card (Screen View Only) ── */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs overflow-hidden print:hidden">
        {/* Letterhead Header */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-slate-50">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2.5">
                <span className="font-black text-slate-950 text-xl sm:text-2xl tracking-tight">
                  {companyName}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  <ShieldCheck className="h-3 w-3" />
                  AUDITED STATEMENT
                </span>
              </div>

              <p className="text-xs font-semibold text-slate-500 font-mono">
                bytBuild Financial ERP • Certified Multi-Site Statement
              </p>

              <h2 className="text-sm sm:text-base font-bold text-slate-800 pt-0.5">
                {activeReport === "SITE_STATEMENT" && (
                  <span>
                    {selectedSiteId === "ALL"
                      ? "Client Billing Statement: All Sites (Consolidated)"
                      : `Client Billing Statement: ${currentSiteObj?.name || "Selected Site"}`}
                    {selectedVendorId !== "ALL" && (
                      <span className="text-amber-800 font-bold text-xs ml-2">
                        • Vendor: {vendors.find((v) => v.id === selectedVendorId)?.name}
                      </span>
                    )}
                    {selectedWorkerId !== "ALL" && (
                      <span className="text-blue-800 font-bold text-xs ml-2">
                        • Worker: {workers.find((w) => w.id === selectedWorkerId)?.name}
                      </span>
                    )}
                    {selectedExpenseCategory !== "ALL" && (
                      <span className="text-purple-800 font-bold text-xs ml-2">
                        • Expense: {selectedExpenseCategory.replace(/_/g, " ")}
                      </span>
                    )}
                  </span>
                )}
                {activeReport === "VENDOR_LEDGER" &&
                  (selectedVendorId === "ALL"
                    ? "Vendor Statement of Account & Payables Ledger (All Vendors)"
                    : `Vendor Statement of Account: ${vendors.find((v) => v.id === selectedVendorId)?.name || "Selected Vendor"}`)}
                {activeReport === "WORKER_PAYROLL" &&
                  (selectedWorkerId === "ALL"
                    ? "Worker Daily Wage Register & Payroll Sheet (All Workers)"
                    : `Worker Daily Wage Statement: ${workers.find((w) => w.id === selectedWorkerId)?.name || "Selected Worker"}`)}
                {activeReport === "CASH_BOOK" && "Master Cash Book (Actual Inflows & Outflows)"}
                {activeReport === "EXPENSE_CATEGORY" && "Categorical Cost Center Expenditure Analysis"}
              </h2>

              <p className="text-xs text-slate-500">
                Period: <strong>{startDate || "All Time"}</strong> to <strong>{endDate || "Present"}</strong> • Generated: <strong>{generatedDate || "Today"}</strong>
              </p>
            </div>

            {/* Quick Metrics Header Tiles */}
            <div className="flex flex-wrap items-center gap-2 font-mono">
              <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-right shadow-2xs">
                <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  {isVendorView ? "Total Billed (+)" : isWorkerView ? "Total Earned (+)" : "Total Debit (-)"}
                </span>
                <span className={`text-sm font-black ${isVendorView ? "text-slate-900" : isWorkerView ? "text-orange-700" : "text-rose-600"}`}>
                  {formatCurrency(isVendorView || isWorkerView ? summaryTotals.totalCredit : summaryTotals.totalDebit)}
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-right shadow-2xs">
                <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  {isVendorView || isWorkerView ? "Total Paid (-)" : "Total Credit (+)"}
                </span>
                <span className="text-sm font-black text-emerald-600">
                  {formatCurrency(isVendorView || isWorkerView ? summaryTotals.totalDebit : summaryTotals.totalCredit)}
                </span>
              </div>

              <div className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-right shadow-2xs">
                <span className="block text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                  {isVendorView ? "Balance Owed" : isWorkerView ? "Unpaid Balance" : "Net Margin / Bal"}
                </span>
                <span className="text-sm font-black text-amber-400">
                  {formatCurrency(summaryTotals.netBalance)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Table Content */}
        {activeDataset.length === 0 ? (
          <div className="py-12 px-4 text-center text-xs text-slate-400 italic">
            No transactions found within the selected date range.
          </div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              {/* 1. TABLE: Site Statement (or Vendor/Worker View within Site Statement) */}
              {activeReport === "SITE_STATEMENT" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200 font-mono">
                    {isVendorView ? (
                      <tr>
                        <th className="py-2.5 px-3.5 font-bold">Date</th>
                        <th className="py-2.5 px-3.5 font-bold">Site Project / Particulars</th>
                        <th className="py-2.5 px-3.5 font-bold">Client / Payment Mode</th>
                        <th className="py-2.5 px-3.5 font-bold">Voucher / Ref #</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Bill Amount (+)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Paid Amount (-)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Balance Owed (₹)</th>
                      </tr>
                    ) : isWorkerView ? (
                      <tr>
                        <th className="py-2.5 px-3.5 font-bold">Date</th>
                        <th className="py-2.5 px-3.5 font-bold">Worker Name</th>
                        <th className="py-2.5 px-3.5 font-bold">Trade / Skill</th>
                        <th className="py-2.5 px-3.5 font-bold">Site / Voucher</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Wage Earned (+)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Cash Paid (-)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Unpaid Balance</th>
                      </tr>
                    ) : (
                      <tr>
                        <th className="py-2.5 px-3.5 font-bold">Date</th>
                        <th className="py-2.5 px-3.5 font-bold">Particulars / Party</th>
                        <th className="py-2.5 px-3.5 font-bold">Voucher / Ref</th>
                        <th className="py-2.5 px-3.5 font-bold">Description</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Debit / Cost (-)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Credit / Inflow (+)</th>
                        <th className="py-2.5 px-3.5 font-bold text-right">Net Margin</th>
                      </tr>
                    )}
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item: any) => {
                      if (isVendorView) {
                        const isPayment = item.type === "PAYMENT_SETTLEMENT" || (item.paidAmount || 0) > 0;
                        return (
                          <tr key={item.id} className={`hover:bg-amber-50/30 transition-colors ${isPayment ? "bg-emerald-50/20" : ""}`}>
                            <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                              {formatDate(item.date)}
                            </td>
                            <td className="py-2.5 px-3.5 font-bold text-slate-800">
                              {item.siteName || item.party}
                              {item.notes && <span className="block font-normal text-[10px] text-slate-500 truncate max-w-xs">{item.notes}</span>}
                            </td>
                            <td className="py-2.5 px-3.5 text-slate-600 font-medium">
                              {item.clientOrMode || item.clientName || (isPayment ? `Paid via ${item.paymentMode || "CASH"}` : "Client: Client")}
                            </td>
                            <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600">
                              {item.voucher ? `#${item.voucher}` : item.voucherNo ? `#${item.voucherNo}` : "-"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-bold text-slate-900 font-mono">
                              {(item.billAmount || 0) > 0 ? formatCurrency(item.billAmount) : "-"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                              {(item.paidAmount || 0) > 0 ? formatCurrency(item.paidAmount) : "-"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-black text-rose-600 font-mono">
                              {formatCurrency(item.balance)}
                            </td>
                          </tr>
                        );
                      }

                      if (isWorkerView) {
                        return (
                          <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                            <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                              {formatDate(item.date)}
                            </td>
                            <td className="py-2.5 px-3.5 font-bold text-slate-800">{item.workerName || item.party}</td>
                            <td className="py-2.5 px-3.5 text-slate-500">{item.trade || "Labor"}</td>
                            <td className="py-2.5 px-3.5 text-slate-600">{item.siteName || item.voucher || "-"}</td>
                            <td className="py-2.5 px-3.5 text-right font-bold text-orange-700 font-mono">
                              {(item.earnedAmount || item.earnedCredit || 0) > 0 ? formatCurrency(item.earnedAmount || item.earnedCredit) : "-"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                              {(item.paidAmount || item.paidDebit || 0) > 0 ? formatCurrency(item.paidAmount || item.paidDebit) : "-"}
                            </td>
                            <td className="py-2.5 px-3.5 text-right font-black text-slate-900 font-mono">
                              {formatCurrency(item.balance)}
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                          <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                            {formatDate(item.date)}
                          </td>
                          <td className="py-2.5 px-3.5 font-bold text-slate-800">{item.party}</td>
                          <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600">
                            {item.voucher ? `#${item.voucher}` : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-xs text-slate-500">{item.notes || "-"}</td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-rose-600 font-mono">
                            {item.debit > 0 ? formatCurrency(item.debit) : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                            {item.credit > 0 ? formatCurrency(item.credit) : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-black text-slate-900 font-mono">
                            {formatCurrency(item.balance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {/* 2. TABLE: Vendor Ledger */}
              {activeReport === "VENDOR_LEDGER" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200 font-mono">
                    <tr>
                      <th className="py-2.5 px-3.5 font-bold">Date</th>
                      <th className="py-2.5 px-3.5 font-bold">Site Project / Particulars</th>
                      <th className="py-2.5 px-3.5 font-bold">Client / Payment Mode</th>
                      <th className="py-2.5 px-3.5 font-bold">Voucher No.</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Bill Amount (+)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Paid Amount (-)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Balance Owed (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item: any) => {
                      const isPayment = item.type === "PAYMENT_SETTLEMENT" || (item.paidAmount || item.paidDebit || 0) > 0;
                      return (
                        <tr key={item.id} className={`hover:bg-amber-50/30 transition-colors ${isPayment ? "bg-emerald-50/20" : ""}`}>
                          <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                            {formatDate(item.date)}
                          </td>
                          <td className="py-2.5 px-3.5 font-bold text-slate-800">
                            {item.siteName || item.site || item.party}
                            {item.notes && <span className="block font-normal text-[10px] text-slate-500 truncate max-w-xs">{item.notes}</span>}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-600 font-medium">{item.clientOrMode || item.clientName || item.site}</td>
                          <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600">
                            {item.voucher ? `#${item.voucher}` : item.voucherNo ? `#${item.voucherNo}` : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-slate-900 font-mono">
                            {(item.billAmount || item.billedCredit || 0) > 0 ? formatCurrency(item.billAmount || item.billedCredit) : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                            {(item.paidAmount || item.paidDebit || 0) > 0 ? formatCurrency(item.paidAmount || item.paidDebit) : "-"}
                          </td>
                          <td className="py-2.5 px-3.5 text-right font-black text-rose-600 font-mono">
                            {formatCurrency(item.balance)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              {/* 3. TABLE: Worker Payroll */}
              {activeReport === "WORKER_PAYROLL" && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200 font-mono">
                    <tr>
                      <th className="py-2.5 px-3.5 font-bold">Date</th>
                      <th className="py-2.5 px-3.5 font-bold">Worker Name</th>
                      <th className="py-2.5 px-3.5 font-bold">Trade / Skill</th>
                      <th className="py-2.5 px-3.5 font-bold">Site Allocated</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Wage Earned (+)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Cash Paid (-)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Unpaid Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item: any) => (
                      <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                        <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                          {formatDate(item.date)}
                        </td>
                        <td className="py-2.5 px-3.5 font-bold text-slate-800">
                          {item.workerName}
                        </td>
                        <td className="py-2.5 px-3.5 text-slate-500">{item.trade}</td>
                        <td className="py-2.5 px-3.5 text-slate-600">{item.siteName}</td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-orange-700 font-mono">
                          {item.earnedCredit > 0 ? formatCurrency(item.earnedCredit) : "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                          {item.paidDebit > 0 ? formatCurrency(item.paidDebit) : "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-black text-slate-900 font-mono">
                          {formatCurrency(item.balance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {/* 4. TABLE: Master Cash Book */}
              {(activeReport === "CASH_BOOK" || activeReport === "EXPENSE_CATEGORY") && (
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100/70 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200 font-mono">
                    <tr>
                      <th className="py-2.5 px-3.5 font-bold">Date</th>
                      <th className="py-2.5 px-3.5 font-bold">Category / Account</th>
                      <th className="py-2.5 px-3.5 font-bold">Party / Description</th>
                      <th className="py-2.5 px-3.5 font-bold">Site Reference</th>
                      <th className="py-2.5 px-3.5 font-bold">Voucher / UTR</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Inflow (+)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Outflow (-)</th>
                      <th className="py-2.5 px-3.5 font-bold text-right">Net Cash In Hand</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedItems.map((item: any) => (
                      <tr key={item.id} className="hover:bg-amber-50/30 transition-colors">
                        <td className="py-2.5 px-3.5 font-mono text-slate-500 text-[11px] whitespace-nowrap">
                          {formatDate(item.date)}
                        </td>
                        <td className="py-2.5 px-3.5 font-bold text-slate-800">{item.category}</td>
                        <td className="py-2.5 px-3.5 text-slate-600">{item.party}</td>
                        <td className="py-2.5 px-3.5 text-slate-500">{item.site}</td>
                        <td className="py-2.5 px-3.5 font-mono text-xs text-slate-600">{item.voucher}</td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-emerald-600 font-mono">
                          {item.inflow > 0 ? formatCurrency(item.inflow) : "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-bold text-rose-600 font-mono">
                          {item.outflow > 0 ? formatCurrency(item.outflow) : "-"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-black text-slate-900 font-mono">
                          {role === "OWNER" ? formatCurrency(item.netCash) : "••••••"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Universal Pagination */}
            <div className="p-3 border-t border-slate-100 print:hidden">
              <Pagination
                currentPage={currentPage}
                totalItems={activeDataset.length}
                pageSize={pageSize}
                onPageChange={(p) => setCurrentPage(p)}
                onPageSizeChange={(sz) => setPageSize(sz)}
                pageSizeOptions={[5, 10, 20, 50]}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Official Printable Report Container (Exact Model UI from media_1795848091108_324a1694.jpg) ───── */}
      <div className="hidden print:block space-y-4">
        {/* Top Header & Entity Info & 3 Summary Cards */}
        <div className="p-4 border-b-2 border-slate-900 pb-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight text-slate-950">
                {companyName || "MK BUILDERS"}
              </h1>
            </div>
            <div className="text-right text-xs font-mono">
              <p className="text-slate-700 font-semibold">Date: {generatedDate || "Official Record"}</p>
            </div>
          </div>

          {/* Standard Entity Info Card Box */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3 mt-3 text-xs font-mono">
            {isVendorView ? (
              <>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Vendor Name:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentVendorObj?.name || "All Vendors (Combined Credit)"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Supply Category:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentVendorObj?.tradeCategory || "Material Supplier"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Site / Project:</span>
                  <span className="font-semibold text-slate-800 text-sm">
                    {selectedSiteId === "ALL" ? "All Sites Consolidated" : currentSiteObj?.name || "Selected Site"}
                  </span>
                </div>
              </>
            ) : isWorkerView ? (
              <>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Worker Name:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentWorkerObj?.name || "All Workers"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Trade / Skill:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentWorkerObj?.trade || "Construction Labor"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Site / Phone:</span>
                  <span className="font-semibold text-slate-800 text-sm">
                    {currentWorkerObj?.phone || (selectedSiteId === "ALL" ? "All Sites" : currentSiteObj?.name || "Assigned Site")}
                  </span>
                </div>
              </>
            ) : activeReport === "SITE_STATEMENT" ? (
              <>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Project Name:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentSiteObj?.name || "All Sites (Consolidated Statement)"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Client Name:</span>
                  <span className="font-bold text-slate-950 text-sm">{currentSiteObj?.clientName || "All Clients"}</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Location:</span>
                  <span className="font-semibold text-slate-800 text-sm">{currentSiteObj?.location || "Consolidated Ledger"}</span>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Account Book:</span>
                  <span className="font-bold text-slate-950 text-sm">
                    {activeReport === "CASH_BOOK" ? "Master Treasury Cash Flow" : "Categorical Cost Center Expenditure"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Accounting Division:</span>
                  <span className="font-bold text-slate-950 text-sm">Corporate Cash Reconciliation</span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase font-bold block">Verified Currency:</span>
                  <span className="font-semibold text-slate-800 text-sm">INR (Indian Rupee ₹)</span>
                </div>
              </>
            )}
          </div>

          {/* 3 Metric Summary Cards Side-by-Side */}
          <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-slate-200 text-center font-mono">
            {isVendorView ? (
              <>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Billed</span>
                  <span className="font-bold text-slate-900 text-sm">{formatCurrency(summaryTotals.totalCredit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Paid</span>
                  <span className="font-bold text-emerald-700 text-sm">{formatCurrency(summaryTotals.totalDebit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Balance Owed</span>
                  <span className={`font-bold text-sm ${summaryTotals.netBalance > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                    {formatCurrency(summaryTotals.netBalance)}
                  </span>
                </div>
              </>
            ) : isWorkerView ? (
              <>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Earned</span>
                  <span className="font-bold text-slate-900 text-sm">{formatCurrency(summaryTotals.totalCredit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Disbursed</span>
                  <span className="font-bold text-emerald-700 text-sm">{formatCurrency(summaryTotals.totalDebit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Unpaid Balance</span>
                  <span className={`font-bold text-sm ${summaryTotals.netBalance > 0 ? "text-orange-700" : "text-emerald-700"}`}>
                    {formatCurrency(summaryTotals.netBalance)}
                  </span>
                </div>
              </>
            ) : activeReport === "SITE_STATEMENT" ? (
              <>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Debit (-)</span>
                  <span className="font-bold text-rose-700 text-sm">{formatCurrency(summaryTotals.totalDebit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Credit (+)</span>
                  <span className="font-bold text-emerald-700 text-sm">{formatCurrency(summaryTotals.totalCredit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Net Margin</span>
                  <span className={`font-bold text-sm ${summaryTotals.netBalance >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                    {formatCurrency(summaryTotals.netBalance)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Cash Inflows</span>
                  <span className="font-bold text-emerald-700 text-sm">+{formatCurrency(summaryTotals.totalCredit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Total Cash Outflows</span>
                  <span className="font-bold text-rose-700 text-sm">-{formatCurrency(summaryTotals.totalDebit)}</span>
                </div>
                <div className="bg-white rounded p-2 border border-slate-200">
                  <span className="text-[10px] text-slate-500 uppercase font-bold block">Net Cash In Hand</span>
                  <span className="font-black text-slate-900 text-sm">
                    {role === "OWNER" ? formatCurrency(summaryTotals.netBalance) : "••••••"}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Subheader with Record Count & Date Period */}
        <div className="flex items-center justify-between py-1 font-mono text-xs font-bold text-slate-800">
          <span>
            {isVendorView
              ? `Statement of Account Ledger (${activeDataset.length} Records • ${billsCount} Bills, ${paymentsCount} Payments)`
              : isWorkerView
              ? `Worker Daily Wage Register & Payroll Sheet (${activeDataset.length} Records)`
              : activeReport === "SITE_STATEMENT"
              ? `Consolidated Site Billing Statement (${activeDataset.length} Records)`
              : `Treasury Cash Flow Register (${activeDataset.length} Records)`}
          </span>
          <span className="text-[11px] text-slate-600 font-normal">
            Period: {startDate ? formatDate(startDate) : "Start"} to {endDate ? formatDate(endDate) : "Latest"}
          </span>
        </div>

        {/* ── 1 Single Unified Table: Unpaginated Print Table (All Records) ── */}
        <table className="w-full text-left text-xs border border-slate-300">
          <thead className="bg-slate-100 text-[10px] uppercase font-mono text-slate-900 border-b-2 border-slate-400">
            {isVendorView ? (
              <tr>
                <th className="py-2.5 px-3 font-bold">Date</th>
                <th className="py-2.5 px-3 font-bold">Site Project / Particulars</th>
                <th className="py-2.5 px-3 font-bold">Client / Payment Mode</th>
                <th className="py-2.5 px-3 font-bold">Voucher / Ref #</th>
                <th className="py-2.5 px-3 text-right font-bold">Bill Amount (+)</th>
                <th className="py-2.5 px-3 text-right font-bold">Paid Amount (-)</th>
                <th className="py-2.5 px-3 text-right font-bold">Balance (₹)</th>
              </tr>
            ) : isWorkerView ? (
              <tr>
                <th className="py-2.5 px-3 font-bold">Date</th>
                <th className="py-2.5 px-3 font-bold">Worker Name</th>
                <th className="py-2.5 px-3 font-bold">Trade / Skill</th>
                <th className="py-2.5 px-3 font-bold">Site / Ref</th>
                <th className="py-2.5 px-3 text-right font-bold">Wage Earned (+)</th>
                <th className="py-2.5 px-3 text-right font-bold">Cash Paid (-)</th>
                <th className="py-2.5 px-3 text-right font-bold">Unpaid Balance (₹)</th>
              </tr>
            ) : activeReport === "SITE_STATEMENT" ? (
              <tr>
                <th className="py-2.5 px-3 font-bold">Date</th>
                <th className="py-2.5 px-3 font-bold">Particulars / Party</th>
                <th className="py-2.5 px-3 font-bold">Voucher / Ref</th>
                <th className="py-2.5 px-3 font-bold">Description</th>
                <th className="py-2.5 px-3 text-right font-bold">Debit / Cost (-)</th>
                <th className="py-2.5 px-3 text-right font-bold">Credit / Inflow (+)</th>
                <th className="py-2.5 px-3 text-right font-bold">Net Margin (₹)</th>
              </tr>
            ) : (
              <tr>
                <th className="py-2.5 px-3 font-bold">Date</th>
                <th className="py-2.5 px-3 font-bold">Category / Account</th>
                <th className="py-2.5 px-3 font-bold">Party / Description</th>
                <th className="py-2.5 px-3 font-bold">Site Reference</th>
                <th className="py-2.5 px-3 font-bold">Voucher / UTR</th>
                <th className="py-2.5 px-3 text-right font-bold">Inflow (+)</th>
                <th className="py-2.5 px-3 text-right font-bold">Outflow (-)</th>
                <th className="py-2.5 px-3 text-right font-bold">Net Cash In Hand (₹)</th>
              </tr>
            )}
          </thead>
          <tbody className="divide-y divide-slate-200">
            {activeDataset.length === 0 ? (
              <tr>
                <td colSpan={isVendorView || isWorkerView || activeReport === "SITE_STATEMENT" ? 7 : 8} className="py-6 text-center text-slate-400 italic">
                  No transactions recorded for the selected period.
                </td>
              </tr>
            ) : (
              <>
                {activeDataset.map((item: any) => {
                if (isVendorView) {
                  const isPayment = item.type === "PAYMENT_SETTLEMENT" || item.type === "PAYMENT" || (item.paidAmount || 0) > 0;
                  return (
                    <tr
                      key={item.id}
                      className={`break-inside-avoid border-b border-slate-200 ${
                        isPayment ? "bg-emerald-50/30 text-emerald-950" : "text-slate-900"
                      }`}
                    >
                      <td className="py-2 px-3 font-mono whitespace-nowrap text-xs">
                        {formatDate(item.date)}
                      </td>
                      <td className="py-2 px-3 font-bold">
                        {item.siteName || item.site || item.party}
                        {item.notes && (
                          <span className="block font-normal text-[10px] text-slate-500 truncate max-w-xs">
                            {item.notes}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-slate-700">
                        {item.clientOrMode || item.clientName || (isPayment ? `Paid via ${item.paymentMode || "CASH"}` : "Client: Client")}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold whitespace-nowrap text-slate-800">
                        {item.voucher ? `#${item.voucher}` : item.voucherNo ? `#${item.voucherNo}` : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-slate-900">
                        {(item.billAmount || item.billedCredit || 0) > 0
                          ? formatCurrency(item.billAmount || item.billedCredit)
                          : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-emerald-700">
                        {(item.paidAmount || item.paidDebit || 0) > 0
                          ? formatCurrency(item.paidAmount || item.paidDebit)
                          : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-black text-xs text-rose-700">
                        {formatCurrency(item.balance)}
                      </td>
                    </tr>
                  );
                }

                if (isWorkerView) {
                  return (
                    <tr key={item.id} className="break-inside-avoid border-b border-slate-200 text-slate-900">
                      <td className="py-2 px-3 font-mono whitespace-nowrap text-xs">
                        {formatDate(item.date)}
                      </td>
                      <td className="py-2 px-3 font-bold">{item.workerName || item.party}</td>
                      <td className="py-2 px-3 text-slate-700">{item.trade || "Labor"}</td>
                      <td className="py-2 px-3 text-slate-700">{item.siteName || item.voucher || "—"}</td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-orange-700">
                        {(item.earnedAmount || item.earnedCredit || 0) > 0
                          ? formatCurrency(item.earnedAmount || item.earnedCredit)
                          : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-emerald-700">
                        {(item.paidAmount || item.paidDebit || 0) > 0
                          ? formatCurrency(item.paidAmount || item.paidDebit)
                          : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-black text-xs text-slate-900">
                        {formatCurrency(item.balance)}
                      </td>
                    </tr>
                  );
                }

                if (activeReport === "SITE_STATEMENT") {
                  return (
                    <tr key={item.id} className="break-inside-avoid border-b border-slate-200 text-slate-900">
                      <td className="py-2 px-3 font-mono whitespace-nowrap text-xs">
                        {formatDate(item.date)}
                      </td>
                      <td className="py-2 px-3 font-bold">{item.party}</td>
                      <td className="py-2 px-3 font-mono text-xs text-slate-700">
                        {item.voucher ? `#${item.voucher}` : "—"}
                      </td>
                      <td className="py-2 px-3 text-slate-600 text-xs">{item.notes || "—"}</td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-rose-700">
                        {item.debit > 0 ? formatCurrency(item.debit) : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-emerald-700">
                        {item.credit > 0 ? formatCurrency(item.credit) : "—"}
                      </td>
                      <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-black text-xs text-slate-900">
                        {formatCurrency(item.balance)}
                      </td>
                    </tr>
                  );
                }

                // Master Cash Book
                return (
                  <tr key={item.id} className="break-inside-avoid border-b border-slate-200 text-slate-900">
                    <td className="py-2 px-3 font-mono whitespace-nowrap text-xs">
                      {formatDate(item.date)}
                    </td>
                    <td className="py-2 px-3 font-bold">{item.category}</td>
                    <td className="py-2 px-3 text-slate-700">{item.party}</td>
                    <td className="py-2 px-3 text-slate-600">{item.site}</td>
                    <td className="py-2 px-3 font-mono text-xs text-slate-600">{item.voucher}</td>
                    <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-emerald-700">
                      {item.inflow > 0 ? formatCurrency(item.inflow) : "—"}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-bold text-xs text-rose-700">
                      {item.outflow > 0 ? formatCurrency(item.outflow) : "—"}
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap font-mono font-black text-xs text-slate-900">
                      {role === "OWNER" ? formatCurrency(item.netCash) : "••••••"}
                    </td>
                  </tr>
                );
              })}

              {/* ── Table Totals: Printed ONLY at the end of the statement on the LAST PAGE ── */}
              {isVendorView ? (
                <>
                  <tr className="bg-slate-50 font-mono text-xs border-t-2 border-slate-300 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Material Billed:
                    </td>
                    <td className="py-2 px-3 text-right font-black text-slate-900">
                      {formatCurrency(summaryTotals.totalCredit)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                  <tr className="bg-slate-50 font-mono text-xs border-t border-slate-200 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Payments Disbursed:
                    </td>
                    <td />
                    <td className="py-2 px-3 text-right font-black text-emerald-700">
                      {formatCurrency(summaryTotals.totalDebit)}
                    </td>
                    <td />
                  </tr>
                  <tr className="bg-slate-100 font-mono text-xs border-t-2 border-slate-400 break-inside-avoid">
                    <td colSpan={6} className="py-2.5 px-3 text-right font-black text-slate-900 uppercase">
                      Remaining Balance Owed:
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-rose-700 text-sm">
                      {formatCurrency(summaryTotals.netBalance)}
                    </td>
                  </tr>
                </>
              ) : isWorkerView ? (
                <>
                  <tr className="bg-slate-50 font-mono text-xs border-t-2 border-slate-300 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Wage Earned:
                    </td>
                    <td className="py-2 px-3 text-right font-black text-slate-900">
                      {formatCurrency(summaryTotals.totalCredit)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                  <tr className="bg-slate-50 font-mono text-xs border-t border-slate-200 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Wage Disbursed:
                    </td>
                    <td />
                    <td className="py-2 px-3 text-right font-black text-emerald-700">
                      {formatCurrency(summaryTotals.totalDebit)}
                    </td>
                    <td />
                  </tr>
                  <tr className="bg-slate-100 font-mono text-xs border-t-2 border-slate-400 break-inside-avoid">
                    <td colSpan={6} className="py-2.5 px-3 text-right font-black text-slate-900 uppercase">
                      Net Unpaid Balance:
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-orange-700 text-sm">
                      {formatCurrency(summaryTotals.netBalance)}
                    </td>
                  </tr>
                </>
              ) : activeReport === "SITE_STATEMENT" ? (
                <>
                  <tr className="bg-slate-50 font-mono text-xs border-t-2 border-slate-300 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Site Debits / Expenses:
                    </td>
                    <td className="py-2 px-3 text-right font-black text-rose-700">
                      {formatCurrency(summaryTotals.totalDebit)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                  <tr className="bg-slate-50 font-mono text-xs border-t border-slate-200 break-inside-avoid">
                    <td colSpan={4} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Client Credits / Inflows:
                    </td>
                    <td />
                    <td className="py-2 px-3 text-right font-black text-emerald-700">
                      {formatCurrency(summaryTotals.totalCredit)}
                    </td>
                    <td />
                  </tr>
                  <tr className="bg-slate-100 font-mono text-xs border-t-2 border-slate-400 break-inside-avoid">
                    <td colSpan={6} className="py-2.5 px-3 text-right font-black text-slate-900 uppercase">
                      Net Statement Margin:
                    </td>
                    <td className={`py-2.5 px-3 text-right font-black text-sm ${summaryTotals.netBalance >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {formatCurrency(summaryTotals.netBalance)}
                    </td>
                  </tr>
                </>
              ) : (
                <>
                  <tr className="bg-slate-50 font-mono text-xs border-t-2 border-slate-300 break-inside-avoid">
                    <td colSpan={5} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Cash Inflows:
                    </td>
                    <td className="py-2 px-3 text-right font-black text-emerald-700">
                      {formatCurrency(summaryTotals.totalCredit)}
                    </td>
                    <td colSpan={2} />
                  </tr>
                  <tr className="bg-slate-50 font-mono text-xs border-t border-slate-200 break-inside-avoid">
                    <td colSpan={5} className="py-2 px-3 text-right font-bold text-slate-700">
                      Total Cash Outflows:
                    </td>
                    <td />
                    <td className="py-2 px-3 text-right font-black text-rose-700">
                      {formatCurrency(summaryTotals.totalDebit)}
                    </td>
                    <td />
                  </tr>
                  <tr className="bg-slate-100 font-mono text-xs border-t-2 border-slate-400 break-inside-avoid">
                    <td colSpan={7} className="py-2.5 px-3 text-right font-black text-slate-900 uppercase">
                      Net Cash In Hand:
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-slate-900 text-sm">
                      {role === "OWNER" ? formatCurrency(summaryTotals.netBalance) : "••••••"}
                    </td>
                  </tr>
                </>
              )}
            </>
          )}
        </tbody>
      </table>
      </div>
    </div>
  );
}
