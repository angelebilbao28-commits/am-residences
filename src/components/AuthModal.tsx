import { useState } from "react";
import { Lock, Mail, User as UserIcon, X, AlertCircle, CheckCircle2 } from "lucide-react";
import { supabase } from "../lib/supabase";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthenticated: () => void;
  contextMessage?: string;
}

export function AuthModal({
  isOpen,
  onClose,
  onAuthenticated,
  contextMessage,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [mobile, setMobile] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);

  if (!isOpen) return null;

  const ensureCustomerProfile = async (
    userId: string,
    userEmail: string,
    fName?: string,
    lName?: string,
    phone?: string
  ) => {
    const first = (fName ?? "").trim();
    const last = (lName ?? "").trim();
    const full = [first, last].filter(Boolean).join(" ");

    const { data: existing } = await supabase
      .from("customers")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();

    if (!existing) {
      await supabase.from("customers").upsert(
        {
          user_id: userId,
          email: userEmail,
          first_name: first,
          last_name: last,
          full_name: full,
          contact_number: (phone ?? "").trim(),
        },
        { onConflict: "user_id" }
      );
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { error: resendErr } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (resendErr) throw resendErr;
      setInfo(
        "Confirmation email resent. Please check your inbox and spam folder, then sign in."
      );
      setNeedsConfirmation(false);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to resend confirmation email."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsConfirmation(false);

    if (!email.trim() || !password) {
      setError("Please enter your email address and password.");
      return;
    }

    if (mode === "signup" && (!firstName.trim() || !lastName.trim())) {
      setError("Please enter your first and last name.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      if (mode === "signin") {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          });
        if (signInErr) {
          if (signInErr.message.toLowerCase().includes("email not confirmed")) {
            setNeedsConfirmation(true);
          }
          throw signInErr;
        }
        if (data.user) {
          const meta = data.user.user_metadata || {};
          await ensureCustomerProfile(
            data.user.id,
            data.user.email || email.trim(),
            meta.first_name,
            meta.last_name,
            meta.contact_number
          );
          onAuthenticated();
        }
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              first_name: firstName.trim(),
              last_name: lastName.trim(),
              contact_number: mobile.trim(),
            },
          },
        });
        if (signUpErr) throw signUpErr;

        if (data.session && data.user) {
          await ensureCustomerProfile(
            data.user.id,
            data.user.email || email.trim(),
            firstName,
            lastName,
            mobile
          );
          onAuthenticated();
        } else if (data.user) {
          setInfo(
            "Your buyer account has been created. Please check your email inbox to confirm your address, then click Sign In."
          );
          setMode("signin");
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Authentication failed.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D2427]/55 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6B8C2] shadow-2xl overflow-hidden animate-scale-in">
        <div className="bg-gradient-to-r from-[#FFF0F5] to-[#F9F6F0] px-6 py-5 border-b border-[#E6B8C2]/60 flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D87093]">
              AM Residences Client Portal
            </p>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-semibold text-[#2D2427] mt-0.5"
            >
              {mode === "signin"
                ? "Sign In to Continue"
                : "Create Buyer Account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="p-1.5 rounded-full text-[#8a7a7a] hover:text-[#880E4F] hover:bg-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {contextMessage && (
            <div className="mb-4 rounded-xl bg-[#FFF0F5] border border-[#E6B8C2] px-4 py-3 text-xs text-[#880E4F] leading-relaxed">
              {contextMessage}
            </div>
          )}

          <div className="flex rounded-xl bg-[#FFF0F5] p-1 mb-5 border border-[#E6B8C2]/60">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === "signin"
                  ? "bg-white text-[#880E4F] shadow-sm"
                  : "text-[#8a7a7a] hover:text-[#2D2427]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === "signup"
                  ? "bg-white text-[#880E4F] shadow-sm"
                  : "text-[#8a7a7a] hover:text-[#2D2427]"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-xs text-red-800 space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
              {needsConfirmation && (
                <button
                  type="button"
                  onClick={handleResendConfirmation}
                  className="text-[#880E4F] font-semibold underline hover:text-[#D87093]"
                >
                  Resend Confirmation Email
                </button>
              )}
            </div>
          )}

          {info && (
            <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      First Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-[#8a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Maria"
                        className="input-field pl-9"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#2D2427] mb-1">
                      Last Name
                    </label>
                    <input
                      type="text"
                      required
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Santos"
                      className="input-field"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2D2427] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="0917 123 4567"
                    className="input-field"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#2D2427] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="buyer@example.com"
                  className="input-field pl-9"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2D2427] mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8a7a7a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="input-field pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full mt-2 py-3 flex items-center justify-center gap-2"
            >
              {loading
                ? "Please wait..."
                : mode === "signin"
                ? "Sign In & Continue"
                : "Create Account & Continue"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
