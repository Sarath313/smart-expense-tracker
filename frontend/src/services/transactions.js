
import api from "./api";

// Fetch categories
export const getCategories = async () => {
  const response = await api.get("/categories/");
  return response.data.data.categories;
};

// Create expense
export const createExpense = async (expenseData) => {
  const response = await api.post("/expenses/", expenseData);
  return response.data;
};

// Create income
export const createIncome = async (incomeData) => {
  const response = await api.post("/income/", incomeData);
  return response.data;
};

// Fetch expenses
export const getExpenses = async (params = {}) => {
  const response = await api.get("/expenses/", { params });
  return response.data;
};

// Fetch income
export const getIncome = async (params = {}) => {
  const response = await api.get("/income/", { params });
  return response.data;
};

// Update expense
export const updateExpense = async (expenseId, expenseData) => {
  const response = await api.put(
    `/expenses/${expenseId}`,
    expenseData
  );
  return response.data;
};

// Update income
export const updateIncome = async (incomeId, incomeData) => {
  const response = await api.put(
    `/income/${incomeId}`,
    incomeData
  );
  return response.data;
};

// Delete expense
export const deleteExpense = async (expenseId) => {
  const response = await api.delete(`/expenses/${expenseId}`);
  return response.data;
};

// Delete income
export const deleteIncome = async (incomeId) => {
  const response = await api.delete(`/income/${incomeId}`);
  return response.data;
};
