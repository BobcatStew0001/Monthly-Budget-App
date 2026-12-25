import { Saving } from "../types/saving";

export async function getSavings(): Promise<Saving[]> {
    const response = await fetch("/api/saving");
    const data = await response.json();
    return data;
}

export async function createSaving(saving: Omit<Saving, 'id'>): Promise<Saving> {
    const response = await fetch("/api/saving", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saving),
    });
    // fetch only rejects on network failure, so a rejected save would otherwise look successful.
    if (!response.ok) throw new Error("Could not save. Check the form and try again.");
    const data = await response.json();
    return data;
}

export async function updateSaving(id: number, saving: Omit<Saving, 'id'>): Promise<Saving> {
    const response = await fetch(`/api/saving/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saving),
    });
    if (!response.ok) throw new Error("Could not save your changes. Check the form and try again.");
    return response.json();
}

export async function deleteSaving(id: number): Promise<void> {
    const response = await fetch(`/api/saving/${id}`, { method: "DELETE" });
    if (!response.ok) throw new Error("Could not delete this entry. Please try again.");
}
