import { useState, useEffect } from "react";
import {
  getWatchlist,
  addWatchlistItem,
  updateWatchlistItem,
  deleteWatchlistItem,
} from "../api";

export default function Watchlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    symbol: "",
    target_price: "",
    max_allocation: "",
    tags: "",
  });
  const [editingSymbol, setEditingSymbol] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [error, setError] = useState("");

  const loadData = async () => {
    try {
      const wl = await getWatchlist();
      setItems(wl);
    } catch {
      // ignore
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    if (!form.symbol.trim()) return;
    try {
      await addWatchlistItem({
        symbol: form.symbol.toUpperCase().trim(),
        target_price: form.target_price ? parseFloat(form.target_price) : null,
        max_allocation: form.max_allocation
          ? parseFloat(form.max_allocation)
          : null,
        tags: form.tags
          ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
      });
      setForm({ symbol: "", target_price: "", max_allocation: "", tags: "" });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (symbol) => {
    if (!confirm(`Remove ${symbol} from watchlist?`)) return;
    try {
      await deleteWatchlistItem(symbol);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (item) => {
    setEditingSymbol(item.symbol);
    setEditForm({
      target_price: item.target_price ?? "",
      max_allocation: item.max_allocation ?? "",
      tags: (item.tags || []).join(", "),
      active: item.active,
      notes: item.notes || "",
    });
  };

  const handleUpdate = async (symbol) => {
    try {
      await updateWatchlistItem(symbol, {
        target_price: editForm.target_price
          ? parseFloat(editForm.target_price)
          : null,
        max_allocation: editForm.max_allocation
          ? parseFloat(editForm.max_allocation)
          : null,
        tags: editForm.tags
          ? editForm.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : [],
        active: editForm.active,
        notes: editForm.notes,
      });
      setEditingSymbol(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Watchlist</h1>
      </div>

      {error && (
        <div className="bg-loss/10 border border-loss/30 text-loss rounded px-4 py-2 text-sm">
          {error}
        </div>
      )}

      {/* Add form */}
      <form
        onSubmit={handleAdd}
        className="bg-surface border border-border rounded-lg p-4"
      >
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="block text-xs text-text-secondary mb-1">
              Symbol
            </label>
            <input
              value={form.symbol}
              onChange={(e) => setForm({ ...form, symbol: e.target.value })}
              className="bg-bg border border-border rounded px-3 py-2 text-sm font-mono w-24 focus:outline-none focus:border-accent"
              placeholder="AAPL"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary mb-1">
              Target $
            </label>
            <input
              value={form.target_price}
              onChange={(e) =>
                setForm({ ...form, target_price: e.target.value })
              }
              className="bg-bg border border-border rounded px-3 py-2 text-sm font-mono w-28 focus:outline-none focus:border-accent"
              placeholder="185"
              type="number"
              step="0.01"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary mb-1">
              Max Alloc $
            </label>
            <input
              value={form.max_allocation}
              onChange={(e) =>
                setForm({ ...form, max_allocation: e.target.value })
              }
              className="bg-bg border border-border rounded px-3 py-2 text-sm font-mono w-32 focus:outline-none focus:border-accent"
              placeholder="19500"
              type="number"
              step="1"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary mb-1">
              Tags
            </label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="bg-bg border border-border rounded px-3 py-2 text-sm w-40 focus:outline-none focus:border-accent"
              placeholder="tech, etf"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-accent text-white rounded text-sm font-medium hover:bg-accent/80 transition-colors"
          >
            + Add
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="text-center py-8 text-text-secondary">Loading...</div>
        ) : items.length === 0 ? (
          <div className="text-center py-12 text-text-secondary">
            Your watchlist is empty. Add symbols above to get started.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-text-secondary text-xs uppercase tracking-wider border-b border-border">
                <th className="text-left py-3 px-4">Symbol</th>
                <th className="text-right py-3 px-4">Target $</th>
                <th className="text-right py-3 px-4">Max Alloc</th>
                <th className="text-left py-3 px-4">Tags</th>
                <th className="text-center py-3 px-4">Active</th>
                <th className="text-right py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) =>
                editingSymbol === item.symbol ? (
                  <tr
                    key={item.symbol}
                    className="border-b border-border/50 bg-bg/30"
                  >
                    <td className="py-2 px-4 font-mono font-semibold">
                      {item.symbol}
                    </td>
                    <td className="py-2 px-4">
                      <input
                        value={editForm.target_price}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            target_price: e.target.value,
                          })
                        }
                        className="bg-bg border border-border rounded px-2 py-1 text-sm font-mono w-24 text-right focus:outline-none focus:border-accent"
                        type="number"
                        step="0.01"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        value={editForm.max_allocation}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            max_allocation: e.target.value,
                          })
                        }
                        className="bg-bg border border-border rounded px-2 py-1 text-sm font-mono w-28 text-right focus:outline-none focus:border-accent"
                        type="number"
                        step="1"
                      />
                    </td>
                    <td className="py-2 px-4">
                      <input
                        value={editForm.tags}
                        onChange={(e) =>
                          setEditForm({ ...editForm, tags: e.target.value })
                        }
                        className="bg-bg border border-border rounded px-2 py-1 text-sm w-32 focus:outline-none focus:border-accent"
                      />
                    </td>
                    <td className="py-2 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={editForm.active}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            active: e.target.checked,
                          })
                        }
                        className="accent-accent"
                      />
                    </td>
                    <td className="py-2 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleUpdate(item.symbol)}
                        className="text-profit hover:text-profit/80 text-xs"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingSymbol(null)}
                        className="text-text-secondary hover:text-text-primary text-xs"
                      >
                        Cancel
                      </button>
                    </td>
                  </tr>
                ) : (
                  <tr
                    key={item.symbol}
                    className="border-b border-border/50 hover:bg-bg/30 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono font-semibold">
                      {item.symbol}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {item.target_price
                        ? `$${item.target_price.toFixed(0)}`
                        : "--"}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">
                      {item.max_allocation
                        ? `$${item.max_allocation.toLocaleString()}`
                        : "--"}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex gap-1">
                        {(item.tags || []).map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 bg-accent/10 text-accent text-xs rounded"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.active ? (
                        <span className="text-profit">On</span>
                      ) : (
                        <span className="text-text-secondary">Off</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-3">
                      <button
                        onClick={() => startEdit(item)}
                        className="text-accent hover:text-accent/80 text-xs"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(item.symbol)}
                        className="text-loss hover:text-loss/80 text-xs"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
