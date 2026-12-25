import { Income } from "../types/income";

export async function getIncomes(): Promise<Income[]> {
    const response = await fetch("/api/income");
    const data = await response.json();
    return data;
}

export async function createIncome(income: Omit<Income, 'id'>): Promise<Income> {
    const response = await fetch("/api/income", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(income),
    });
    // fetch only rejects on network failure, so a rejected save would otherwise look successful.
    if (!response.ok) throw new Error("Could not save. Check the form and try again.");
    const data = await response.json();
    return data;
}

export async function updateIncome(id: number, income: Omit<Income, 'id'>): Promise<Income> {
    const response = await fetch(`/api/income/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(income),
    });
    if (!response.ok) throw new Error("Could not save your changes. Check the form and try again.");
    return response.json();
}

export async function deleteIncome(id: number): Promise<void> {
    const response = await fetch(`/api/income/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Could not delete this entry. Please try again.");
}
