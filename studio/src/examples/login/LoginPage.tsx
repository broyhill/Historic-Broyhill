import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff, Gem, Lock, Mail, Send, ShieldCheck } from 'lucide-react'
import { Background, Button, Field, IconButton, Input, Switch, cn, toast } from '@/ui'
import { MadeByTwoFactory } from '@/app/Brand'
import { useSession } from '@/app/session'
import { currentTenant, useTheme } from '@/app/theme'

const schema = z.object({
  email: z.email('Enter a valid email.'),
  password: z.string().min(6, 'The password needs at least 6 characters.'),
})
type Form = z.infer<typeof schema>
type Step = 'login' | 'otp' | 'ok'

/** Login with two-step verification (6-digit OTP) and Google. Any code works; 000000 simulates an error. */
export default function LoginPage() {
  const tenant = currentTenant(useTheme((s) => s.tenant))
  const signIn = useSession((s) => s.signIn)
  const nav = useNavigate()
  const [step, setStep] = useState<Step>('login')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [otp, setOtp] = useState<string[]>(Array(6).fill(''))
  const [otpError, setOtpError] = useState(false)
  const [timer, setTimer] = useState(30)
  const [done, setDone] = useState(false)
  const [viaGoogle, setViaGoogle] = useState(false)
  const [codeTo, setCodeTo] = useState<'phone' | 'email'>('phone')
  const [sending, setSending] = useState(false)
  const inputs = useRef<(HTMLInputElement | null)[]>([])
  const { register, handleSubmit, formState, getValues, trigger, clearErrors } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { email: 'helena@example.com', password: 'password123' } })

  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return
    const id = setTimeout(() => setTimer((t) => t - 1), 1000)
    return () => clearTimeout(id)
  }, [step, timer])

  useEffect(() => {
    if (step === 'otp') setTimeout(() => inputs.current[0]?.focus(), 50)
  }, [step])

  const finish = () => {
    setStep('ok')
    setTimeout(() => setDone(true), 1100)
    setTimeout(() => { signIn(getValues('email')); nav('/') }, 2600)
  }

  const askCode = async (to: 'phone' | 'email') => {
    await new Promise((r) => setTimeout(r, 800))
    setCodeTo(to)
    setOtp(Array(6).fill(''))
    setOtpError(false)
    setTimer(30)
    setStep('otp')
  }

  const onSubmit = handleSubmit(() => askCode('phone'))

  /** Signing in with a code by email needs no password. */
  const emailCode = async () => {
    if (!(await trigger('email', { shouldFocus: true }))) return
    clearErrors('password')
    setSending(true)
    await askCode('email')
    setSending(false)
  }

  const setDigit = (i: number, raw: string) => {
    const digits = raw.replace(/\D/g, '')
    const next = [...otp]
    if (!digits) { next[i] = ''; setOtp(next); return }
    let j = i
    for (const d of digits) { if (j > 5) break; next[j++] = d }
    setOtp(next)
    setOtpError(false)
    if (next.every(Boolean)) {
      if (next.join('') === '000000') { setOtpError(true); setTimeout(() => { setOtp(Array(6).fill('')); inputs.current[0]?.focus() }, 700); return }
      finish()
    } else inputs.current[Math.min(5, j)]?.focus()
  }

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <Background />
      <div className="relative w-[min(410px,100%)]">
        <Floating className="top-[26%] right-[calc(100%+40px)]" icon={<ShieldCheck className="size-3.5" />}>Two-step verification</Floating>
        <Floating className="top-[62%] left-[calc(100%+40px)] [animation-delay:-2.5s]" icon={<Lock className="size-3.5" />}>Encrypted data</Floating>

        <div className="glass flex min-h-[520px] flex-col rounded-[26px] p-6 animate-[page-in_.8s_cubic-bezier(.22,1,.36,1)_both] sm:p-7">
          <div className="mb-6 flex items-center gap-2.5 text-[17px] font-semibold">
            <span className="grid size-[34px] place-items-center rounded-[10px] bg-accent text-accent-fg"><Gem className="size-[18px]" aria-hidden /></span>
            {tenant.name}
          </div>

          {step === 'login' && (
            <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col animate-slide-in">
              <h1 className="mb-1.5 text-[26px] font-medium tracking-tight">Welcome back</h1>
              <p className="mb-5 text-[13.5px] text-fg-2">Sign in to your account to continue</p>
              <Field label="Email" error={formState.errors.email?.message}>
                <Input type="email" autoComplete="username" icon={<Mail className="size-4" />} {...register('email')} />
              </Field>
              <Field label="Password" error={formState.errors.password?.message}>
                <Input
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  icon={<Lock className="size-4" />}
                  trailing={<IconButton size="sm" variant="ghost" label={show ? 'Hide password' : 'Show password'} icon={show ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => setShow((s) => !s)} />}
                  {...register('password')}
                />
              </Field>
              <div className="mb-4.5 flex items-center justify-between text-[12.5px] text-fg-2">
                <label className="flex items-center gap-2"><Switch checked={remember} onCheckedChange={setRemember} label="Remember me" />Remember me</label>
                <button type="button" className="rounded-lg px-2 py-1.5 hover:bg-soft hover:text-ink" onClick={() => toast('We sent you a reset link')}>Forgot your password?</button>
              </div>
              <Button type="submit" variant="primary" size="lg" block loading={formState.isSubmitting} disabled={sending}>{formState.isSubmitting ? 'Signing in…' : 'Sign in'}</Button>
              <div className="my-3.5 flex items-center gap-2.5 text-xs text-fg-3 before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</div>
              <Button size="lg" block icon={<GoogleIcon />} onClick={() => { setViaGoogle(true); finish() }}>Sign in with Google</Button>
              <Button size="lg" variant="ghost" block className="mt-1.5" icon={<Send className="size-4" />} loading={sending} disabled={formState.isSubmitting} onClick={emailCode}>{sending ? 'Sending code…' : 'Get a code by email'}</Button>
            </form>
          )}

          {step === 'otp' && (
            <div className="flex flex-1 flex-col animate-slide-in">
              <span className="mb-5 grid size-[54px] place-items-center rounded-2xl bg-accent text-accent-fg shadow-accent [animation:ring-in_.55s_var(--ease-spring)_both]"><ShieldCheck className="size-6" aria-hidden /></span>
              <h1 className="mb-1.5 text-[26px] font-medium tracking-tight">{codeTo === 'email' ? 'Check your email' : 'Two-step verification'}</h1>
              <p className="text-[13.5px] break-words text-fg-2">Enter the 6-digit code sent to {codeTo === 'email' ? getValues('email') : 'your phone ending in 4821'}.</p>
              <div className={cn('my-5 grid grid-cols-6 gap-2', otpError && '[&>input]:border-bad [&>input]:[animation:shake_.4s]')}>
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => { inputs.current[i] = el }}
                    value={d}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    aria-label={`Digit ${i + 1} of 6`}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Backspace' && !otp[i] && i > 0) inputs.current[i - 1]?.focus() }}
                    className={cn('h-14 w-full min-w-0 rounded-[13px] border border-line bg-g2 text-center text-[22px] font-medium outline-none transition-[border-color,box-shadow,transform] focus:-translate-y-0.5 focus:border-accent focus:shadow-[0_0_0_4px_var(--soft)] animate-rise', d && 'border-accent bg-soft')}
                    style={{ animationDelay: `${i * 40}ms` }}
                  />
                ))}
              </div>
              {otpError && <p role="alert" className="mb-3 text-[12.5px] text-bad">Invalid code. Try again.</p>}
              <p className="text-[12.5px] text-fg-3">
                Didn't get it? {timer > 0 ? `Resend in 0:${String(timer).padStart(2, '0')}` : <button type="button" className="text-ink underline-offset-2 hover:underline" onClick={() => { setTimer(30); toast('New code sent') }}>Resend code</button>}
              </p>
              <p className="mt-1.5 text-xs text-fg-3">Template: any code works; 000000 simulates an error.</p>
              <button type="button" className="mt-auto self-start rounded-lg px-2 py-1.5 text-[12.5px] text-fg-2 hover:bg-soft" onClick={() => setStep('login')}>← Back</button>
            </div>
          )}

          {step === 'ok' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center animate-slide-in">
              {!done ? (
                <svg viewBox="0 0 80 80" className="size-20 animate-spin" aria-hidden><circle cx="40" cy="40" r="34" fill="none" strokeWidth="5" className="stroke-g3" /><circle cx="40" cy="40" r="34" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="60 214" className="stroke-accent" /></svg>
              ) : (
                <span className="grid size-[76px] place-items-center rounded-full bg-accent text-accent-fg shadow-[0_0_0_10px_var(--soft)] [animation:ring-in_.55s_var(--ease-spring)_both]">
                  <svg viewBox="0 0 24 24" className="size-[34px]" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" className="[stroke-dasharray:40] [animation:draw_.5s_.3s_both]" /></svg>
                </span>
              )}
              <h1 className="mt-4 text-[26px] font-medium">Hi, Helena</h1>
              <p className="text-[13.5px] text-fg-2">{viaGoogle ? 'Connected with Google. Opening your workspace…' : "You're in. Opening your workspace…"}</p>
              <div className="mt-3.5 h-1 w-full max-w-[230px] overflow-hidden rounded bg-g3"><i className="block h-full origin-left bg-gradient-to-r from-accent to-accent-2 [animation:grow-x_2.4s_var(--ease-in-out)_both]" /></div>
            </div>
          )}
        </div>
        <div className="mt-5"><MadeByTwoFactory /></div>
      </div>
    </div>
  )
}

function Floating({ className, icon, children }: { className: string; icon: ReactNode; children: ReactNode }) {
  return (
    <div className={cn('glass absolute z-10 hidden items-center gap-2 rounded-full py-2 pr-3.5 pl-2 text-[12.5px] whitespace-nowrap [animation:float_5s_ease-in-out_infinite] md:flex', className)}>
      <span className="grid size-6 place-items-center rounded-full bg-soft text-ink">{icon}</span>
      {children}
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  )
}
