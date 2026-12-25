import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileDown,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppointmentItem,
  PaymentMethod,
  PaymentRecord,
  ProfessionalProfile,
  Role,
  UserSession,
} from '../../../models/nsangizaModels';
import { downloadVerifiedPaymentPdf } from '../../../services/paymentReceiptPdf';
import { canMarkPaymentPaid, formatRwf } from '../../../viewmodels/filters';

export function DualPaymentPanel({
  payments,
  viewerRole,
  appointments,
  professionals,
  clientSession,
  onConfirmPaymentSide,
  onSavePaymentAdmin,
  onDeletePaymentAdmin,
}: {
  payments: PaymentRecord[];
  viewerRole: Role;
  appointments?: AppointmentItem[];
  professionals?: ProfessionalProfile[];
  clientSession?: UserSession;
  onConfirmPaymentSide: (
    paymentId: string,
    payload: {
      actor: 'USER' | 'PROFESSIONAL' | 'ADMIN';
      action: 'CONFIRM' | 'DISPUTE' | 'REFUND' | 'FAIL';
      method?: PaymentMethod;
      transactionRef?: string;
      note?: string;
    }
  ) => void;
  onSavePaymentAdmin?: (item: PaymentRecord) => void;
  onDeletePaymentAdmin?: (id: string) => void;
}) {
  const [refDrafts, setRefDrafts] = useState<Record<string, string>>({});
  const [methodDrafts, setMethodDrafts] = useState<Record<string, PaymentMethod>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [payTitle, setPayTitle] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payAmount, setPayAmount] = useState('25000');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('MTN_MOMO');
  const [payNote, setPayNote] = useState('');

  const isAdmin = viewerRole === 'SUPER_ADMIN';
  const isPro = viewerRole === 'PROFESSIONAL';

  const resetForm = () => {
    setEditingId(null);
    setPayTitle('');
    setPayRef('');
    setPayAmount('25000');
    setPayMethod('MTN_MOMO');
    setPayNote('');
    setFormOpen(false);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!onSavePaymentAdmin || !payTitle.trim()) return;
    const existing = editingId ? payments.find((p) => p.id === editingId) : undefined;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    onSavePaymentAdmin({
      id: existing?.id ?? `pay-${Date.now()}`,
      reference: payRef.trim() || `NH-${Math.floor(100000 + Math.random() * 899999)}`,
      purpose: existing?.purpose ?? 'CONSULTATION',
      itemTitle: payTitle.trim(),
      amountRwf: Math.max(0, Number(payAmount) || 0),
      method: payMethod,
      status: existing?.status ?? 'AWAITING_DUAL_CONFIRMATION',
      providerNote: payNote.trim() || 'Created by administrator — awaiting dual confirmation.',
      userConfirmedPaid: existing?.userConfirmedPaid ?? false,
      professionalConfirmedReceived: existing?.professionalConfirmedReceived ?? false,
      adminVerified: existing?.adminVerified ?? false,
      transactionRef: existing?.transactionRef,
      appointmentId: existing?.appointmentId,
      professionalId: existing?.professionalId,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    });
    resetForm();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-[10px] border border-[#d6e8d5] bg-[#f4fbf3] p-4 text-[13px] leading-[1.55] text-[#173812]">
        <p className="flex flex-1 items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#5db14d]" aria-hidden="true" />
          <span>
            <strong>Dual-side payment confirmation:</strong> a consultation payment
            never shows as <em>Paid</em> until both the client submits payment
            confirmation and the counsellor verifies receipt (or an administrator
            verifies the recorded transaction reference).
          </span>
        </p>
        {isAdmin && onSavePaymentAdmin && (
          <button
            type="button"
            onClick={() => {
              resetForm();
              setFormOpen(true);
            }}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[7px] bg-[#173812] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#102a0c]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Payment Record
          </button>
        )}
      </div>

      {isAdmin && formOpen && onSavePaymentAdmin && (
        <form
          onSubmit={handleSave}
          className="space-y-3 rounded-[12px] border border-[#cfe2ce] bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-semibold text-[#0d210b]">
              {editingId ? 'Edit Payment Record' : 'Create Payment Record'}
            </h3>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1 text-[12px] text-[#4a5e48]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              value={payTitle}
              onChange={(e) => setPayTitle(e.target.value)}
              placeholder="Item / consultation title"
              className="h-[38px] rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] sm:col-span-2"
            />
            <input
              type="text"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="Reference (auto if blank)"
              className="h-[38px] rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
            <input
              type="number"
              min={0}
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="Amount (RWF)"
              className="h-[38px] rounded-[6px] border border-[#cfe2ce] px-3 text-[13px]"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
              className="h-[38px] rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[13px]"
            >
              <option value="MTN_MOMO">MTN MoMo</option>
              <option value="AIRTEL_MONEY">Airtel Money</option>
              <option value="BANK_TRANSFER">Bank Transfer</option>
              <option value="CARD">Card</option>
            </select>
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Provider / verification note"
              className="h-[38px] rounded-[6px] border border-[#cfe2ce] px-3 text-[13px] sm:col-span-2"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#5db14d] px-5 py-2 text-[12.5px] font-semibold text-white hover:bg-[#4ea03f]"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {editingId ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      )}

      {payments.length === 0 ? (
        <div className="rounded-[12px] border border-dashed border-[#cfe2ce] bg-white p-8 text-center text-[14px] text-[#4a5e48]">
          No payment records linked to this view yet.
        </div>
      ) : (
        <div className="space-y-3.5">
          {payments.map((pay) => {
            const fullyPaid = pay.status === 'PAID' && canMarkPaymentPaid(pay);
            const draftRef = refDrafts[pay.id] ?? pay.transactionRef ?? '';
            const draftMethod = methodDrafts[pay.id] ?? pay.method ?? 'MTN_MOMO';

            return (
              <div
                key={pay.id}
                className="rounded-[12px] border border-[#dcebdd] bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[12px] text-[#4a5e48]">
                        {pay.reference}
                      </span>
                      <span
                        className={`rounded-[6px] px-2.5 py-0.5 text-[11.5px] font-semibold ${
                          fullyPaid
                            ? 'bg-[#e8f8e8] text-[#173812]'
                            : pay.status === 'DISPUTED' || pay.status === 'FAILED'
                              ? 'bg-rose-50 text-rose-800'
                              : pay.status === 'REFUNDED'
                                ? 'bg-slate-100 text-slate-700'
                                : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {fullyPaid ? 'CONFIRMED PAID' : pay.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-[15.5px] font-semibold text-[#0d210b]">
                      {pay.itemTitle}
                    </h3>
                    <p className="mt-1 text-[12.5px] text-[#4a5e48]">
                      {pay.providerNote}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <p className="text-[19px] font-semibold tabular-nums text-[#173812]">
                      {pay.amountRwf === 0 ? '0 RWF' : formatRwf(pay.amountRwf)}
                    </p>
                    {isAdmin && onSavePaymentAdmin && (
                      <button
                        type="button"
                        aria-label={`Edit payment ${pay.reference}`}
                        onClick={() => {
                          setEditingId(pay.id);
                          setPayTitle(pay.itemTitle);
                          setPayRef(pay.reference);
                          setPayAmount(String(pay.amountRwf));
                          setPayMethod(pay.method ?? 'MTN_MOMO');
                          setPayNote(pay.providerNote ?? '');
                          setFormOpen(true);
                        }}
                        className="cursor-pointer rounded-[6px] border border-[#cfe2ce] p-1.5 text-[#173812] hover:bg-[#e8f8e8]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {isAdmin && onDeletePaymentAdmin && (
                      <button
                        type="button"
                        aria-label={`Delete payment ${pay.reference}`}
                        onClick={() => onDeletePaymentAdmin(pay.id)}
                        className="cursor-pointer rounded-[6px] p-1.5 text-[#7a8f78] hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Two-side progress indicators */}
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-[12.5px]">
                  <div
                    className={`flex items-center gap-2 rounded-[6px] border px-3 py-2 ${
                      pay.userConfirmedPaid
                        ? 'border-[#b9deb6] bg-[#e8f8e8] text-[#173812]'
                        : 'border-[#e6efe5] bg-[#f9fbf9] text-[#4a5e48]'
                    }`}
                  >
                    {pay.userConfirmedPaid ? (
                      <CheckCircle2 className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    )}
                    <span>Client confirmed sent</span>
                  </div>

                  <div
                    className={`flex items-center gap-2 rounded-[6px] border px-3 py-2 ${
                      pay.professionalConfirmedReceived
                        ? 'border-[#b9deb6] bg-[#e8f8e8] text-[#173812]'
                        : 'border-[#e6efe5] bg-[#f9fbf9] text-[#4a5e48]'
                    }`}
                  >
                    {pay.professionalConfirmedReceived ? (
                      <CheckCircle2 className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                    )}
                    <span>Counsellor confirmed received</span>
                  </div>

                  <div
                    className={`flex items-center gap-2 rounded-[6px] border px-3 py-2 ${
                      pay.adminVerified
                        ? 'border-[#b9deb6] bg-[#e8f8e8] text-[#173812]'
                        : 'border-[#e6efe5] bg-[#f9fbf9] text-[#4a5e48]'
                    }`}
                  >
                    {pay.adminVerified ? (
                      <ShieldCheck className="h-4 w-4 text-[#5db14d]" aria-hidden="true" />
                    ) : (
                      <CreditCard className="h-4 w-4 text-[#6c826a]" aria-hidden="true" />
                    )}
                    <span>
                      Ref: {pay.transactionRef || 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Verified PDF Receipt Bar */}
                {fullyPaid && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#b9deb6] bg-[#f4fbf3] px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#173812]">
                        Payment Verification PDF Ready
                      </p>
                      <p className="text-[12px] text-[#4a5e48]">
                        Includes client details, professional credentials, transaction reference, and Nsangiza Hub website.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const matchedApt = appointments?.find(
                          (a) => a.id === pay.appointmentId
                        );
                        const matchedPro = professionals?.find(
                          (p) =>
                            p.id === (pay.professionalId ?? matchedApt?.professionalId)
                        );
                        const matchedClient =
                          clientSession && clientSession.role === 'USER'
                            ? clientSession
                            : matchedApt
                              ? { name: matchedApt.userName }
                              : clientSession;
                        downloadVerifiedPaymentPdf({
                          payment: pay,
                          appointment: matchedApt,
                          professional: matchedPro,
                          client: matchedClient,
                        });
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[7px] bg-[#173812] px-4 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#102a0c]"
                    >
                      <FileDown className="h-4 w-4 text-[#8be27b]" aria-hidden="true" />
                      Download PDF Receipt
                    </button>
                  </div>
                )}

                {/* Role-specific action controls */}
                {!fullyPaid && pay.status !== 'REFUNDED' && (
                  <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-[#ebf3ea] pt-4">
                    <select
                      aria-label={`Payment method for ${pay.reference}`}
                      value={draftMethod}
                      onChange={(e) =>
                        setMethodDrafts((prev) => ({
                          ...prev,
                          [pay.id]: e.target.value as PaymentMethod,
                        }))
                      }
                      className="h-[38px] rounded-[6px] border border-[#cfe2ce] bg-white px-2.5 text-[12.5px]"
                    >
                      <option value="MTN_MOMO">MTN MoMo</option>
                      <option value="AIRTEL_MONEY">Airtel Money</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                      <option value="CARD">Card</option>
                    </select>
                    <input
                      value={draftRef}
                      onChange={(e) =>
                        setRefDrafts((prev) => ({
                          ...prev,
                          [pay.id]: e.target.value,
                        }))
                      }
                      placeholder="Transaction ref (e.g. MOMO-884120)"
                      className="h-[38px] min-w-[210px] flex-1 rounded-[6px] border border-[#cfe2ce] px-3 text-[12.5px]"
                    />

                    {!isPro && !isAdmin && !pay.userConfirmedPaid && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirmPaymentSide(pay.id, {
                            actor: 'USER',
                            action: 'CONFIRM',
                            method: draftMethod,
                            transactionRef: draftRef.trim() || undefined,
                          })
                        }
                        className="cursor-pointer rounded-[6px] bg-[#5db14d] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#4ea03f]"
                      >
                        I Sent Payment
                      </button>
                    )}

                    {isPro && !pay.professionalConfirmedReceived && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfirmPaymentSide(pay.id, {
                            actor: 'PROFESSIONAL',
                            action: 'CONFIRM',
                            method: draftMethod,
                            transactionRef: draftRef.trim() || undefined,
                          })
                        }
                        className="cursor-pointer rounded-[6px] bg-[#173812] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c]"
                      >
                        Confirm Received
                      </button>
                    )}

                    {isAdmin && (
                      <>
                        <button
                          type="button"
                          disabled={!draftRef.trim()}
                          onClick={() =>
                            onConfirmPaymentSide(pay.id, {
                              actor: 'ADMIN',
                              action: 'CONFIRM',
                              method: draftMethod,
                              transactionRef: draftRef.trim(),
                            })
                          }
                          className="cursor-pointer rounded-[6px] bg-[#173812] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#102a0c] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          Admin Verify Paid
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onConfirmPaymentSide(pay.id, {
                              actor: 'ADMIN',
                              action: 'REFUND',
                            })
                          }
                          className="cursor-pointer rounded-[6px] border border-[#dcebdd] px-3 py-2 text-[12.5px] font-medium text-[#324630] hover:bg-[#f4fbf3]"
                        >
                          Mark Refunded
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        onConfirmPaymentSide(pay.id, {
                          actor: isAdmin ? 'ADMIN' : isPro ? 'PROFESSIONAL' : 'USER',
                          action: 'DISPUTE',
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-rose-200 px-3 py-2 text-[12.5px] font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Flag Issue
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
