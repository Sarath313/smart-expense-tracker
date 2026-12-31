
import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import {
  LayoutDashboard,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ChartNoAxesCombined,
  Settings,
  LogOut,
  Bell,
  Search,
  Plus,
  MoreHorizontal,
  CalendarDays,
  CreditCard,
  RefreshCw,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  getDashboardSummary,
  getMonthlyTrends,
  getExpenseBreakdown,
  getRecentTransactions,
  getCurrentUser,
} from "../services/dashboard";

const COLORS = [
  "#6366f1",
  "#06b6d4",
  "#f59e0b",
  "#10b981",
  "#f472b6",
  "#8b5cf6",
];

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const compactMoney = (amount) => {
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`;
  }

  if (amount >= 1000) {
    return `₹${(amount / 1000).toFixed(0)}k`;
  }

  return `₹${amount}`;
};

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getTransactionIcon = (title, type) => {
  const name = (title || "").toLowerCase();

  if (
    name.includes("food") ||
    name.includes("lunch") ||
    name.includes("dinner")
  ) {
    return Utensils;
  }

  if (
    name.includes("cab") ||
    name.includes("travel") ||
    name.includes("transport")
  ) {
    return Car;
  }

  if (name.includes("shopping")) {
    return ShoppingBag;
  }

  return type === "income" ? Wallet : Receipt;
};

function StatCard({
  title,
  amount,
  icon: Icon,
  color,
  subtitle,
  isPercentage = false,
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={22} />
        </div>

        <MoreHorizontal size={21} className="text-slate-400" />
      </div>

      <p className="mt-5 text-sm font-medium text-slate-500">
        {title}
      </p>

      <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        {isPercentage ? `${amount.toFixed(1)}%` : money(amount)}
      </h2>

      <p className="mt-3 text-xs text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [summary, setSummary] = useState(null);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [user, setUser] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        summaryData,
        trendsData,
        breakdownData,
        transactionsData,
        userData,
      ] = await Promise.all([
        getDashboardSummary(),
        getMonthlyTrends(6),
        getExpenseBreakdown(),
        getRecentTransactions(10),
        getCurrentUser(),
      ]);

      setSummary(summaryData);

      setMonthlyTrends(
        trendsData?.monthly_trends || []
      );

      setExpenseBreakdown(
        (breakdownData?.expense_breakdown || []).map(
          (item, index) => ({
            name: item.category_name,
            value: Number(item.total_amount),
            color: COLORS[index % COLORS.length],
          })
        )
      );

      setTransactions(
        transactionsData?.recent_transactions || []
      );

      setUser(userData);
    } catch (err) {
      console.error("Dashboard loading error:", err);

      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  useEffect(() => {
    if (location.state?.refresh) {
      fetchDashboardData();

      navigate("/dashboard", {
        replace: true,
        state: {},
      });
    }
  }, [location.state?.refresh]);

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    navigate("/login", { replace: true });
  };

  const totalIncome = Number(summary?.total_income || 0);
  const totalExpenses = Number(summary?.total_expenses || 0);
  const balance = Number(summary?.balance || 0);

  const savingsRate =
    totalIncome > 0
      ? (balance / totalIncome) * 100
      : 0;

  const chartData = monthlyTrends.map((item) => ({
    ...item,
    month: new Date(
      Number(item.year),
      Number(item.month) - 1,
      1
    ).toLocaleDateString("en-IN", {
      month: "short",
    }),
    income: Number(item.income || 0),
    expenses: Number(item.expenses || 0),
  }));

  const categoryTotal = expenseBreakdown.reduce(
    (total, item) => total + item.value,
    0
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc]">
        <div className="text-center">
          <RefreshCw
            size={36}
            className="mx-auto animate-spin text-indigo-600"
          />

          <p className="mt-4 font-medium text-slate-600">
            Loading your financial dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-5">
        <div className="max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <Wallet size={40} className="mx-auto text-indigo-600" />

          <h2 className="mt-4 text-xl font-bold text-slate-900">
            Dashboard unavailable
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {error}
          </p>

          <button
            onClick={fetchDashboardData}
            className="mt-6 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] md:flex">

      {/* SIDEBAR */}

      <aside className="flex w-full flex-col bg-[#111827] text-white md:fixed md:inset-y-0 md:w-64">

        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500">
            <Wallet size={23} />
          </div>

          <div>
            <h1 className="text-lg font-bold">FinTrack</h1>
            <p className="text-xs text-slate-400">
              Smart Expense Tracker
            </p>
          </div>
        </div>

        <div className="px-4 py-6">

          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Main Menu
          </p>

          <nav className="space-y-2">

            <button
              onClick={() => navigate("/dashboard")}
              className="flex w-full items-center gap-3 rounded-xl bg-indigo-600 px-4 py-3 text-left text-sm font-semibold text-white"
            >
              <LayoutDashboard size={19} />
              Dashboard
            </button>

            <button
              onClick={() => navigate("/transactions")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ArrowDownLeft size={19} />
              Expenses / Income
            </button>

            <button
              onClick={() => navigate("/analytics")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <ChartNoAxesCombined size={19} />
              Analytics
            </button>

          </nav>

          <p className="mb-3 mt-9 px-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Preferences
          </p>

          <nav>
            <button
              onClick={() => navigate("/settings")}
              className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <Settings size={19} />
              Settings
            </button>
          </nav>

        </div>

        <div className="mt-auto border-t border-white/10 p-4">

          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3">

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500 font-bold">
              {(user?.full_name || "U").charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {user?.full_name || "My Account"}
              </p>

              <p className="truncate text-xs text-slate-400">
                {user?.email || "Personal Finance"}
              </p>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="text-slate-400 transition hover:text-white"
            >
              <LogOut size={18} />
            </button>

          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}

      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 md:ml-64">

        {/* HEADER */}

        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">

          <div>
            <p className="text-sm text-slate-500">
              Welcome back, {user?.full_name?.split(" ")[0] || "there"} 👋
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Financial Overview
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Here's what's happening with your money.
            </p>
          </div>

          <div className="flex items-center gap-3">

            <button
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
              title="Search"
            >
              <Search size={19} />
            </button>

            <button
              className="relative rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
              title="Notifications"
            >
              <Bell size={19} />
            </button>

            <button
              onClick={fetchDashboardData}
              className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 hover:bg-slate-50"
              title="Refresh dashboard"
            >
              <RefreshCw size={19} />
            </button>

            <button
              onClick={() => navigate("/transactions/new")}
              className="hidden items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700 sm:flex"
            >
              <Plus size={18} />
              Add Transaction
            </button>

          </div>

        </header>

        <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
          <CalendarDays size={17} />
          <span>Your overall financial summary</span>
        </div>

        {/* SUMMARY CARDS */}

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            title="Total Balance"
            amount={balance}
            icon={Wallet}
            color="bg-indigo-50 text-indigo-600"
            subtitle={`${summary?.total_transactions || 0} total transactions`}
          />

          <StatCard
            title="Total Income"
            amount={totalIncome}
            icon={ArrowDownLeft}
            color="bg-emerald-50 text-emerald-600"
            subtitle={`${summary?.total_income_count || 0} income records`}
          />

          <StatCard
            title="Total Expenses"
            amount={totalExpenses}
            icon={ArrowUpRight}
            color="bg-rose-50 text-rose-600"
            subtitle={`${summary?.total_expense_count || 0} expense records`}
          />

          <StatCard
            title="Savings Rate"
            amount={savingsRate}
            icon={CreditCard}
            color="bg-amber-50 text-amber-600"
            isPercentage
            subtitle="Based on income minus expenses"
          />

        </section>

        {/* CHARTS */}

        <section
          id="analytics"
          className="mt-7 grid gap-6 xl:grid-cols-3"
        >

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm xl:col-span-2">

            <div className="flex flex-wrap items-center justify-between gap-3">

              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Cash Flow
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Income vs expenses over time
                </p>
              </div>

              <span className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600">
                Last 6 months
              </span>

            </div>

            <div className="mt-7 h-72 w-full">

              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">

                  <AreaChart data={chartData}>

                    <defs>
                      <linearGradient
                        id="incomeFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>

                      <linearGradient
                        id="expenseFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#edf0f5"
                    />

                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />

                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                      tickFormatter={compactMoney}
                    />

                    <Tooltip
                      formatter={(value) => money(value)}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="income"
                      name="Income"
                      stroke="#10b981"
                      strokeWidth={3}
                      fill="url(#incomeFill)"
                    />

                    <Area
                      type="monotone"
                      dataKey="expenses"
                      name="Expenses"
                      stroke="#6366f1"
                      strokeWidth={3}
                      fill="url(#expenseFill)"
                    />

                  </AreaChart>

                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No monthly data available yet.
                </div>
              )}

            </div>

            <div className="mt-2 flex gap-6 text-xs text-slate-500">

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Income
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                Expenses
              </span>

            </div>

          </div>

          {/* EXPENSE BREAKDOWN */}

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">

            <h2 className="text-lg font-bold text-slate-900">
              Expense Breakdown
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Spending by category
            </p>

            <div className="relative mt-4 h-52">

              {expenseBreakdown.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height="100%">

                    <PieChart>

                      <Pie
                        data={expenseBreakdown}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={60}
                        outerRadius={85}
                        paddingAngle={4}
                        stroke="none"
                      >

                        {expenseBreakdown.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                          />
                        ))}

                      </Pie>

                      <Tooltip formatter={(value) => money(value)} />

                    </PieChart>

                  </ResponsiveContainer>

                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-slate-500">
                      Total
                    </span>

                    <span className="text-lg font-bold text-slate-900">
                      {money(categoryTotal)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No expense categories available.
                </div>
              )}

            </div>

            <div className="mt-3 space-y-3">

              {expenseBreakdown.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >

                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />

                    <span className="text-slate-600">
                      {item.name}
                    </span>
                  </div>

                  <span className="font-semibold text-slate-800">
                    {money(item.value)}
                  </span>

                </div>
              ))}

            </div>

          </div>

        </section>

        {/* RECENT TRANSACTIONS */}

        <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recent Transactions
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Your latest financial activity
              </p>
            </div>

            <button
              onClick={() => navigate("/transactions")}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all transactions
            </button>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full min-w-[600px] text-left">

              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                  <th className="pb-4 font-semibold">Transaction</th>
                  <th className="pb-4 font-semibold">Type</th>
                  <th className="pb-4 font-semibold">Date</th>
                  <th className="pb-4 text-right font-semibold">Amount</th>
                </tr>
              </thead>

              <tbody>

                {transactions.length > 0 ? (
                  transactions.map((item) => {
                    const Icon = getTransactionIcon(
                      item.title,
                      item.type
                    );

                    const isIncome = item.type === "income";

                    return (
                      <tr
                        key={`${item.type}-${item.id}`}
                        className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70"
                      >

                        <td className="py-4">

                          <div className="flex items-center gap-3">

                            <div
                              className={`rounded-xl p-2.5 ${
                                isIncome
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-orange-50 text-orange-600"
                              }`}
                            >
                              <Icon size={18} />
                            </div>

                            <span className="text-sm font-semibold text-slate-800">
                              {item.title}
                            </span>

                          </div>

                        </td>

                        <td className="py-4 text-sm capitalize text-slate-500">
                          {item.type}
                        </td>

                        <td className="py-4 text-sm text-slate-500">
                          {formatDate(item.date)}
                        </td>

                        <td
                          className={`py-4 text-right text-sm font-bold ${
                            isIncome
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {money(item.amount)}
                        </td>

                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan="4"
                      className="py-10 text-center text-sm text-slate-400"
                    >
                      No transactions found. Add your first transaction to get started.
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

        </section>

        <footer className="py-8 text-center text-xs text-slate-400">
          © 2026 FinTrack. Smart money management made simple.
        </footer>

      </main>

    </div>
  );
}

export default Dashboard;



