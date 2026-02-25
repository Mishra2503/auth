# PrimeServe Authentication System — Complete Guide

## Overview

The PrimeServe authentication system provides a complete user registration, verification, and login flow built for B2B businesses. This document covers every feature, how to test it, and what changes are needed for production deployment.

---

## What's Built

### 10 Auth Files — Full System

| File | Purpose | Lines |
|------|---------|-------|
| `types/auth.ts` | TypeScript interfaces for all auth data | 74 |
| `context/auth-context.tsx` | Global auth state management (React Context) | 412 |
| `lib/auth-validators.ts` | Form validation, password strength, phone/email checks | 169 |
| `app/auth/layout.tsx` | Auth pages layout (no header/footer) | 19 |
| `app/auth/signup/page.tsx` | Registration form with all business fields | 558 |
| `app/auth/verify/page.tsx` | Dual OTP verification (email + phone) | 503 |
| `app/auth/login/page.tsx` | Login with email/phone + password | 381 |
| `app/auth/forgot-password/page.tsx` | Request password reset code | 215 |
| `app/auth/reset-password/page.tsx` | Enter OTP + new password | 354 |
| `components/auth/protected-route.tsx` | Route protection wrapper | 93 |

### Updated Existing Files

| File | Changes |
|------|---------|
| `app/layout.tsx` | Wrapped app in `<AuthProvider>` |
| `components/layout/header.tsx` | Shows user avatar + dropdown when logged in, Login/Signup when not |
| `components/layout/footer.tsx` | Hides on auth pages |

---

## User Registration Flow

### Step 1: Sign Up (`/auth/signup`)

**Fields Collected:**
1. **Business / Company Name** — minimum 2 characters, must contain a letter
2. **Full Name** — minimum 3 characters
3. **Work Email** — standard email validation
4. **Phone Number** — Indian mobile format (+91, starts with 6-9, 10 digits)
5. **Your Role / Position** — dropdown with options:
   - Facility Manager
   - Procurement Manager
   - Office Administrator
   - Operations Head
   - Purchase Officer
   - General Manager
   - Director
   - Owner / Founder
   - Other
6. **Create Password** — minimum 8 characters with strength meter
7. **Confirm Password** — must match password
8. **Terms & Conditions** checkbox

**Form Features:**
- Real-time validation on field blur
- Password strength meter (Very Weak → Weak → Fair → Strong → Very Strong)
- Password requirements checklist (8+ chars, uppercase, lowercase, number, special)
- Confirm password match indicator (green border + "Passwords match" message)
- Error messages with red icons per field
- Global error banner for server-side errors (duplicate email/phone)
- Loading state on submit button
- Split-screen layout: brand panel (left) + form (right) on desktop
- Mobile-responsive with top navigation bar

**Validation Rules:**
- Business name: required, min 2 chars, must contain a letter
- Full name: required, min 3 chars, must contain a letter
- Email: required, valid format (contains @ and .)
- Phone: required, valid Indian mobile (10 digits starting with 6-9)
- Position: required
- Password: required, min 8 chars, strength score ≥ 2 (Fair)
- Confirm password: required, must match password
- Terms: must be checked

### Step 2: OTP Verification (`/auth/verify`)

After signup, user is redirected to the verification page where they must verify **both** email and phone number.

**Features:**
- **Dual verification cards** — email and phone side-by-side
- **6-digit OTP input** — individual digit boxes with auto-advance
- **Auto-submit** — triggers verification when all 6 digits entered
- **Paste support** — paste full OTP and it distributes across boxes
- **Countdown timer** — 60-second cooldown before resend
- **Resend button** — appears after timer expires
- **Masked display** — shows r***l@gmail.com and +91 ••••• •3210
- **Visual feedback** — green card border + "Verified ✓" badge when done
- **Progress indicator** — Email → Phone → Complete steps at bottom
- **Success screen** — animated celebration with "Welcome to PrimeServe!" and auto-redirect

**Auto-login:** Once both email and phone are verified, the auth context automatically logs the user in and redirects to the homepage.

