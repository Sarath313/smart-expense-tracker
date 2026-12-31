
import api from "./api";

// Fetch overall financial summary
export const getDashboardSummary = async () => {
  const response = await api.get("/dashboard/summary");
  return response.data.data;
};

// Fetch monthly income and expense trends
export const getMonthlyTrends = async (months = 6) => {
  const response = await api.get("/dashboard/monthly-trends", {
    params: { months },
  });

  return response.data.data;
};

// Fetch expense category breakdown
export const getExpenseBreakdown = async () => {
  const response = await api.get("/dashboard/expense-breakdown");
  return response.data.data;
};

// Fetch recent income and expense transactions
export const getRecentTransactions = async (limit = 10) => {
  const response = await api.get("/dashboard/recent-transactions", {
    params: { limit },
  });

  return response.data.data;
};

// Fetch authenticated user profile
export const getCurrentUser = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};
