import React, { useState } from 'react';
import {
  CreditCard,
  Building,
  Smartphone,
  ShieldCheck,
  X,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Copy,
  ExternalLink
} from 'lucide-react';
import { api } from '../../lib/api.ts';
import { generatePaymentReceipt } from '../../lib/pdfGenerator.ts';

interface PaystackModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: {
    id: string;
    invoice_number: string;
    total_amount: number;
    balance: number;
    session_name?: string;
  };
  student: {
    id: string;
    full_name: string;
    email: string;
    matric_number: string;
  };
  onPaymentSuccess: (receiptNumber: string) => void;
}

export const PaystackModal: React.FC<PaystackModalProps> = ({
  isOpen,
  onClose,
  invoice,
  student,
  onPaymentSuccess,
}) => {
  const [channel, setChannel] = useState<'card' | 'bank' | 'ussd'>('card');
  const [cardNumber, setCardNumber] = useState('4084 0000 0000 1111');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [pin, setPin] = useState('1234');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'details' | 'otp' | 'processing' | 'success'>('details');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receiptData, setReceiptData] = useState<any>(null);

  if (!isOpen) return null;

  const handlePayCard = () => {
    setError(null);
    if (!cardNumber || !expiry || !cvv) {
      setError('Please provide valid card details');
      return;
    }
    // Simulate 3D Secure / OTP step
    setStep('otp');
  };

  const handleVerifyOtpAndProcess = async () => {
    setError(null);
    setLoading(true);
    setStep('processing');

    try {
      // Call backend to verify and record transaction securely in SQLite
      const response = await api.payFees({
        invoice_id: invoice.id,
        amount: invoice.balance,
        payment_method: 'Paystack Sandbox (Card)',
        channel: 'card',
      });

      // Fetch receipt details for instant preview/PDF
      const receipt = await api.getReceipt(response.receipt_number);
      setReceiptData(receipt);
      setStep('success');
      onPaymentSuccess(response.receipt_number);
    } catch (err: any) {
      setError(err.message || 'Payment verification failed');
      setStep('details');
    } finally {
      setLoading(false);
    }
  };

  const handleSimulateBankTransfer = async () => {
    setError(null);
    setLoading(true);
    setStep('processing');

    try {
      const response = await api.payFees({
        invoice_id: invoice.id,
        amount: invoice.balance,
        payment_method: 'Paystack Sandbox (Virtual Account)',
        channel: 'bank_transfer',
      });
      const receipt = await api.getReceipt(response.receipt_number);
      setReceiptData(receipt);
      setStep('success');
      onPaymentSuccess(response.receipt_number);
    } catch (err: any) {
      setError(err.message || 'Transfer verification failed');
      setStep('details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-200">
        {/* Gateway Header */}
        <div className="bg-slate-950 px-6 py-4 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-sm border border-emerald-500/30">
              P
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-wide">Paystack Checkout</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/30 uppercase font-mono font-bold">
                  Sandbox Test
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[240px]">{student.email}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Amount Banner */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Payable</p>
            <p className="text-xl font-black text-slate-900 font-mono">
              ₦{Number(invoice.balance).toLocaleString('en-NG', { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] text-slate-400">Invoice RRR</p>
            <p className="text-xs font-mono font-bold text-slate-700">{invoice.invoice_number}</p>
          </div>
        </div>

        {/* Body content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {step === 'details' && (
            <div>
              {/* Payment Channel Tabs */}
              <div className="grid grid-cols-3 gap-2 mb-5">
                <button
                  type="button"
                  onClick={() => setChannel('card')}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                    channel === 'card'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CreditCard className="w-4 h-4 mb-1 text-emerald-600" />
                  <span>Debit Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('bank')}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                    channel === 'bank'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building className="w-4 h-4 mb-1 text-emerald-600" />
                  <span>Transfer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setChannel('ussd')}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border text-xs font-semibold transition-all ${
                    channel === 'ussd'
                      ? 'border-emerald-600 bg-emerald-50/50 text-emerald-800 shadow-xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-4 h-4 mb-1 text-emerald-600" />
                  <span>USSD Code</span>
                </button>
              </div>

              {/* Channel: Card */}
              {channel === 'card' && (
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Card Number (Sandbox Test Card)
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="text"
                        value={expiry}
                        onChange={(e) => setExpiry(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        CVV / CVC
                      </label>
                      <input
                        type="password"
                        maxLength={3}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Card 4-digit PIN
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                    />
                  </div>

                  <button
                    onClick={handlePayCard}
                    className="w-full mt-3 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Pay ₦{Number(invoice.balance).toLocaleString('en-NG')}</span>
                  </button>
                </div>
              )}

              {/* Channel: Bank Transfer */}
              {channel === 'bank' && (
                <div className="space-y-4 text-center">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left">
                    <p className="text-xs text-slate-500 mb-1 font-medium">Virtual Bank Account Details</p>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-xs font-semibold text-slate-600">Bank Name:</span>
                      <span className="text-xs font-bold text-slate-900">Wema Bank / Paystack Titan</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-xs font-semibold text-slate-600">Account Number:</span>
                      <span className="text-sm font-mono font-extrabold text-emerald-800">9920148812</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-xs font-semibold text-slate-600">Beneficiary:</span>
                      <span className="text-xs font-bold text-slate-900">FUTAS BURSARY / {student.matric_number}</span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500">
                    Use your mobile bank app to transfer the exact amount. In sandbox mode, click the button below to simulate confirmed transfer.
                  </p>

                  <button
                    onClick={handleSimulateBankTransfer}
                    className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>I Have Sent ₦{Number(invoice.balance).toLocaleString('en-NG')}</span>
                  </button>
                </div>
              )}

              {/* Channel: USSD */}
              {channel === 'ussd' && (
                <div className="space-y-4 text-center">
                  <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200">
                    <p className="text-xs text-amber-900 font-semibold mb-1">Dial USSD String</p>
                    <p className="text-lg font-mono font-bold text-slate-900 tracking-wider">
                      *737*000*9812401#
                    </p>
                    <p className="text-[11px] text-amber-700 mt-1">Guaranty Trust Bank (GTBank) USSD</p>
                  </div>

                  <button
                    onClick={handleSimulateBankTransfer}
                    className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors"
                  >
                    Simulate USSD Confirmation
                  </button>
                </div>
              )}
            </div>
          )}

          {/* OTP Step */}
          {step === 'otp' && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-900">Enter Card OTP</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  A sandbox OTP has been generated for testing. Enter <strong>123456</strong> below:
                </p>
              </div>

              <div>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  className="w-full text-center tracking-widest text-lg font-mono py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-600 focus:outline-hidden"
                />
              </div>

              <button
                onClick={handleVerifyOtpAndProcess}
                disabled={loading}
                className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow-md transition-colors flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>Authorize Payment</span>
              </button>
            </div>
          )}

          {/* Processing Screen */}
          {step === 'processing' && (
            <div className="py-8 text-center space-y-3">
              <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto" />
              <h4 className="text-sm font-bold text-slate-900">Verifying Transaction Reference...</h4>
              <p className="text-xs text-slate-500">
                Securing server-side callback and updating University Bursary ledger.
              </p>
            </div>
          )}

          {/* Success Screen */}
          {step === 'success' && receiptData && (
            <div className="text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-base font-bold text-slate-900">Payment Successful!</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Your payment of <strong>₦{Number(invoice.balance).toLocaleString('en-NG')}</strong> has been confirmed.
                </p>
                <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-left font-mono text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Receipt No:</span>
                    <span className="font-bold text-emerald-800">{receiptData.receipt_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Payment Ref:</span>
                    <span className="text-slate-700">{receiptData.payment_reference}</span>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => generatePaymentReceipt(receiptData)}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Download Bursary Receipt (PDF)</span>
                </button>
                <button
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <Lock className="w-3 h-3 text-emerald-600" />
            256-bit TLS Encrypted
          </span>
          <span>Paystack Certified</span>
        </div>
      </div>
    </div>
  );
};