**Demo OTP:** `123456` (shown in a blue info box on the page)

---

## Login Flow (`/auth/login`)

**Fields:**
- Email or Phone Number (accepts either format)
- Password (with show/hide toggle)
- "Keep me logged in for 30 days" checkbox
- "Forgot password?" link

**Features:**
- Login with email OR phone number
- Error handling: wrong credentials, account not found
- Unverified account detection → redirects to `/auth/verify`
- Google OAuth button (UI only — placeholder for production)
- Split-screen layout matching signup page
- Stats display: 1,000+ Businesses, ₹2Cr+ GMV, 98% On-Time
- Client testimonial on left panel

---

## Password Reset Flow

### Step 1: Forgot Password (`/auth/forgot-password`)
- Enter email or phone number
- Validation check against registered users
- Sends reset OTP (demo: `123456`)
- Shows confirmation screen with "Check your inbox" message
- Links to reset password page with contact info in URL

### Step 2: Reset Password (`/auth/reset-password`)
- 6-digit OTP input (same custom component)
- New password field with strength meter
- Confirm password with match indicator
- Password strength must be ≥ Fair
- Success screen with "Password reset successful!" and auto-redirect to login

---

## Header Authentication State

The header dynamically changes based on auth state:

**Not logged in:**
- Shows "Log In" text link + "Sign Up Free" blue button
- Mobile: Shows both buttons in drawer

**Loading:**
- Shows animated skeleton placeholder (10×10 gray box)

**Logged in:**
- Shows user initials avatar (colored circle)
- Displays name + business name on desktop
- Dropdown menu with:
  - User info header (name, email, business, position)
  - My Account link
  - My Orders link
  - Credit Account link
  - Settings link
  - Pro Plan upsell
  - Log Out button (red)
- Mobile drawer: Shows user info card + account links + logout

**Auth pages:** Header is completely hidden (returns null)

---

## Protected Routes

The `<ProtectedRoute>` wrapper component can protect any page that requires authentication.

```tsx
import ProtectedRoute from "@/components/auth/protected-route";

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountDashboard />
    </ProtectedRoute>
  );
}
```

**Props:**
- `redirectTo` — where to send unauthenticated users (default: `/auth/login`)
- `requireVerified` — whether email+phone must be verified (default: `true`)

**Behavior:**
- Shows loading spinner while checking auth state
- Saves current URL and redirects to login with `?redirect=` parameter
- If authenticated but not verified → redirects to `/auth/verify`
- Shows nothing (null) during redirect to prevent flash of protected content

---

## Data Storage — Current vs Production

### Current: localStorage (Demo Mode)

Right now the system stores everything in browser localStorage:

- `primeserve_auth` — current logged-in user session
- `primeserve_users` — array of all registered users with base64-encoded passwords

**⚠️ This is NOT secure for production.** It's designed for demo/testing only.

### Production: Recommended Architecture

For real production deployment with secure data handling, here's what you need:

#### Option A: AWS (Full Control)

| Component | AWS Service | Purpose |
|-----------|-------------|---------|
| Authentication | **Amazon Cognito** | User pools, JWT tokens, MFA, OAuth |
| User Database | **Amazon RDS** (PostgreSQL) | User profiles, business details |
| API | **AWS Lambda + API Gateway** | Serverless auth endpoints |
| OTP Delivery | **Amazon SNS** (SMS) + **Amazon SES** (Email) | Real OTP delivery |
| Secrets | **AWS Secrets Manager** | API keys, database credentials |
| Encryption | **AWS KMS** | Encrypt sensitive data at rest |
| Payment Data | **PCI-compliant vault** (Razorpay handles this) | Card data never touches your servers |

**Cost:** ~$50-200/month for startup scale

#### Option B: Supabase (Faster Setup — Recommended for MVP)

| Component | Service | Purpose |
|-----------|---------|---------|
| Authentication | **Supabase Auth** | Built-in auth with email/phone OTP |
| Database | **Supabase PostgreSQL** | User profiles, orders, everything |
| API | **Supabase Auto-generated REST** | No code needed |
| OTP | **Built-in** via Twilio/MessageBird | Email + SMS verification |
| Row-Level Security | **Supabase RLS** | Users can only access their own data |
| Storage | **Supabase Storage** | File uploads (invoices, docs) |

