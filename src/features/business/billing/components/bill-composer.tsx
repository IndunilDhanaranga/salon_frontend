"use client";

import { useState } from "react";
import {
  X,
  Receipt,
  Check,
  Clock,
  Banknote,
  CreditCard,
  History,
} from "lucide-react";
import { useBranchApi } from "@/features/business/branches/branch-context";
import type { CatalogItem, Order, Tenant } from "@/lib/types";
import { message, money } from "@/lib/format";
import { PosCatalogPicker } from "../pos-catalog-picker";
import { BillLines } from "./bill-lines";
import { useTranslation } from "@/lib/i18n";

export function BillComposer({
  tenant,
  catalog,
  staff = [],
  defaultStaffId = "",
  canAssignStaff = true,
  onSaved,
  onClose,
  onViewBills,
}: {
  tenant: Tenant;
  catalog: CatalogItem[];
  staff?: { id: string; name: string; job_title: string }[];
  defaultStaffId?: string | null;
  canAssignStaff?: boolean;
  onSaved: (order: Order) => Promise<void>;
  onClose?: () => void;
  onViewBills?: () => void;
}) {
  const api = useBranchApi();
  const { t, language } = useTranslation();
  const [lines, setLines] = useState<
    { id: string; quantity: number; unitPriceMinor: number }[]
  >([]);
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [selectedStaffId, setSelectedStaffId] = useState(defaultStaffId || "");
  const [paid, setPaid] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "card" | "other">(
    "cash",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const total = lines.reduce(
    (sum, line) => sum + line.unitPriceMinor * line.quantity,
    0,
  );
  async function save(form: FormData) {
    setBusy(true);
    setError("");
    try {
      const nextCustomerName = (customerName || form.get("customer_name") || "")
        .toString()
        .trim();
      const result = await api<{ data: Order }>("orders", {
        method: "POST",
        tenant: tenant.slug,
        body: {
          customer_name: nextCustomerName || "Walk-in Customer",
          staff_id: canAssignStaff ? selectedStaffId || undefined : undefined,
          items: lines.map((line) => ({
            catalog_item_id: line.id,
            quantity: line.quantity,
            unit_price_minor: line.unitPriceMinor,
          })),
          status: paid ? "paid" : "unpaid",
          payment_method: paid ? paymentMethod : null,
        },
      });
      await onSaved(result.data);
      onClose?.();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel bill-composer">
      <div className="section-heading pos-composer-heading">
        <div>
          <h2>{t.billing.newCustomerBill}</h2>
          <p>{t.billing.subtitle}</p>
        </div>
        <div className="pos-composer-actions">
          {onViewBills && (
            <button
              type="button"
              className="text-button pos-history-pill"
              onClick={onViewBills}
            >
              <History size={14} />
              <span>{t.billing.title || "Bills"}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              className="icon-button"
              disabled={busy}
              aria-label={t.common.close}
              onClick={onClose}
            >
              <X size={20} />
            </button>
          )}
        </div>
      </div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save(new FormData(event.currentTarget));
        }}
      >
        <div className="form-grid">
          <label>
            {t.billing.customerName}
            <input
              name="customer_name"
              required
              maxLength={120}
              autoFocus
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              placeholder={t.billing.customerName}
            />
          </label>
          {canAssignStaff && staff.length > 0 && (
            <label>
              {t.billing.assignedStaff}
              <select
                name="staff_id"
                value={selectedStaffId}
                onChange={(event) => setSelectedStaffId(event.target.value)}
              >
                <option value="">{t.forms.selectTeamMember}</option>
                {staff.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} ({member.job_title})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <PosCatalogPicker
          items={catalog}
          currency={tenant.currency}
          disabled={busy}
          onAdd={(id) => {
            if (!lines.some((line) => line.id === id) && lines.length >= 100) {
              setError("A bill can contain at most 100 different items.");
              return;
            }
            setLines((current) =>
              current.some((line) => line.id === id)
                ? current.map((line) =>
                    line.id === id
                      ? { ...line, quantity: Math.min(1000, line.quantity + 1) }
                      : line,
                  )
                : [
                    ...current,
                    {
                      id,
                      quantity: 1,
                      unitPriceMinor:
                        catalog.find((item) => item.id === id)?.price_minor ??
                        0,
                    },
                  ],
            );
          }}
        />
        <BillLines
          lines={lines}
          catalog={catalog}
          currency={tenant.currency}
          busy={busy}
          onPrice={(id, unitPriceMinor) =>
            setLines((current) =>
              current.map((line) =>
                line.id === id ? { ...line, unitPriceMinor } : line,
              ),
            )
          }
          onQuantity={(id, quantity) =>
            setLines((current) =>
              current.map((line) =>
                line.id === id ? { ...line, quantity } : line,
              ),
            )
          }
          onRemove={(id) =>
            setLines((current) => current.filter((line) => line.id !== id))
          }
        />
        <div className="bill-total">
          <span>
            {t.billing.total} ({tenant.currency})
          </span>
          <strong>{money(total, tenant.currency)}</strong>
        </div>
        <div className="form-grid">
          <div className="pos-status-group">
            <span className="field-label">{t.billing.status}</span>
            <div
              className="pos-btn-group"
              role="radiogroup"
              aria-label={t.billing.status}
            >
              <button
                type="button"
                role="radio"
                aria-checked={paid}
                className={`pos-toggle-btn ${paid ? "active paid" : ""}`}
                onClick={() => setPaid(true)}
              >
                <Check size={15} strokeWidth={2.4} />
                <span>{t.billing.paid}</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={!paid}
                className={`pos-toggle-btn ${!paid ? "active unpaid" : ""}`}
                onClick={() => setPaid(false)}
              >
                <Clock size={15} strokeWidth={2} />
                <span>{t.billing.unpaid}</span>
              </button>
            </div>
          </div>

          {paid && (
            <div className="pos-status-group">
              <span className="field-label">{t.billing.paymentMethod}</span>
              <div
                className="pos-btn-group"
                role="radiogroup"
                aria-label={t.billing.paymentMethod}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === "cash"}
                  className={`pos-toggle-btn ${paymentMethod === "cash" ? "active" : ""}`}
                  onClick={() => setPaymentMethod("cash")}
                >
                  <Banknote size={15} />
                  <span>{t.billing.cash}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === "card"}
                  className={`pos-toggle-btn ${paymentMethod === "card" ? "active" : ""}`}
                  onClick={() => setPaymentMethod("card")}
                >
                  <CreditCard size={15} />
                  <span>{t.billing.card}</span>
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === "other"}
                  className={`pos-toggle-btn ${paymentMethod === "other" ? "active" : ""}`}
                  onClick={() => setPaymentMethod("other")}
                >
                  <span>Other</span>
                </button>
              </div>
            </div>
          )}
        </div>
        {error && (
          <p className="error-box" role="alert">
            {error}
          </p>
        )}
        <div className="dialog-actions pos-checkout">
          <span className="pos-checkout-total">
            {lines.reduce((count, line) => count + line.quantity, 0)}{" "}
            {language === "si" ? "අයිතම" : "items"} ·{" "}
            {money(total, tenant.currency)}
          </span>
          <button className="button primary" disabled={busy || !lines.length}>
            <Receipt size={17} />
            {busy ? t.common.loading : t.billing.recordBill}
          </button>
        </div>
      </form>
    </section>
  );
}
