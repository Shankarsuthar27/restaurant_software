import React, { useEffect, useState } from 'react';
import { History, Search, Star } from 'lucide-react';
import { useHospitality } from '../store/HospitalityStore';
import type { Customer } from '../types';
import { Button, Input, Modal, Select } from './ui';

export const CustomerModal: React.FC<{
  open: boolean;
  onClose: () => void;
  initialCustomer?: Customer;
  onSelect?: (customer: Customer) => void;
}> = ({ open, onClose, initialCustomer, onSelect }) => {
  const { state, upsertCustomer } = useHospitality();
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [gstNo, setGstNo] = useState('');
  const [address, setAddress] = useState('');
  const [email, setEmail] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [anniversaryDate, setAnniversaryDate] = useState('');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male');
  const [preferences, setPreferences] = useState('');
  const [vipFlag, setVipFlag] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialCustomer) {
      setMobile(initialCustomer.mobile);
      setName(initialCustomer.name);
      setGstNo(initialCustomer.gstNo);
      setAddress(initialCustomer.address);
      setEmail(initialCustomer.email);
      setBirthDate(initialCustomer.birthDate);
      setAnniversaryDate(initialCustomer.anniversaryDate);
      setGender(initialCustomer.gender);
      setPreferences(initialCustomer.preferences);
      setVipFlag(initialCustomer.vipFlag);
    } else {
      resetForm();
    }
    setError('');
  }, [open, initialCustomer]);

  const resetForm = () => {
    setMobile('');
    setName('');
    setGstNo('');
    setAddress('');
    setEmail('');
    setBirthDate('');
    setAnniversaryDate('');
    setGender('male');
    setPreferences('');
    setVipFlag(false);
    setError('');
  };

  const matches =
    mobile.trim().length >= 3
      ? state.customers.filter(
          (c) => c.mobile.includes(mobile.trim()) || c.name.toLowerCase().includes(mobile.trim().toLowerCase())
        )
      : [];

  const fillFromExisting = (c: Customer) => {
    setMobile(c.mobile);
    setName(c.name);
    setGstNo(c.gstNo);
    setAddress(c.address);
    setEmail(c.email);
    setBirthDate(c.birthDate);
    setAnniversaryDate(c.anniversaryDate);
    setGender(c.gender);
    setPreferences(c.preferences);
    setVipFlag(c.vipFlag);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mobile.trim() || !name.trim()) {
      setError('Mobile number and full name are required.');
      return;
    }
    const saved = upsertCustomer({
      id: initialCustomer?.id,
      mobile,
      name,
      gstNo,
      address,
      email,
      birthDate,
      anniversaryDate,
      gender,
      preferences,
      vipFlag,
    });
    onSelect?.(saved);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={initialCustomer ? 'Edit Customer' : 'Add Customer'} subtitle="Restaurant customer profile" size="md">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="relative">
          <Input
            label="Mobile Number *"
            placeholder="Search by mobile or enter new 10-digit number"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            required
          />
          {matches.length > 0 && !initialCustomer && (
            <div className="mt-1 border border-[var(--color-border)] rounded-lg bg-[var(--color-surface)] p-1.5 max-h-32 overflow-y-auto">
              <div className="text-[11px] font-medium text-[var(--color-text-muted)] px-2 pb-1 flex items-center gap-1">
                <Search className="w-3 h-3" /> Existing matches (click to select)
              </div>
              {matches.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => fillFromExisting(c)}
                  className="w-full text-left px-2 py-1.5 text-xs rounded hover:bg-[var(--color-bg)] flex items-center justify-between cursor-pointer"
                >
                  <span className="font-medium flex items-center gap-1">
                    {c.vipFlag && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                    {c.name} ({c.mobile})
                  </span>
                  <span className="text-[var(--color-text-muted)] flex items-center gap-1">
                    <History className="w-3 h-3" /> {c.loyaltyPoints} pts
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Full Name *" placeholder="Customer name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="GSTIN (Optional)" placeholder="08AABCS1429B1Z5" value={gstNo} onChange={(e) => setGstNo(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input label="Email" type="email" placeholder="guest@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Address" placeholder="Street, locality, city" value={address} onChange={(e) => setAddress(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input label="Birth Date" type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          <Input label="Anniversary" type="date" value={anniversaryDate} onChange={(e) => setAnniversaryDate(e.target.value)} />
          <Select label="Gender" value={gender} onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </div>

        <Input label="Preferences / Notes" placeholder="Jain meals, preferred seating, corporate billing..." value={preferences} onChange={(e) => setPreferences(e.target.value)} />

        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input type="checkbox" checked={vipFlag} onChange={(e) => setVipFlag(e.target.checked)} className="rounded" />
          Mark as VIP Guest / Priority Regular
        </label>

        {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}

        <div className="flex justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
          <Button variant="ghost" onClick={resetForm}>
            Reset
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Save Profile</Button>
        </div>
      </form>
    </Modal>
  );
};