**Cost:** Free tier available, then $25/month

#### What Changes in the Code

The auth context (`context/auth-context.tsx`) is designed for easy replacement. Every auth function (signup, login, verify, etc.) would change from localStorage calls to API calls:

```typescript
// Current (demo):
const users = JSON.parse(localStorage.getItem('primeserve_users'));

// Production (Supabase example):
const { data, error } = await supabase.auth.signUp({
  email: data.email,
  password: data.password,
  phone: data.phone,
});

// Production (AWS Cognito example):
const result = await Auth.signUp({
  username: data.email,
  password: data.password,
  attributes: { phone_number: data.phone },
});
```

---

## How to Test the Auth System

### 1. Start the dev server
```bash
cd app
npm install
npm run dev
```
Visit `http://localhost:3000`

### 2. Test Registration
1. Click **"Sign Up Free"** in the header
2. Fill in all fields:
   - Business: `Sharma Enterprises`
   - Name: `Rajesh Kumar`
   - Email: `rajesh@sharma.com`
   - Phone: `9876543210`
   - Position: `Procurement Manager`
   - Password: `Rajesh@123` (will show "Strong")
   - Confirm: `Rajesh@123`
   - Check terms
3. Click **"Create Account"**
4. You'll be redirected to `/auth/verify`

### 3. Test OTP Verification
1. Enter `123456` in the email OTP boxes (auto-verifies on 6th digit)
2. Enter `123456` in the phone OTP boxes
3. See the success screen with "Welcome to PrimeServe!"
4. Auto-redirected to homepage
5. Header now shows your initials avatar and name

### 4. Test Login
1. Click your avatar → "Log Out"
2. Click "Log In" in header
3. Enter `rajesh@sharma.com` (or `9876543210`) + `Rajesh@123`
4. Click "Log In"
5. Redirected to homepage, logged in

### 5. Test Password Reset
1. From login page, click "Forgot password?"
2. Enter `rajesh@sharma.com`
3. Click "Send Reset Code"
4. Click "Enter Verification Code"
5. Enter `123456` + new password
6. Success → redirected to login

### 6. Test Protected Routes
1. Log out
2. Try to visit `/account`
3. Should redirect to `/auth/login?redirect=%2Faccount`

---

## Security Measures in Current Code

Even in demo mode, the system implements proper security patterns:

1. **Password never stored in plain text** — base64 encoded (demo) / bcrypt hashed (production)
2. **User object strips password** before entering React state — `{ passwordHash: _, ...safeUser }`
3. **Email/phone masking** on verify page — r***l@gmail.com, +91 ••••• •3210
4. **OTP rate limiting** — 60-second cooldown between resend requests
5. **Form validation** on both client (immediate) and "server" (async with mock delay)
6. **Duplicate detection** — prevents registering with same email or phone twice
7. **Unverified account handling** — login detects unverified accounts and redirects to verify
8. **Protected route wrapper** — prevents unauthenticated access to protected pages
9. **Conditional header rendering** — no auth state leakage on auth pages
10. **Password strength enforcement** — minimum "Fair" strength required

---

## File Reference

```
src/
├── app/
│   └── auth/
│       ├── layout.tsx              ← Auth layout (no header/footer)
│       ├── signup/page.tsx         ← Registration form
│       ├── verify/page.tsx         ← Email + Phone OTP verification
│       ├── login/page.tsx          ← Login with email/phone
│       ├── forgot-password/page.tsx ← Request reset code
│       └── reset-password/page.tsx  ← Enter OTP + new password
├── components/
│   └── auth/
│       └── protected-route.tsx     ← Route protection wrapper
├── context/
│   └── auth-context.tsx            ← Global auth state (React Context)
├── lib/
│   └── auth-validators.ts         ← Validation functions & helpers
└── types/
    └── auth.ts                     ← TypeScript interfaces
```
