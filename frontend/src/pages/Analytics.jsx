
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  RefreshCw,
  CalendarDays,
  ChartNoAxesCombined,
  Activity,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import {
  getDashboardSummary,
  getMonthlyTrends,
  getExpenseBreakdown,
} from "../services/dashboard";

const COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#06b6d4",
  "#ec4899",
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

function Analytics() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [expenseBreakdown, setExpenseBreakdown] = useState([]);

  const [period, setPeriod] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        summaryData,
        trendsData,
        breakdownData,
      ] = await Promise.all([
        getDashboardSummary(),
        getMonthlyTrends(period),
        getExpenseBreakdown(),
      ]);

      setSummary(summaryData);

      setMonthlyTrends(
        trendsData?.monthly_trends || []
      );

      setExpenseBreakdown(
        (breakdownData?.expense_breakdown || []).map(
          (item, index) => ({
            name: item.category_name,
            value: Number(item.total_amount || 0),
            color: COLORS[index % COLORS.length],
          })
        )
      );
    } catch (err) {
      console.error("Analytics loading error:", err);

      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [period]);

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
      year: "2-digit",
    }),
    income: Number(item.income || 0),
    expenses: Number(item.expenses || 0),
    balance: Number(item.balance || 0),
  }));

  const categoryTotal = expenseBreakdown.reduce(
    (sum, item) => sum + item.value,
    0
  );

  const highestCategory =
    expenseBreakdown.length > 0
      ? [...expenseBreakdown].sort(
          (a, b) => b.value - a.value
        )[0]
      : null;

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <RefreshCw
            size={35}
            className="mx-auto animate-spin text-indigo-600"
          />
          <p className="mt-4 text-sm text-slate-500">
            Analysing your financial data...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <Activity size={36} className="mx-auto text-indigo-600" />
          <h2 className="mt-4 text-xl font-bold">
            Analytics unavailable
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {error}
          </p>
          <button
            onClick={fetchAnalytics}
            className="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc] px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-100 p-3 text-indigo-600">
                <ChartNoAxesCombined size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  Financial Analytics
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Understand your spending and financial performance.
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchAnalytics}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>
        </div>

        {/* Summary */}

        <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600 inline-block">
              <Wallet size={22} />
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Net Balance
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {money(balance)}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 inline-block">
              <TrendingUp size={22} />
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Total Income
            </p>
            <h2 className="mt-2 text-2xl font-bold text-emerald-600">
              {money(totalIncome)}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="rounded-xl bg-rose-50 p-3 text-rose-600 inline-block">
              <TrendingDown size={22} />
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Total Expenses
            </p>
            <h2 className="mt-2 text-2xl font-bold text-rose-600">
              {money(totalExpenses)}
            </h2>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="rounded-xl bg-amber-50 p-3 text-amber-600 inline-block">
              <PiggyBank size={22} />
            </div>
            <p className="mt-4 text-sm text-slate-500">
              Savings Rate
            </p>
            <h2 className="mt-2 text-2xl font-bold text-slate-900">
              {savingsRate.toFixed(1)}%
            </h2>
          </div>

        </section>

        {/* Monthly Cash Flow */}

        <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Monthly Cash Flow
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Compare your income and expenses.
              </p>
            </div>

            <select
              value={period}
              onChange={(event) => setPeriod(Number(event.target.value))}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value={3}>Last 3 months</option>
              <option value={6}>Last 6 months</option>
              <option value={12}>Last 12 months</option>
            </select>
          </div>

          <div className="mt-7 h-80">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="analyticsIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>

                    <linearGradient id="analyticsExpenses" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />

                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={compactMoney}
                    tick={{ fill: "#94a3b8", fontSize: 12 }}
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
                    fill="url(#analyticsIncome)"
                  />

                  <Area
                    type="monotone"
                    dataKey="expenses"
                    name="Expenses"
                    stroke="#6366f1"
                    strokeWidth={3}
                    fill="url(#analyticsExpenses)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No monthly data available.
              </div>
            )}
          </div>
        </section>

        {/* Category and Balance Charts */}

        <section className="mt-7 grid gap-6 xl:grid-cols-2">

          {/* Category breakdown */}

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Expense by Category
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Understand where your money goes.
            </p>

            {expenseBreakdown.length > 0 ? (
              <>
                <div className="mt-5 h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={expenseBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={95}
                        paddingAngle={4}
                        stroke="none"
                      >
                        {expenseBreakdown.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                          />
                        ))}
                      </Pie>

                      <Tooltip formatter={(value) => money(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-3">
                  {expenseBreakdown.map((item) => {
                    const percentage =
                      categoryTotal > 0
                        ? (item.value / categoryTotal) * 100
                        : 0;

                    return (
                      <div key={item.name}>
                        <div className="mb-2 flex justify-between text-sm">
                          <span className="font-medium text-slate-700">
                            {item.name}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {money(item.value)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${percentage}%`,
                              backgroundColor: item.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="flex h-64 items-center justify-center text-sm text-slate-400">
                No expense category data available.
              </div>
            )}
          </div>

          {/* Monthly balance */}

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">
              Monthly Net Balance
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Income remaining after monthly expenses.
            </p>

            <div className="mt-6 h-72">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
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
                      tickFormatter={compactMoney}
                      tick={{ fill: "#94a3b8", fontSize: 12 }}
                    />

                    <Tooltip
                      formatter={(value) => money(value)}
                      contentStyle={{
                        borderRadius: 12,
                        border: "1px solid #e2e8f0",
                      }}
                    />

                    <Bar
                      dataKey="balance"
                      name="Net Balance"
                      fill="#6366f1"
                      radius={[7, 7, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  No monthly balance data available.
                </div>
              )}
            </div>
          </div>

        </section>

        {/* Financial Insights */}

        <section className="mt-7 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <Activity size={22} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Financial Insights
              </h2>
              <p className="text-sm text-slate-500">
                Highlights based on your current transaction data.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Savings Performance
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {savingsRate.toFixed(1)}%
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Of recorded income remains after expenses.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Highest Spending Category
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {highestCategory?.name || "Not available"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {highestCategory
                  ? money(highestCategory.value)
                  : "Add expenses to see category insights."}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">
                Income vs Expenses
              </p>

              <p className="mt-2 text-lg font-bold text-slate-900">
                {money(totalIncome - totalExpenses)}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Current overall net financial balance.
              </p>
            </div>

          </div>
        </section>

        <footer className="py-8 text-center text-xs text-slate-400">
          © 2026 FinTrack. Smart money management made simple.
        </footer>

      </div>
    </div>
  );
}

export default Analytics;
