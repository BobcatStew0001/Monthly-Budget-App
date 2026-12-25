import { Expense } from "../types/expense";

export async function getExpense(): Promise<Expense[]> {
    const response = await fetch("/api/expense");
    const data = await response.json();
    return data;
}

export async function createExpense(expense: Omit<Expense, 'id'>): Promise<Expense> {
    const response = await fetch("/api/expense", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expense),
    });
    // fetch only rejects on network failure, so a rejected save would otherwise look successful.
    if (!response.ok) throw new Error("Could not save. Check the form and try again.");
    const data = await response.json();
    return data;
}

export async function updateExpense(id: number, expense: Omit<Expense, 'id'>): Promise<Expense> {
    const response = await fetch(`/api/expense/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expense),
    });
    if (!response.ok) throw new Error("Could not save your changes. Check the form and try again.");
    return response.json();
}

export async function deleteExpense(id: number): Promise<void> {
    const response = await fetch(`/api/expense/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Could not delete this entry. Please try again.");
}
