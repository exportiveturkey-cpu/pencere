import React, { useState } from 'react';
import { BankAccount, BankCurrency, CompanyBankInfo, Language } from '../types';
import { Building2, Landmark, Plus, Trash2, Check, X, FileText, PencilLine } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

export const COMPANY_BANK_INFO_STORAGE_KEY = 'alucraft_company_bank_info';
export const SHOW_BANK_INFO_STORAGE_KEY = 'alucraft_show_bank_info';

export const DEFAULT_COMPANY_BANK_INFO: CompanyBankInfo = {
  companyName: '',
  address: '',
  phone: '',
  email: '',
  taxOffice: '',
  taxNumber: '',
  accountHolder: '',
  paymentTerms: '',
  deliveryTerms: '',
  validityDays: '',
  accounts: [],
};

export function loadCompanyBankInfo(): CompanyBankInfo {
  try {
    const raw = localStorage.getItem(COMPANY_BANK_INFO_STORAGE_KEY);
    if (!raw) return DEFAULT_COMPANY_BANK_INFO;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_COMPANY_BANK_INFO,
      ...parsed,
      accounts: Array.isArray(parsed?.accounts) ? parsed.accounts : [],
    };
  } catch {
    return DEFAULT_COMPANY_BANK_INFO;
  }
}

export function saveCompanyBankInfo(info: CompanyBankInfo): void {
  try {
    localStorage.setItem(COMPANY_BANK_INFO_STORAGE_KEY, JSON.stringify(info));
  } catch {}
}

export function hasAnyCompanyDetails(info: CompanyBankInfo): boolean {
  return Boolean(
    info.companyName?.trim() ||
    info.address?.trim() ||
    info.phone?.trim() ||
    info.email?.trim() ||
    info.taxOffice?.trim() ||
    info.taxNumber?.trim()
  );
}

export function hasAnyBankOrTermsDetails(info: CompanyBankInfo): boolean {
  const hasAccounts = info.accounts.some(a => a.bankName?.trim() || a.iban?.trim() || a.accountNo?.trim());
  return Boolean(
    hasAccounts ||
    info.accountHolder?.trim() ||
    info.paymentTerms?.trim() ||
    info.deliveryTerms?.trim() ||
    info.validityDays?.trim()
  );
}

