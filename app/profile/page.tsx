"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type StoredAuth = {
  token?: string;
  accessToken?: string;
  user?: unknown;
  data?: unknown;
  [key: string]: unknown;
};

type Item = {
  id: number;
  item_name: string;
  quantity: number;
  company_id: number;
  created_at?: string;
  updated_at?: string;
};

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL;

export default function ProfilePage() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [authData, setAuthData] = useState<StoredAuth | null>(null);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [items, setItems] = useState<Item[]>([]);
  const [itemFilter, setItemFilter] = useState("");
  const [itemsMessage, setItemsMessage] = useState("");
  const [isFetchingItems, setIsFetchingItems] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem("authToken") ?? "";
    const savedAuthData = localStorage.getItem("authData");

    setToken(savedToken);
    loadItems(savedToken);

    if (savedAuthData) {
      setAuthData(JSON.parse(savedAuthData) as StoredAuth);
    }
  }, []);

  const userData = authData?.user ?? authData?.data ?? authData;
  const user =
    userData && typeof userData === "object"
      ? (userData as Record<string, unknown>)
      : null;
  const companyId = user?.company_id ?? "";
  const authCompany =
    authData?.company && typeof authData.company === "object"
      ? (authData.company as Record<string, unknown>)
      : null;
  const company =
    user?.company && typeof user.company === "object"
      ? (user.company as Record<string, unknown>)
      : null;
  const userName = String(user?.name ?? "User");
  const companyName = String(
    user?.company_name ?? company?.name ?? authCompany?.name ?? "your company",
  );
  const filteredItems = items.filter((item) =>
    item.item_name.toLowerCase().includes(itemFilter.toLowerCase()),
  );

  function handleLogout() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("authData");
    setToken("");
    setAuthData(null);
    router.push("/login");
  }

  async function getResponseMessage(response: Response, fallback: string) {
    try {
      const data = (await response.json()) as { message?: string; error?: string };
      return data.message ?? data.error ?? fallback;
    } catch {
      return fallback;
    }
  }

  function getCreateItemErrorMessage(status: number) {
    if (status === 400) {
      return "Bad request. Please check the item name, quantity, and company.";
    }

    if (status === 401) {
      return "Unauthorized. Please log in again.";
    }

    if (status >= 500) {
      return "Something went wrong on the server. Please try again.";
    }

    return "Could not create item. Please try again.";
  }

  function getItemsErrorMessage(status: number) {
    if (status === 401) {
      return "Unauthorized. Please log in again.";
    }

    if (status >= 500) {
      return "Something went wrong while loading items. Please try again.";
    }

    return "Could not load items. Please try again.";
  }

  async function loadItems(authToken = token) {
    setItemsMessage("");
    setIsFetchingItems(true);

    if (!BASE_URL) {
      setItemsMessage("Missing NEXT_PUBLIC_BASE_URL environment variable.");
      setIsFetchingItems(false);
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/items`, {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        const fallback = getItemsErrorMessage(response.status);
        setItemsMessage(await getResponseMessage(response, fallback));
        return;
      }

      const data = (await response.json()) as { items?: Item[] };
      setItems(data.items ?? []);
    } catch (error) {
      console.error("Load items request failed:", error);
      setItemsMessage(
        "Could not connect to the server. Check that the backend is running, the URL is correct, and CORS allows this app.",
      );
    } finally {
      setIsFetchingItems(false);
    }
  }

  async function handleCreateItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setMessage("");
    setIsLoading(true);

    const formData = new FormData(form);
    const payload = {
      item_name: String(formData.get("item_name") ?? ""),
      quantity: Number(formData.get("quantity") ?? 0),
      company_id: companyId,
    };

    if (!BASE_URL) {
      setMessage("Missing NEXT_PUBLIC_BASE_URL environment variable.");
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(`${BASE_URL}/api/items`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const fallback = getCreateItemErrorMessage(response.status);
        setMessage(await getResponseMessage(response, fallback));
        return;
      }

      setMessage("Item created.");
      form.reset();
      loadItems();
    } catch (error) {
      console.error("Create item request failed:", error);
      setMessage(
        "Could not connect to the server. Check that the backend is running, the URL is correct, and CORS allows this app.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50 px-6 py-8 dark:bg-black">
      <section className="mx-auto w-full max-w-5xl space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-md bg-zinc-900 p-4 text-white dark:bg-zinc-100 dark:text-zinc-900">
          <div>
            <p className="text-sm opacity-80">Hello, {userName}</p>
            <h1 className="mt-1 text-xl font-semibold">{companyName}</h1>
          </div>
          <button
            className="rounded-md border border-white/30 px-3 py-2 text-sm font-medium transition hover:bg-white/10 dark:border-zinc-900/30 dark:hover:bg-zinc-900/10"
            type="button"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-4 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
              Create item
            </h1>

            <form className="space-y-4" onSubmit={handleCreateItem}>
              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Item name
                <input
                  className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
                  name="item_name"
                  type="text"
                  required
                />
              </label>

              <label className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Quantity
                <input
                  className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
                  min="1"
                  name="quantity"
                  type="number"
                  required
                />
              </label>

              <button
                className="w-full rounded-md bg-zinc-900 px-4 py-2 font-medium text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-70 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                disabled={isLoading || !companyId}
                type="submit"
              >
                {isLoading ? "Creating..." : "Create item"}
              </button>

              {message && (
                <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
                  {message}
                </p>
              )}
            </form>
          </section>

          <section className="space-y-3 rounded-lg border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
                Items
              </h2>
              <button
                className="rounded-md border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-70 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900"
                disabled={isFetchingItems}
                type="button"
                onClick={() => loadItems()}
              >
                {isFetchingItems ? "Loading..." : "Refresh"}
              </button>
            </div>

            <input
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:border-zinc-300"
              placeholder="Filter by item name"
              type="search"
              value={itemFilter}
              onChange={(event) => setItemFilter(event.target.value)}
            />

            {itemsMessage && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {itemsMessage}
              </p>
            )}

            <div className="space-y-2">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <div
                    className="rounded-md border border-zinc-200 p-3 dark:border-zinc-800"
                    key={item.id}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">
                        {item.item_name}
                      </p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        Qty: {item.quantity}
                      </p>
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">
                      Company ID: {item.company_id}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                  {isFetchingItems ? "Loading items..." : "No items found."}
                </p>
              )}
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
