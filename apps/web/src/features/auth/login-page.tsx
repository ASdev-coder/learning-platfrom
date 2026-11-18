import { zodResolver } from '@hookform/resolvers/zod';
import { BookOpen, CalendarClock, GraduationCap, Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';

import { homePathFor } from '@/app/paths';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/features/auth/api';
import { loginSchema, type LoginFormValues } from '@/features/auth/login-schema';
import { isApiError } from '@/lib/api-client';

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = form.handleSubmit((values) => {
    login.mutate(values, {
      onSuccess: ({ user }) => navigate(homePathFor(user.role), { replace: true }),
    });
  });

  const errorMessage = login.error
    ? isApiError(login.error) && login.error.statusCode === 401
      ? 'Invalid email or password'
      : login.error.message
    : null;

  return (
    <main className="bg-background grid min-h-svh lg:grid-cols-2">
      <section className="from-primary relative hidden overflow-hidden bg-gradient-to-br to-[oklch(0.45_0.2_295)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10" aria-hidden />
        <div
          className="absolute -bottom-32 -left-16 size-80 rounded-full bg-white/10"
          aria-hidden
        />
        <div className="relative flex items-center gap-2.5 text-lg font-semibold">
          <span className="flex size-9 items-center justify-center rounded-lg bg-white/15">
            <GraduationCap className="size-5" aria-hidden />
          </span>
          Learning platform
        </div>
        <div className="relative max-w-md space-y-4">
          <p className="text-4xl leading-tight font-semibold tracking-tight">
            Learn at your own pace, one lesson at a time.
          </p>
          <p className="text-lg text-white/75">
            Courses, live sessions and progress tracking in one calm place.
          </p>
        </div>
        <div className="relative flex gap-8 text-sm text-white/75">
          <span className="inline-flex items-center gap-2">
            <BookOpen className="size-4" aria-hidden /> Structured courses
          </span>
          <span className="inline-flex items-center gap-2">
            <CalendarClock className="size-4" aria-hidden /> Live sessions
          </span>
        </div>
      </section>

      <section className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2">
            <span className="bg-primary text-primary-foreground mb-6 flex size-11 items-center justify-center rounded-xl shadow-sm lg:hidden">
              <GraduationCap className="size-5" aria-hidden />
            </span>
            <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-muted-foreground">Welcome back. Enter your account details.</p>
          </div>
          <Form {...form}>
            <form onSubmit={onSubmit} className="space-y-5" noValidate>
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input type="email" autoComplete="email" autoFocus {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Password</FormLabel>
                    <FormControl>
                      <Input type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {errorMessage && (
                <p
                  role="alert"
                  className="bg-destructive/10 text-destructive rounded-lg px-3 py-2 text-sm"
                >
                  {errorMessage}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={login.isPending}>
                {login.isPending && <Loader2 className="animate-spin" aria-hidden />}
                Sign in
              </Button>
            </form>
          </Form>
        </div>
      </section>
    </main>
  );
}