const CURRENCY_BADGE_STYLES: Record<BankCurrency, string> = {
  TRY: 'bg-rose-50 text-rose-700 border-rose-200',
  USD: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EUR: 'bg-blue-50 text-blue-700 border-blue-200',
  GBP: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

interface CompanyBankEditorProps {
  info: CompanyBankInfo;
  onSave: (info: CompanyBankInfo) => void;
  onClose: () => void;
  lang: Language;
}

export const CompanyBankEditor: React.FC<CompanyBankEditorProps> = ({
  info,
  onSave,
  onClose,
  lang,
}) => {
  const isTr = lang === 'tr';
  const [draft, setDraft] = useState<CompanyBankInfo>(() => ({
    ...info,
    accounts: info.accounts.map(a => ({ ...a })),
  }));
  const [savedNotice, setSavedNotice] = useState(false);

  const updateField = <K extends keyof CompanyBankInfo>(key: K, value: CompanyBankInfo[K]) => {
    setDraft(prev => {
      const next = { ...prev, [key]: value };
      onSave(next);
      return next;
    });
  };

  const handleAddAccount = (currency: BankCurrency = 'TRY') => {
    const newAcc: BankAccount = {
      id: uuidv4(),
      bankName: '',
      branch: '',
      currency,
      iban: '',
      accountNo: '',
      swiftCode: '',
    };
    updateField('accounts', [...draft.accounts, newAcc]);
  };

  const handleUpdateAccount = (id: string, patch: Partial<BankAccount>) => {
    updateField(
      'accounts',
      draft.accounts.map(a => (a.id === id ? { ...a, ...patch } : a))
    );
  };

  const handleRemoveAccount = (id: string) => {
    updateField(
      'accounts',
      draft.accounts.filter(a => a.id !== id)
    );
  };

  const handleDone = () => {
    onSave(draft);
    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      onClose();
    }, 500);
  };

  return (
    <div className="mb-6 bg-slate-900 border border-slate-700 rounded-[2rem] p-5 sm:p-6 shadow-2xl print:hidden animate-in fade-in slide-in-from-top-2 duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/15 text-amber-400 rounded-xl border border-amber-500/20">
            <Landmark size={18} />
          </div>
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">
              {isTr ? 'Firma, Banka & Proforma Bilgileri' : 'Company, Bank & Proforma Details'}
            </h3>
            <p className="text-[11px] text-slate-400">
              {isTr
                ? 'Bir kez girildiğinde tüm teklif ve proforma PDF çıktılarınızda otomatik görünür.'
                : 'Saved automatically and displayed across all your quote & proforma PDF prints.'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDone}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition cursor-pointer"
          >
            <Check size={14} />
            {savedNotice ? (isTr ? 'Kaydedildi' : 'Saved') : (isTr ? 'Kaydet ve Kapat' : 'Save & Close')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition cursor-pointer"
            title={isTr ? 'Kapat' : 'Close'}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Company Info + Terms */}
        <div className="xl:col-span-5 space-y-5">
          {/* Company */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-slate-200 uppercase tracking-wider">
              <Building2 size={14} className="text-blue-400" />
              {isTr ? 'Firma Künyesi' : 'Company Profile'}
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {isTr ? 'Firma Unvanı' : 'Company Legal Name'}
                </label>
                <input
                  type="text"
                  value={draft.companyName || ''}
                  onChange={e => updateField('companyName', e.target.value)}
                  placeholder={isTr ? 'Örn: ABC Alüminyum Yapı Sistemleri Ltd. Şti.' : 'e.g. ABC Aluminum Systems Ltd.'}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'Vergi Dairesi' : 'Tax Office'}
                  </label>
                  <input
                    type="text"
                    value={draft.taxOffice || ''}
                    onChange={e => updateField('taxOffice', e.target.value)}
                    placeholder={isTr ? 'Örn: İkitelli V.D.' : 'Tax office'}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'Vergi / Mersis No' : 'Tax / VAT ID'}
                  </label>
                  <input
                    type="text"
                    value={draft.taxNumber || ''}
                    onChange={e => updateField('taxNumber', e.target.value)}
                    placeholder={isTr ? '10 haneli VKN' : 'VAT Number'}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white font-mono placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {isTr ? 'Adres' : 'Address'}
                </label>
                <textarea
                  rows={2}
                  value={draft.address || ''}
                  onChange={e => updateField('address', e.target.value)}
                  placeholder={isTr ? 'OSB / Cadde / No / İlçe / İl / Ülke' : 'Street, City, Country'}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'Telefon' : 'Phone'}
                  </label>
                  <input
                    type="text"
                    value={draft.phone || ''}
                    onChange={e => updateField('phone', e.target.value)}
                    placeholder="+90 212 000 00 00"
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'E-posta' : 'Email'}
                  </label>
                  <input
                    type="email"
                    value={draft.email || ''}
                    onChange={e => updateField('email', e.target.value)}
                    placeholder="info@firma.com"
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Proforma Terms */}
          <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-slate-200 uppercase tracking-wider">
              <FileText size={14} className="text-indigo-400" />
              {isTr ? 'Ödeme & Teslim Şartları' : 'Payment & Delivery Terms'}
            </div>
            <div className="space-y-2.5">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                  {isTr ? 'Ödeme Şartı' : 'Payment Terms'}
                </label>
                <input
                  type="text"
                  value={draft.paymentTerms || ''}
                  onChange={e => updateField('paymentTerms', e.target.value)}
                  placeholder={isTr ? 'Örn: %50 siparişte, %50 sevkiyat öncesi' : 'e.g. 50% deposit, 50% before shipment'}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'Teslim Şekli / Süresi' : 'Delivery / Lead Time'}
                  </label>
                  <input
                    type="text"
                    value={draft.deliveryTerms || ''}
                    onChange={e => updateField('deliveryTerms', e.target.value)}
                    placeholder={isTr ? 'Örn: EXW / 3-4 Hafta' : 'e.g. EXW / 3-4 Weeks'}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                    {isTr ? 'Teklif Geçerlilik' : 'Validity'}
                  </label>
                  <input
                    type="text"
                    value={draft.validityDays || ''}
                    onChange={e => updateField('validityDays', e.target.value)}
                    placeholder={isTr ? 'Örn: 15 Gün' : 'e.g. 15 Days'}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Bank Accounts */}
        <div className="xl:col-span-7 bg-slate-950/70 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-200 uppercase tracking-wider">
              <Landmark size={14} className="text-amber-400" />
              {isTr ? 'Banka Hesap Bilgileri (IBAN / SWIFT)' : 'Bank Accounts (IBAN / SWIFT)'}
            </div>
            <div className="flex items-center gap-1.5">
              {(['TRY', 'USD', 'EUR'] as BankCurrency[]).map(curr => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => handleAddAccount(curr)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-black transition cursor-pointer"
                >
                  <Plus size={11} />
                  {curr}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
              {isTr ? 'Hesap Sahibi (Lehtar Adı)' : 'Account Holder / Beneficiary'}
            </label>
            <input
              type="text"
              value={draft.accountHolder || ''}
              onChange={e => updateField('accountHolder', e.target.value)}
              placeholder={
                draft.companyName?.trim()
                  ? draft.companyName
                  : isTr
                    ? 'Boş bırakılırsa Firma Unvanı kullanılır'
                    : 'Defaults to Company Legal Name if empty'
              }
              className="w-full bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 outline-none"
            />
          </div>

          {draft.accounts.length === 0 ? (
            <div className="flex-1 min-h-[180px] border border-dashed border-slate-700 rounded-2xl flex flex-col items-center justify-center p-6 text-center gap-3">
              <Landmark size={28} className="text-slate-600" />
              <div className="text-xs text-slate-400">
                {isTr
                  ? 'Henüz banka hesabı eklenmedi. TL, USD veya EUR hesabı ekleyerek başlayın.'
                  : 'No bank accounts added yet. Add a TRY, USD, or EUR account to get started.'}
              </div>
              <button
                type="button"
                onClick={() => handleAddAccount('TRY')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition cursor-pointer"
              >
                <Plus size={14} />
                {isTr ? 'Banka Hesabı Ekle' : 'Add Bank Account'}
              </button>
            </div>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {draft.accounts.map((acc, idx) => (
                <div
                  key={acc.id}
                  className="bg-slate-900 border border-slate-700/80 rounded-xl p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
                        {isTr ? `Hesap #${idx + 1}` : `Account #${idx + 1}`}
                      </span>
                      <select
                        value={acc.currency}
                        onChange={e =>
                          handleUpdateAccount(acc.id, { currency: e.target.value as BankCurrency })
                        }
                        className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-0.5 text-[11px] font-black text-amber-400 outline-none cursor-pointer"
                      >
                        <option value="TRY">TRY (₺)</option>
                        <option value="USD">USD ($)</option>
                        <option value="EUR">EUR (€)</option>
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveAccount(acc.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                      title={isTr ? 'Hesabı Sil' : 'Remove Account'}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-0.5">
                        {isTr ? 'Banka Adı' : 'Bank Name'}
                      </label>
                      <input
                        type="text"
                        value={acc.bankName}
                        onChange={e => handleUpdateAccount(acc.id, { bankName: e.target.value })}
                        placeholder={isTr ? 'Örn: Garanti BBVA, Ziraat, İş Bankası' : 'e.g. Garanti BBVA'}
                        className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-0.5">
                        {isTr ? 'Şube / Kod' : 'Branch / Code'}
                      </label>
                      <input
                        type="text"
                        value={acc.branch || ''}
                        onChange={e => handleUpdateAccount(acc.id, { branch: e.target.value })}
                        placeholder={isTr ? 'Örn: İkitelli OSB / 1234' : 'Branch name / code'}
                        className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-0.5">
                      IBAN
                    </label>
                    <input
                      type="text"
                      value={acc.iban}
                      onChange={e =>
                        handleUpdateAccount(acc.id, { iban: e.target.value.toUpperCase() })
                      }
                      placeholder="TR00 0000 0000 0000 0000 0000 00"
                      className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-white tracking-wider placeholder:text-slate-600 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-0.5">
                        {isTr ? 'Hesap No (Opsiyonel)' : 'Account No (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={acc.accountNo || ''}
                        onChange={e => handleUpdateAccount(acc.id, { accountNo: e.target.value })}
                        placeholder="—"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white placeholder:text-slate-600 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[9.5px] font-bold text-slate-400 uppercase mb-0.5">
                        {isTr ? 'SWIFT / BIC (İhracat için)' : 'SWIFT / BIC (Optional)'}
                      </label>
                      <input
                        type="text"
                        value={acc.swiftCode || ''}
                        onChange={e =>
                          handleUpdateAccount(acc.id, {
                            swiftCode: e.target.value.toUpperCase(),
                          })
                        }
                        placeholder="Örn: TGBATRISXXX"
                        className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white tracking-wider placeholder:text-slate-600 outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ProformaBankSectionProps {
  info: CompanyBankInfo;
  show: boolean;
  onEdit: () => void;
  lang: Language;
}

export const ProformaBankSection: React.FC<ProformaBankSectionProps> = ({
  info,
  show,
  onEdit,
  lang,
}) => {
  const isTr = lang === 'tr';
  if (!show) return null;

  const validAccounts = info.accounts.filter(
    a => a.bankName?.trim() || a.iban?.trim() || a.accountNo?.trim()
  );
  const beneficiary = info.accountHolder?.trim() || info.companyName?.trim() || '';
  const hasTerms = Boolean(
    info.paymentTerms?.trim() || info.deliveryTerms?.trim() || info.validityDays?.trim()
  );
  const hasContent = validAccounts.length > 0 || hasTerms;

  if (!hasContent) {
    return (
      <div className="mt-10 border-2 border-dashed border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/70 print:hidden">
        <div className="flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Landmark size={18} />
          </div>
          <div>
            <div className="text-xs font-black text-slate-800 uppercase tracking-wider">
              {isTr ? 'Firma & Banka Bilgileri (Proforma)' : 'Company & Bank Details (Proforma)'}
            </div>
            <div className="text-[11px] text-slate-500">
              {isTr
                ? 'IBAN, SWIFT, firma künyesi ve ödeme şartlarını ekleyerek bu teklifi tam bir proformaya dönüştürebilirsiniz.'
                : 'Add IBAN, SWIFT, company details, and payment terms to complete this proforma invoice.'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shrink-0 cursor-pointer"
        >
          <Plus size={14} />
          {isTr ? 'Banka Bilgisi Ekle' : 'Add Bank Details'}
        </button>
      </div>
    );
  }

  return (
    <section className="mt-10 border border-slate-300 bg-slate-50/70 rounded-2xl p-5 print:p-4 print:mt-6 print:rounded-xl print:break-inside-avoid break-inside-avoid">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3.5 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <Landmark size={15} className="text-slate-700 shrink-0" />
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
            {isTr ? 'Banka & Ödeme Bilgileri' : 'Bank & Payment Details'}
          </h3>
        </div>
        <div className="flex items-center gap-3">
          {beneficiary && (
            <div className="text-[11px] text-slate-600">
              <span className="font-bold uppercase text-[9.5px] tracking-wider text-slate-400 mr-1.5">
                {isTr ? 'Hesap Sahibi:' : 'Beneficiary:'}
              </span>
              <span className="font-black text-slate-900">{beneficiary}</span>
            </div>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-[10px] font-bold text-slate-700 transition print:hidden cursor-pointer"
          >
            <PencilLine size={11} />
            {isTr ? 'Düzenle' : 'Edit'}
          </button>
        </div>
      </div>

      {validAccounts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-3">
          {validAccounts.map(acc => (
            <div
              key={acc.id}
              className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 print:border-slate-300"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-slate-900 truncate">
                  {acc.bankName || (isTr ? 'Banka Hesabı' : 'Bank Account')}
                  {acc.branch && (
                    <span className="font-medium text-slate-500 ml-1.5 text-[10.5px]">
                      • {acc.branch}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[9.5px] font-black px-2 py-0.5 rounded-full border shrink-0 ${
                    CURRENCY_BADGE_STYLES[acc.currency] || CURRENCY_BADGE_STYLES.TRY
                  }`}
                >
                  {acc.currency}
                </span>
              </div>

              {acc.iban && (
                <div className="text-[11px] sm:text-xs font-mono font-bold text-slate-900 tracking-wide break-all">
                  <span className="text-[9.5px] font-sans font-bold text-slate-400 uppercase mr-1.5">
                    IBAN:
                  </span>
                  {acc.iban}
                </div>
              )}

              {(acc.accountNo || acc.swiftCode) && (
                <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[10.5px] text-slate-600 pt-0.5 border-t border-dashed border-slate-200">
                  {acc.accountNo && (
                    <span>
                      <span className="font-bold text-slate-400 uppercase mr-1">
                        {isTr ? 'Hesap No:' : 'Account:'}
                      </span>
                      <span className="font-mono font-semibold text-slate-800">{acc.accountNo}</span>
                    </span>
                  )}
                  {acc.swiftCode && (
                    <span>
                      <span className="font-bold text-slate-400 uppercase mr-1">SWIFT:</span>
                      <span className="font-mono font-semibold text-slate-800">{acc.swiftCode}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {hasTerms && (
        <div
          className={`grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-3 text-[11px] ${
            validAccounts.length > 0 ? 'mt-3 pt-3 border-t border-slate-200' : ''
          }`}
        >
          {info.paymentTerms?.trim() && (
            <div>
              <span className="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                {isTr ? 'Ödeme Şartı' : 'Payment Terms'}
              </span>
              <span className="font-bold text-slate-800">{info.paymentTerms}</span>
            </div>
          )}
          {info.deliveryTerms?.trim() && (
            <div>
              <span className="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                {isTr ? 'Teslim Şekli / Süresi' : 'Delivery Terms'}
              </span>
              <span className="font-bold text-slate-800">{info.deliveryTerms}</span>
            </div>
          )}
          {info.validityDays?.trim() && (
            <div>
              <span className="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                {isTr ? 'Teklif Geçerlilik' : 'Quote Validity'}
              </span>
              <span className="font-bold text-slate-800">{info.validityDays}</span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
