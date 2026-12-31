
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Search,
  RefreshCw,
  Wallet,
  TrendingUp,
  TrendingDown,
  Trash2,
  CalendarDays,
  Receipt,
  Filter,
  Pencil,
  X,
  LoaderCircle,
} from "lucide-react";

import {
  getExpenses,
  getIncome,
  getCategories,
  updateExpense,
  updateIncome,
  deleteExpense,
  deleteIncome,
} from "../services/transactions";

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const extractItems = (response, possibleKeys) => {
  let data = response?.data ?? response;

  if (data?.data) {
    data = data.data;
  }

  if (Array.isArray(data)) {
    return data;
  }

  for (const key of possibleKeys) {
    if (Array.isArray(data?.[key])) {
      return data[key];
    }
  }

  return [];
};

function Transactions() {
  const navigate = useNavigate();

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");

  const [deletingId, setDeletingId] = useState(null);

  const [editingTransaction, setEditingTransaction] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [editData, setEditData] = useState({
    title: "",
    amount: "",
    category_id: "",
    date: "",
    description: "",
    payment_method: "",
    income_source: "",
  });

  const fetchTransactions = async () => {
    setLoading(true);
    setError("");

    try {
      const [expenseResponse, incomeResponse] = await Promise.all([
        getExpenses({ skip: 0, limit: 100 }),
        getIncome({ skip: 0, limit: 100 }),
      ]);

      const expenses = extractItems(expenseResponse, [
        "expenses",
        "items",
        "results",
      ]);

      const incomes = extractItems(incomeResponse, [
        "incomes",
        "income",
        "items",
        "results",
      ]);

      const combined = [
        ...expenses.map((item) => ({
          ...item,
          type: "expense",
          transactionDate: item.expense_date || item.date,
        })),
        ...incomes.map((item) => ({
          ...item,
          type: "income",
          transactionDate: item.income_date || item.date,
        })),
      ];

      setTransactions(combined);
    } catch (err) {
      console.error("Transaction loading error:", err);

      if (err.response?.status === 401) {
        localStorage.removeItem("access_token");
        navigate("/login", { replace: true });
        return;
      }

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load transactions. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();

    const fetchCategoryData = async () => {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (err) {
        console.error("Category loading error:", err);
      }
    };

    fetchCategoryData();
  }, []);

  const filteredTransactions = useMemo(() => {
    let result = transactions.filter((item) => {
      const matchesType =
        filterType === "all" || item.type === filterType;

      const matchesSearch =
        (item.title || "")
          .toLowerCase()
          .includes(search.toLowerCase());

      return matchesType && matchesSearch;
    });

    result.sort((a, b) => {
      const dateA = new Date(a.transactionDate || 0).getTime();
      const dateB = new Date(b.transactionDate || 0).getTime();

      return sortOrder === "newest"
        ? dateB - dateA
        : dateA - dateB;
    });

    return result;
  }, [transactions, search, filterType, sortOrder]);

  const totalIncome = transactions
    .filter((item) => item.type === "income")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalExpenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const openEditModal = (item) => {
    setEditingTransaction(item);

    setEditData({
      title: item.title || "",
      amount: item.amount ?? "",
      category_id: item.category_id ?? "",
      date: item.transactionDate || "",
      description: item.description || "",
      payment_method: item.payment_method || "",
      income_source: item.income_source || "",
    });

    setError("");
    setSuccess("");
  };

  const closeEditModal = () => {
    if (savingEdit) return;

    setEditingTransaction(null);
    setError("");
  };

  const handleEditChange = (event) => {
    const { name, value } = event.target;

    setEditData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!editingTransaction) return;

    if (!editData.title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }

    if (!editData.amount || Number(editData.amount) <= 0) {
      setError("Please enter a valid amount.");
      return;
    }

    if (!editData.category_id) {
      setError("Please select a category.");
      return;
    }

    const isIncome = editingTransaction.type === "income";

    const payload = {
      title: editData.title.trim(),
      amount: Number(editData.amount),
      category_id: Number(editData.category_id),
      description: editData.description.trim() || null,

      ...(isIncome
        ? {
            income_date: editData.date,
            income_source: editData.income_source || null,
          }
        : {
            expense_date: editData.date,
            payment_method: editData.payment_method || null,
          }),
    };

    try {
      setSavingEdit(true);
      setError("");

      if (isIncome) {
        await updateIncome(editingTransaction.id, payload);
      } else {
        await updateExpense(editingTransaction.id, payload);
      }

      setEditingTransaction(null);
      setSuccess("Transaction updated successfully.");

      await fetchTransactions();
    } catch (err) {
      console.error("Transaction update error:", err);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(", ")
            : "Unable to update transaction. Please try again."
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(`${item.type}-${item.id}`);

      if (item.type === "expense") {
        await deleteExpense(item.id);
      } else {
        await deleteIncome(item.id);
      }

      setTransactions((previous) =>
        previous.filter(
          (transaction) =>
            !(
              transaction.id === item.id &&
              transaction.type === item.type
            )
        )
      );

      setSuccess("Transaction deleted successfully.");
    } catch (err) {
      console.error("Transaction deletion error:", err);

      window.alert(
        err.response?.data?.detail ||
        "Unable to delete transaction. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const availableCategories = categories.filter(
    (category) =>
      category.category_type === editingTransaction?.type
  );

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-7xl">

        {/* Header */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              onClick={() => navigate("/dashboard")}
              className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft size={18} />
              Back to Dashboard
            </button>

            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Transactions
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              View and manage all your income and expenses.
            </p>
          </div>

          <button
            onClick={() => navigate("/transactions/new")}
            className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus size={18} />
            Add Transaction
          </button>
        </div>

        {/* Summary cards */}

        <section className="mb-7 grid gap-5 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                <Receipt size={22} />
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Total Transactions
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  {transactions.length}
                </h2>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
                <TrendingUp size={22} />
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Total Income
                </p>
                <h2 className="text-xl font-bold text-emerald-600">
                  {money(totalIncome)}
                </h2>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-rose-50 p-3 text-rose-600">
                <TrendingDown size={22} />
              </div>
              <div>
                <p className="text-sm text-slate-500">
                  Total Expenses
                </p>
                <h2 className="text-xl font-bold text-rose-600">
                  {money(totalExpenses)}
                </h2>
              </div>
            </div>
          </div>
        </section>

        {/* Messages */}

        {success && (
          <div className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
            {success}
          </div>
        )}

        {!editingTransaction && error && (
          <div className="mb-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-600">
            {error}
          </div>
        )}

        {/* Filters */}

        <section className="mb-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search transactions by title..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <select
                value={filterType}
                onChange={(event) => setFilterType(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              >
                <option value="all">All Transactions</option>
                <option value="income">Income Only</option>
                <option value="expense">Expenses Only</option>
              </select>

              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>

              <button
                onClick={fetchTransactions}
                disabled={loading}
                title="Refresh transactions"
                className="rounded-xl border border-slate-200 bg-white p-3 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  size={19}
                  className={loading ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Transaction table */}

        <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Transaction History
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {filteredTransactions.length} records found
              </p>
            </div>

            <Filter size={20} className="text-slate-400" />
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <RefreshCw size={22} className="animate-spin" />
              Loading transactions...
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="py-16 text-center">
              <Wallet
                size={42}
                className="mx-auto text-slate-300"
              />
              <h3 className="mt-4 font-semibold text-slate-800">
                No transactions found
              </h3>
              <p className="mt-2 text-sm text-slate-500">
                Try changing your search or filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left">
                <thead className="bg-slate-50">
                  <tr className="text-xs uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-4 font-semibold">
                      Transaction
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Type
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Date
                    </th>
                    <th className="px-5 py-4 text-right font-semibold">
                      Amount
                    </th>
                    <th className="px-5 py-4 text-center font-semibold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {filteredTransactions.map((item) => {
                    const isIncome = item.type === "income";
                    const itemKey = `${item.type}-${item.id}`;

                    return (
                      <tr
                        key={itemKey}
                        className="border-b border-slate-50 transition last:border-0 hover:bg-slate-50/70"
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`rounded-xl p-2.5 ${
                                isIncome
                                  ? "bg-emerald-50 text-emerald-600"
                                  : "bg-rose-50 text-rose-600"
                              }`}
                            >
                              {isIncome ? (
                                <TrendingUp size={19} />
                              ) : (
                                <TrendingDown size={19} />
                              )}
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-slate-800">
                                {item.title}
                              </p>
                              <p className="mt-1 text-xs text-slate-400">
                                {item.description || "No description"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              isIncome
                                ? "bg-emerald-50 text-emerald-600"
                                : "bg-rose-50 text-rose-600"
                            }`}
                          >
                            {isIncome ? "Income" : "Expense"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          <span className="flex items-center gap-2">
                            <CalendarDays size={15} />
                            {formatDate(item.transactionDate)}
                          </span>
                        </td>

                        <td
                          className={`px-5 py-4 text-right text-sm font-bold ${
                            isIncome
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {money(item.amount)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEditModal(item)}
                              title="Edit transaction"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              onClick={() => handleDelete(item)}
                              disabled={deletingId === itemKey}
                              title="Delete transaction"
                              className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="py-8 text-center text-xs text-slate-400">
          © 2026 FinTrack. Smart money management made simple.
        </footer>
      </div>

      {/* EDIT MODAL */}

      {editingTransaction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
          <div className="my-6 w-full max-w-2xl rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Edit Transaction
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Update your transaction details.
                </p>
              </div>

              <button
                onClick={closeEditModal}
                disabled={savingEdit}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-5 p-6">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Transaction Title *
                </label>

                <input
                  name="title"
                  value={editData.title}
                  onChange={handleEditChange}
                  className={inputClass}
                  minLength={2}
                  maxLength={150}
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Amount (₹) *
                </label>

                <input
                  type="number"
                  name="amount"
                  value={editData.amount}
                  onChange={handleEditChange}
                  className={inputClass}
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Category *
                  </label>

                  <select
                    name="category_id"
                    value={editData.category_id}
                    onChange={handleEditChange}
                    className={inputClass}
                    required
                  >
                    <option value="">Select category</option>

                    {availableCategories.map((category) => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Date *
                  </label>

                  <input
                    type="date"
                    name="date"
                    value={editData.date}
                    onChange={handleEditChange}
                    className={inputClass}
                    required
                  />
                </div>
              </div>

              {editingTransaction.type === "expense" ? (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Payment Method
                  </label>

                  <select
                    name="payment_method"
                    value={editData.payment_method}
                    onChange={handleEditChange}
                    className={inputClass}
                  >
                    <option value="">Select payment method</option>
                    <option value="Cash">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Net Banking">Net Banking</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Income Source
                  </label>

                  <input
                    name="income_source"
                    value={editData.income_source}
                    onChange={handleEditChange}
                    className={inputClass}
                    maxLength={100}
                  />
                </div>
              )}

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Description
                </label>

                <textarea
                  name="description"
                  value={editData.description}
                  onChange={handleEditChange}
                  rows={3}
                  className={inputClass}
                />
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-600">
                  {error}
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={savingEdit}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingEdit}
                  className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingEdit ? (
                    <>
                      <LoaderCircle size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Transactions;

