"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { formatDate, formatINR, toInputDate, todayIso } from "@/lib/utils";
import { ApiError, api, qs } from "@/services/api";
import type { ApiList, Driver, DriverTransaction, PaymentMode, Vehicle } from "@/types";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";

const MOBILE_REGEX = /^[6-9]\d{9}$/;

const emptyDriver = { name: "", mobileNumber: "" };

const emptyTxForm = {
  driverId: "",
  vehicleId: "",
  fromDate: todayIso(),
  toDate: todayIso(),
  amountGiven: "",
  amountGivenDate: todayIso(),
  paymentMode: "NEFT" as PaymentMode,
  remark: "",
};

export default function DriversPage() {
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [driverRows, setDriverRows] = useState<Driver[]>([]);
  const [driverMeta, setDriverMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [driverSearch, setDriverSearch] = useState("");
  const [driverPage, setDriverPage] = useState(1);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [txItems, setTxItems] = useState<DriverTransaction[]>([]);
  const [txMeta, setTxMeta] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [txSearch, setTxSearch] = useState("");
  const [txPage, setTxPage] = useState(1);
  const [txSort, setTxSort] = useState("newest");

  const [driverOpen, setDriverOpen] = useState(false);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [driverForm, setDriverForm] = useState(emptyDriver);
  const [driverErrors, setDriverErrors] = useState<Record<string, string>>({});
  const [deletingDriver, setDeletingDriver] = useState<Driver | null>(null);

  const [txOpen, setTxOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<DriverTransaction | null>(null);
  const [txForm, setTxForm] = useState(emptyTxForm);
  const [txErrors, setTxErrors] = useState<Record<string, string>>({});
  const [deletingTx, setDeletingTx] = useState<DriverTransaction | null>(null);
  const [saving, setSaving] = useState(false);

  const loadDrivers = async () => {
    const res = await api<Driver[]>(`/api/drivers${qs({ search: driverSearch, page: driverPage, limit: 10 })}`);
    setDriverRows(res.data);
    setDriverMeta(res.meta as ApiList<Driver>["meta"]);
  };

  const loadTransactions = async () => {
    const res = await api<DriverTransaction[]>(
      `/api/driver-transactions${qs({ search: txSearch, sort: txSort, page: txPage, limit: 10 })}`,
    );
    setTxItems(res.data);
    setTxMeta(res.meta as ApiList<DriverTransaction>["meta"]);
  };

  const loadLookups = async () => {
    const [driverList, vehicleList] = await Promise.all([
      api<Driver[]>(`/api/drivers${qs({ limit: 500 })}`),
      api<Vehicle[]>(`/api/vehicles${qs({ limit: 500 })}`),
    ]);
    setAllDrivers(driverList.data);
    setVehicles(vehicleList.data);
  };

  useEffect(() => {
    void loadLookups().catch((error) => toast.error(error.message));
  }, []);

  useEffect(() => {
    void loadDrivers().catch((error) => toast.error(error.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driverSearch, driverPage]);

  useEffect(() => {
    void loadTransactions().catch((error) => toast.error(error.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [txSearch, txPage, txSort]);

  const submitDriver = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (driverForm.name.trim().length < 2) next.name = "Name is required";
    const mobile = driverForm.mobileNumber.trim();
    if (mobile && !MOBILE_REGEX.test(mobile)) next.mobileNumber = "Enter a valid 10-digit mobile number";
    setDriverErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      await api(editingDriver ? `/api/drivers/${editingDriver.id}` : "/api/drivers", {
        method: editingDriver ? "PUT" : "POST",
        body: JSON.stringify({ name: driverForm.name.trim(), mobileNumber: mobile }),
      });
      toast.success(editingDriver ? "Driver updated" : "Driver added");
      setDriverOpen(false);
      await Promise.all([loadDrivers(), loadLookups(), loadTransactions()]);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to save driver");
    } finally {
      setSaving(false);
    }
  };

  const submitTx = async (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (!txForm.driverId) next.driverId = "Select a driver";
    if (!txForm.vehicleId) next.vehicleId = "Select a vehicle";
    if (!Number(txForm.amountGiven) || Number(txForm.amountGiven) <= 0) {
      next.amountGiven = "Amount must be greater than zero";
    }
    if (!txForm.amountGivenDate) next.amountGivenDate = "Amount given date is required";
    if (!txForm.paymentMode) next.paymentMode = "Payment mode is required";
    if (txForm.toDate < txForm.fromDate) next.toDate = "To date cannot be earlier than from date";
    setTxErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const payload = {
        driverId: txForm.driverId,
        vehicleId: txForm.vehicleId,
        fromDate: txForm.fromDate,
        toDate: txForm.toDate,
        amountGiven: Number(txForm.amountGiven),
        amountGivenDate: txForm.amountGivenDate,
        paymentMode: txForm.paymentMode,
        remark: txForm.remark.trim(),
      };
      await api(editingTx ? `/api/driver-transactions/${editingTx.id}` : "/api/driver-transactions", {
        method: editingTx ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      toast.success(editingTx ? "Driver transaction updated" : "Driver transaction added");
      setTxOpen(false);
      await loadTransactions();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Unable to save driver transaction");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-navy">Driver</h2>
        <p className="text-sm text-slate-500">Maintain your driver list and record payments to drivers.</p>
      </div>

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-navy">Driver list</h3>
          <Button
            onClick={() => {
              setEditingDriver(null);
              setDriverForm(emptyDriver);
              setDriverErrors({});
              setDriverOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add driver
          </Button>
        </div>
        <div className="mb-4">
          <Input
            placeholder="Search name or mobile"
            value={driverSearch}
            onChange={(e) => {
              setDriverPage(1);
              setDriverSearch(e.target.value);
            }}
          />
        </div>
        {driverRows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Mobile</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {driverRows.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="py-3 font-medium text-navy">{row.name}</td>
                    <td>{row.mobileNumber?.trim() || "—"}</td>
                    <td className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingDriver(row);
                          setDriverForm({ name: row.name, mobileNumber: row.mobileNumber });
                          setDriverErrors({});
                          setDriverOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setDeletingDriver(row)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No drivers yet" description="Add drivers before recording payments." />
        )}
        <Pagination
          page={driverPage}
          totalPages={driverMeta.totalPages}
          onPage={setDriverPage}
        />
      </Card>

      <Card>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-navy">Driver transactions</h3>
          <Button
            onClick={() => {
              setEditingTx(null);
              setTxForm(emptyTxForm);
              setTxErrors({});
              setTxOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add driver transaction
          </Button>
        </div>
        <div className="mb-4 grid gap-3 md:grid-cols-2">
          <Input
            placeholder="Search driver, vehicle, remark"
            value={txSearch}
            onChange={(e) => {
              setTxPage(1);
              setTxSearch(e.target.value);
            }}
          />
          <Select
            value={txSort}
            onChange={(e) => {
              setTxPage(1);
              setTxSort(e.target.value);
            }}
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="amount_high">Highest amount</option>
            <option value="amount_low">Lowest amount</option>
          </Select>
        </div>
        {txItems.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-sm">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="pb-3">Driver</th>
                  <th className="pb-3">Vehicle</th>
                  <th className="pb-3">Period</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Given on</th>
                  <th className="pb-3">Mode</th>
                  <th className="pb-3">Remark</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {txItems.map((row) => (
                  <tr key={row.id} className="border-t border-slate-100">
                    <td className="py-3">
                      <div className="font-medium text-navy">{row.driver?.name}</div>
                      <div className="text-xs text-slate-400">{row.driver?.mobileNumber?.trim() || "—"}</div>
                    </td>
                    <td>{row.vehicle?.registrationNumber}</td>
                    <td>
                      {formatDate(row.fromDate)} – {formatDate(row.toDate)}
                    </td>
                    <td>{formatINR(row.amountGiven)}</td>
                    <td>{formatDate(row.amountGivenDate)}</td>
                    <td>{row.paymentMode}</td>
                    <td className="max-w-[200px] truncate">{row.remark?.trim() || "—"}</td>
                    <td className="text-right">
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingTx(row);
                          setTxForm({
                            driverId: row.driverId,
                            vehicleId: row.vehicleId,
                            fromDate: toInputDate(row.fromDate),
                            toDate: toInputDate(row.toDate),
                            amountGiven: String(row.amountGiven),
                            amountGivenDate: toInputDate(row.amountGivenDate),
                            paymentMode: row.paymentMode,
                            remark: row.remark ?? "",
                          });
                          setTxErrors({});
                          setTxOpen(true);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setDeletingTx(row)}>
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No driver transactions" description="Record amounts paid to drivers." />
        )}
        <Pagination page={txPage} totalPages={txMeta.totalPages} onPage={setTxPage} />
      </Card>

      <Dialog open={driverOpen} title={editingDriver ? "Edit driver" : "Add driver"} onClose={() => setDriverOpen(false)}>
        <form onSubmit={submitDriver} className="grid gap-4">
          <Field label="Name" required error={driverErrors.name}>
            <Input value={driverForm.name} onChange={(e) => setDriverForm({ ...driverForm, name: e.target.value })} />
          </Field>
          <Field label="Mobile number" error={driverErrors.mobileNumber}>
            <Input
              inputMode="numeric"
              maxLength={10}
              value={driverForm.mobileNumber}
              onChange={(e) => setDriverForm({ ...driverForm, mobileNumber: e.target.value.replace(/\D/g, "").slice(0, 10) })}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDriverOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        open={txOpen}
        title={editingTx ? "Edit driver transaction" : "Add driver transaction"}
        onClose={() => setTxOpen(false)}
        className="max-w-3xl"
      >
        <form onSubmit={submitTx} className="grid gap-4 md:grid-cols-2">
          <Field label="Driver" required error={txErrors.driverId}>
            <Select value={txForm.driverId} onChange={(e) => setTxForm({ ...txForm, driverId: e.target.value })}>
              <option value="">Select driver</option>
              {allDrivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}{d.mobileNumber?.trim() ? ` · ${d.mobileNumber}` : ""}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Vehicle" required error={txErrors.vehicleId}>
            <Select value={txForm.vehicleId} onChange={(e) => setTxForm({ ...txForm, vehicleId: e.target.value })}>
              <option value="">Select vehicle</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.registrationNumber} · {v.vehicleType}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="From date" required>
            <Input type="date" value={txForm.fromDate} onChange={(e) => setTxForm({ ...txForm, fromDate: e.target.value })} />
          </Field>
          <Field label="To date" required error={txErrors.toDate}>
            <Input type="date" value={txForm.toDate} onChange={(e) => setTxForm({ ...txForm, toDate: e.target.value })} />
          </Field>
          <Field label="Amount given" required error={txErrors.amountGiven}>
            <Input
              type="number"
              min="0.01"
              step="0.01"
              value={txForm.amountGiven}
              onChange={(e) => setTxForm({ ...txForm, amountGiven: e.target.value })}
            />
          </Field>
          <Field label="Amount given date" required error={txErrors.amountGivenDate}>
            <Input
              type="date"
              value={txForm.amountGivenDate}
              onChange={(e) => setTxForm({ ...txForm, amountGivenDate: e.target.value })}
            />
          </Field>
          <Field label="Payment mode" required error={txErrors.paymentMode}>
            <Select value={txForm.paymentMode} onChange={(e) => setTxForm({ ...txForm, paymentMode: e.target.value as PaymentMode })}>
              <option value="NEFT">NEFT</option>
              <option value="UPI">UPI</option>
              <option value="CASH">Cash</option>
              <option value="CHEQUE">Cheque</option>
            </Select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Remark">
              <textarea
                rows={3}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-navy"
                value={txForm.remark}
                onChange={(e) => setTxForm({ ...txForm, remark: e.target.value })}
                placeholder="Optional notes"
              />
            </Field>
          </div>
          <div className="md:col-span-2 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTxOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingDriver)}
        title="Delete driver?"
        description="This driver will be removed from your list."
        onCancel={() => setDeletingDriver(null)}
        onConfirm={async () => {
          if (!deletingDriver) return;
          try {
            await api(`/api/drivers/${deletingDriver.id}`, { method: "DELETE" });
            toast.success("Driver deleted");
            setDeletingDriver(null);
            await Promise.all([loadDrivers(), loadLookups(), loadTransactions()]);
          } catch (error) {
            toast.error(error instanceof ApiError ? error.message : "Unable to delete driver");
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete driver transaction?"
        description="This payment record will be removed permanently."
        onCancel={() => setDeletingTx(null)}
        onConfirm={async () => {
          if (!deletingTx) return;
          try {
            await api(`/api/driver-transactions/${deletingTx.id}`, { method: "DELETE" });
            toast.success("Driver transaction deleted");
            setDeletingTx(null);
            await loadTransactions();
          } catch (error) {
            toast.error(error instanceof ApiError ? error.message : "Unable to delete record");
          }
        }}
      />
    </div>
  );
}