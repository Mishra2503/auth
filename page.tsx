"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Shield,
  Building2,
  RefreshCw,
  Loader2,
  ChevronLeft,
  PartyPopper,
} from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { maskEmail, maskPhone } from "@/lib/auth-validators";

/* ── OTP Input Component ── */
function OtpInput({
  length = 6,
  value,
  onChange,
  disabled,
  error,
}: {
  length?: number;
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
  error?: boolean;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (idx: number, char: string) => {
    if (!/^\d*$/.test(char)) return;
    const arr = value.split("");
    arr[idx] = char.slice(-1);
    const next = arr.join("").slice(0, length);
    onChange(next);
    if (char && idx < length - 1) {
      refs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !value[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    onChange(pasted);
    const focusIdx = Math.min(pasted.length, length - 1);
    refs.current[focusIdx]?.focus();
  };

  return (
    <div className="flex gap-2 sm:gap-3 justify-center">
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ""}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold rounded-lg border-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-slate-100 disabled:text-slate-400 ${
            error
              ? "border-red-300 bg-red-50/50 text-red-600"
              : value[i]
              ? "border-primary bg-primary/5 text-primary"
              : "border-slate-300 bg-white text-slate-900"
          }`}
          aria-label={`Digit ${i + 1}`}
        />
      ))}
    </div>
  );
}

/* ── Countdown hook ── */
function useCountdown(initial: number) {
  const [seconds, setSeconds] = useState(initial);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!isActive || seconds <= 0) return;
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [isActive, seconds]);

  const reset = useCallback(() => {
    setSeconds(initial);
    setIsActive(true);
  }, [initial]);

  return { seconds, isExpired: seconds <= 0, reset };
}

/* ── Verify Page ── */
export default function VerifyPage() {
  const router = useRouter();
  const {
    pendingUser,
    verifyEmail,
    verifyPhone,
    sendEmailOtp,
    sendPhoneOtp,
    isAuthenticated,
  } = useAuth();

  const [emailOtp, setEmailOtp] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const emailTimer = useCountdown(60);
  const phoneTimer = useCountdown(60);

  // If already authenticated, redirect
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/");
    }
  }, [isAuthenticated, router]);

  // If no pending user, redirect to signup
  useEffect(() => {
    if (!pendingUser && !isAuthenticated) {
      router.push("/auth/signup");
    }
  }, [pendingUser, isAuthenticated, router]);

  // Auto-verify when 6 digits entered
  useEffect(() => {
    if (emailOtp.length === 6 && !emailVerified) {
      handleVerifyEmail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emailOtp]);

  useEffect(() => {
    if (phoneOtp.length === 6 && !phoneVerified) {
      handleVerifyPhone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phoneOtp]);

  // Both verified → show success → redirect
  useEffect(() => {
    if (emailVerified && phoneVerified && !showSuccess) {
      setShowSuccess(true);
      setTimeout(() => {
        router.push("/");
      }, 2500);
    }
  }, [emailVerified, phoneVerified, showSuccess, router]);

  const handleVerifyEmail = async () => {
    setVerifyingEmail(true);
    setEmailError("");
    const ok = await verifyEmail(emailOtp);
    if (ok) {
      setEmailVerified(true);
    } else {
      setEmailError("Invalid OTP. Please check and try again.");
      setEmailOtp("");
    }
    setVerifyingEmail(false);
  };

  const handleVerifyPhone = async () => {
    setVerifyingPhone(true);
    setPhoneError("");
    const ok = await verifyPhone(phoneOtp);
    if (ok) {
      setPhoneVerified(true);
    } else {
      setPhoneError("Invalid OTP. Please check and try again.");
      setPhoneOtp("");
    }
    setVerifyingPhone(false);
  };

  const handleResendEmail = async () => {
    await sendEmailOtp();
    emailTimer.reset();
    setEmailOtp("");
    setEmailError("");
  };

  const handleResendPhone = async () => {
    await sendPhoneOtp();
    phoneTimer.reset();
    setPhoneOtp("");
    setPhoneError("");
  };

  if (!pendingUser) return null;

  /* ── Success Screen ── */
  if (showSuccess) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 animate-bounce">
            <PartyPopper size={36} className="text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Welcome to PrimeServe!
          </h1>
          <p className="text-slate-500 mb-2">
            Your account has been verified successfully.
          </p>
          <p className="text-sm text-slate-400">
            Redirecting you to the marketplace...
          </p>
          <div className="mt-6">
            <Loader2
              size={24}
              className="animate-spin text-primary mx-auto"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200">
        <Link
          href="/auth/signup"
          className="flex items-center gap-1 text-slate-600 text-sm hover:text-primary transition-colors"
        >
          <ChevronLeft size={18} />
          Back
        </Link>
        <Link href="/" className="flex items-center gap-1.5">
          <Building2 size={20} className="text-primary" />
          <span className="font-bold text-lg text-slate-900">
            Prime<span className="text-primary">Serve</span>
          </span>
        </Link>
        <div className="w-16" />
      </div>

      <div className="flex-1 flex items-start justify-center px-4 py-8 lg:py-16">
        <div className="w-full max-w-lg">
          {/* Header */}
          <div className="text-center mb-10">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Shield size={28} className="text-primary" />
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 mb-2">
              Verify your account
            </h1>
            <p className="text-slate-500 text-sm max-w-sm mx-auto">
              We&apos;ve sent a 6-digit verification code to your email and
              phone number. Enter both codes below.
            </p>
          </div>

          <div className="space-y-8">
            {/* ── EMAIL VERIFICATION ── */}
            <div
              className={`p-6 rounded-xl border-2 transition-all duration-300 ${
                emailVerified
                  ? "border-green-300 bg-green-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      emailVerified
                        ? "bg-green-100 text-green-600"
                        : "bg-blue-50 text-primary"
                    }`}
                  >
                    {emailVerified ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Mail size={20} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">
                      Email Verification
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sent to {maskEmail(pendingUser.email)}
                    </p>
                  </div>
                </div>
                {emailVerified && (
                  <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-1 rounded-full">
                    Verified ✓
                  </span>
                )}
              </div>

              {!emailVerified && (
                <>
                  <OtpInput
                    value={emailOtp}
                    onChange={setEmailOtp}
                    disabled={verifyingEmail}
                    error={!!emailError}
                  />

                  {emailError && (
                    <p className="mt-2 text-xs text-red-600 text-center flex items-center justify-center gap-1">
                      <XCircle size={12} />
                      {emailError}
                    </p>
                  )}

                  {verifyingEmail && (
                    <div className="mt-3 flex items-center justify-center gap-2 text-sm text-primary">
                      <Loader2 size={14} className="animate-spin" />
                      Verifying...
                    </div>
                  )}

                  <div className="mt-4 text-center">
                    {emailTimer.isExpired ? (
                      <button
                        onClick={handleResendEmail}
                        className="text-sm text-primary font-medium hover:text-primary-light transition-colors inline-flex items-center gap-1"
                      >
                        <RefreshCw size={14} />
                        Resend code
                      </button>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Resend code in{" "}
                        <span className="font-semibold text-slate-600">
                          {emailTimer.seconds}s
                        </span>
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* ── PHONE VERIFICATION ── */}
            <div
              className={`p-6 rounded-xl border-2 transition-all duration-300 ${
                phoneVerified
                  ? "border-green-300 bg-green-50/50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      phoneVerified
                        ? "bg-green-100 text-green-600"
                        : "bg-blue-50 text-primary"
                    }`}
                  >
                    {phoneVerified ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Phone size={20} />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 text-sm">
                      Phone Verification
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sent to {maskPhone(pendingUser.phone)}
                    </p>
                  </div>
                </div>
                {phoneVerified && (
                  <span className="text-xs font-semibold text-green-600 bg-green-100 px-2 py-1 rounded-full">
                    Verified ✓
                  </span>
                )}
              </div>

              {!phoneVerified && (
                <>
                  <OtpInput
                    value={phoneOtp}
                    onChange={setPhoneOtp}
                    disabled={verifyingPhone}
                    error={!!phoneError}
                  />

                  {phoneError && (
                    <p className="mt-2 text-xs text-red-600 text-center flex items-center justify-center gap-1">
                      <XCircle size={12} />
                      {phoneError}
                    </p>
                  )}

                  {verifyingPhone && (
                    <div className="mt-3 flex items-center justify-center gap-2 text-sm text-primary">
                      <Loader2 size={14} className="animate-spin" />
                      Verifying...
                    </div>
                  )}

                  <div className="mt-4 text-center">
                    {phoneTimer.isExpired ? (
                      <button
                        onClick={handleResendPhone}
                        className="text-sm text-primary font-medium hover:text-primary-light transition-colors inline-flex items-center gap-1"
                      >
                        <RefreshCw size={14} />
                        Resend code
                      </button>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Resend code in{" "}
                        <span className="font-semibold text-slate-600">
                          {phoneTimer.seconds}s
                        </span>
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Help text */}
          <div className="mt-8 p-4 bg-blue-50/50 rounded-lg border border-blue-100">
            <p className="text-xs text-slate-600 text-center leading-relaxed">
              <strong className="text-slate-700">Demo mode:</strong> Use OTP{" "}
              <code className="bg-white px-1.5 py-0.5 rounded text-primary font-bold">
                123456
              </code>{" "}
              for both email and phone verification.
              <br />
              In production, real OTPs are sent via SMS (Twilio/MSG91) and email
              (SendGrid/SES).
            </p>
          </div>

          {/* Progress */}
          <div className="mt-6 flex items-center justify-center gap-3 text-sm text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                size={16}
                className={
                  emailVerified ? "text-green-500" : "text-slate-300"
                }
              />
              Email
            </div>
            <div className="w-8 h-px bg-slate-200" />
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                size={16}
                className={
                  phoneVerified ? "text-green-500" : "text-slate-300"
                }
              />
              Phone
            </div>
            <div className="w-8 h-px bg-slate-200" />
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                size={16}
                className={
                  emailVerified && phoneVerified
                    ? "text-green-500"
                    : "text-slate-300"
                }
              />
              Complete
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
