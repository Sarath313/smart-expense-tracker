
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Wallet,
  TrendingUp,
  TrendingDown,
  LoaderCircle,
} from "lucide-react";

import {
  getCategories,
  createExpense,
  createIncome,
} from "../services/transactions";

function AddTransaction() {
  const navigate = useNavigate();

  const [type, setType] = useState("expense");
  const [categories, setCategories] = useState([]);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    description: "",
    date: new Date().toLocaleDateString("en-CA"),
    category_id: "",
    payment_method: "",
    income_source: "",
  });

  // Fetch categories from backend
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoadingCategories(true);
        setError("");

        const data = await getCategories();

        console.log("Categories received from API:", data);

        if (!Array.isArray(data)) {
          throw new Error("Invalid categories response from server.");
        }

        setCategories(data);
      } catch (err) {
        console.error("Category loading error:", err);

        setError(
          err.response?.data?.detail ||
          err.message ||
          "Unable to load categories. Please try again."
        );
      } finally {
        setLoadingCategories(false);
      }
    };

    fetchCategories();
  }, []);

  // Filter categories based on transaction type
  const filteredCategories = categories.filter(
    (category) => category.category_type === type
  );

  // Handle expense/income switching
  const handleTypeChange = (newType) => {
    setType(newType);

    setFormData((previous) => ({
      ...previous,
      category_id: "",
      payment_method: "",
      income_source: "",
    }));

    setError("");
    setSuccess("");
  };

  // Handle input changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Submit transaction
  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!formData.title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }

    if (Number(formData.amount) <= 0 || !formData.amount) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    if (!formData.category_id) {
      setError("Please select a category.");
      return;
    }

    const payload = {
      title: formData.title.trim(),
      amount: Number(formData.amount),
      description: formData.description.trim() || null,
      category_id: Number(formData.category_id),

      ...(type === "expense"
        ? {
            expense_date: formData.date,
            payment_method: formData.payment_method || null,
          }
        : {
            income_date: formData.date,
            income_source: formData.income_source || null,
          }),
    };

    try {
      setSubmitting(true);

      console.log("Submitting transaction:", payload);

      if (type === "expense") {
        await createExpense(payload);
      } else {
        await createIncome(payload);
      }

      setSuccess(
        `${type === "expense" ? "Expense" : "Income"} added successfully!`
      );

      setFormData({
        title: "",
        amount: "",
        description: "",
        date: new Date().toLocaleDateString("en-CA"),
        category_id: "",
        payment_method: "",
        income_source: "",
      });

      setTimeout(() => {
        navigate("/dashboard", {
          state: { refresh: true },
        });
      }, 1200);
    } catch (err) {
      console.error("Transaction submission error:", err);

      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail.map((item) => item.msg).join(", ")
            : "Unable to save transaction. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-3xl">

        {/* Back button */}

        <button
          onClick={() => navigate("/dashboard")}
          className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </button>

        {/* Page heading */}

        <div className="mb-7">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
            <Wallet size={24} />
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Add Transaction
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Record your income and expenses to keep your finances organized.
          </p>
        </div>

        {/* Main form */}

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">

          {/* Transaction type */}

          <div className="mb-7 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-4 text-sm font-semibold transition ${
                type === "expense"
                  ? "border-rose-500 bg-rose-50 text-rose-600"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              <TrendingDown size={19} />
              Expense
            </button>

            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-4 text-sm font-semibold transition ${
                type === "income"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-600"
                  : "border-slate-200 text-slate-500 hover:bg-slate-50"
              }`}
            >
              <TrendingUp size={19} />
              Income
            </button>
          </div>

          {/* Error message */}

          {error && (
            <div className="mb-5 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-600">
              {error}
            </div>
          )}

          {/* Success message */}

          {success && (
            <div className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-600">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* Transaction title */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Transaction Title *
              </label>

              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="e.g. Grocery shopping"
                className={inputClass}
                minLength={2}
                maxLength={150}
                required
              />
            </div>

            {/* Amount */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Amount (₹) *
              </label>

              <input
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                className={inputClass}
                min="0.01"
                step="0.01"
                required
              />
            </div>

            {/* Category and date */}

            <div className="grid gap-5 sm:grid-cols-2">

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Category *
                </label>

                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleChange}
                  className={inputClass}
                  disabled={loadingCategories}
                  required
                >
                  <option value="">
                    {loadingCategories
                      ? "Loading categories..."
                      : "Select category"}
                  </option>

                  {filteredCategories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>

                {!loadingCategories &&
                  !error &&
                  filteredCategories.length === 0 && (
                    <p className="mt-2 text-xs text-amber-600">
                      No categories available for this transaction type.
                    </p>
                  )}
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Date *
                </label>

                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className={inputClass}
                  required
                />
              </div>

            </div>

            {/* Payment method / Income source */}

            {type === "expense" ? (
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Payment Method
                </label>

                <select
                  name="payment_method"
                  value={formData.payment_method}
                  onChange={handleChange}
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
                  type="text"
                  name="income_source"
                  value={formData.income_source}
                  onChange={handleChange}
                  placeholder="e.g. Salary, Freelance"
                  className={inputClass}
                  maxLength={100}
                />
              </div>
            )}

            {/* Description */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Add any additional details..."
                rows={3}
                className={inputClass}
              />
            </div>

            {/* Submit */}

            <button
              type="submit"
              disabled={submitting || loadingCategories}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Saving Transaction...
                </>
              ) : (
                `Save ${type === "expense" ? "Expense" : "Income"}`
              )}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
}

export default AddTransaction;

