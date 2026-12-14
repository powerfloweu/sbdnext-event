"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/forms/field";
import { EVENT } from "@/config/event";
import { weightSchema, type WeightInput } from "@/lib/validation/weight";

// English counterpart of app/weight/page.tsx — see there for the shared
// /api/weight endpoint and the WeightInput schema this form submits.
function WeightFormInner() {
  const searchParams = useSearchParams();
  const prefillName = searchParams.get("name") ?? "";
  const prefillEmail = searchParams.get("email") ?? "";
  const registrationId = searchParams.get("rid") ?? "";

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
    setError,
  } = useForm<WeightInput>({
    resolver: zodResolver(weightSchema),
    defaultValues: { name: prefillName, email: prefillEmail, weight: "", registrationId },
  });

  const onSubmit = handleSubmit(async (data) => {
    try {
      const res = await fetch("/api/weight", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setError("root", {
          message: "Submitting failed. Please try again, or e-mail us.",
        });
      }
    } catch {
      setError("root", {
        message: "Submitting failed. Please try again, or e-mail us.",
      });
    }
  });

  if (isSubmitSuccessful && !errors.root) {
    return (
      <Card>
        <CardContent className="flex flex-col gap-2 p-6 text-center">
          <p className="font-semibold text-foreground">Thanks, we&apos;ve recorded your bodyweight.</p>
          <p className="text-xs text-muted-foreground">
            If you haven&apos;t received an e-mail confirming your payment yet, don&apos;t worry — your
            registration is still final.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            If you noticed a typo, write to us:{" "}
            <a href={`mailto:${EVENT.contact.email}`} className="text-primary underline">
              {EVENT.contact.email}
            </a>
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold">Update your planned bodyweight</h1>
          <p className="text-xs text-muted-foreground">
            It&apos;s important for flighting that we know what bodyweight you&apos;re aiming for. Give it
            with ±3 kg accuracy.
          </p>
        </div>

        {errors.root && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" aria-hidden="true" />
            <span>{errors.root.message}</span>
          </Alert>
        )}

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <Controller
            name="name"
            control={control}
            render={({ field }) => (
              <Field id="w-name" label="Name" required error={errors.name?.message}>
                <Input id="w-name" readOnly={Boolean(prefillName)} {...field} />
              </Field>
            )}
          />
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <Field id="w-email" label="E-mail" required error={errors.email?.message}>
                <Input id="w-email" type="email" readOnly={Boolean(prefillEmail)} {...field} />
              </Field>
            )}
          />
          <Controller
            name="weight"
            control={control}
            render={({ field }) => (
              <Field id="w-weight" label="Planned bodyweight" required hint="e.g. 83" error={errors.weight?.message}>
                <div className="relative">
                  <Input id="w-weight" inputMode="decimal" {...field} />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    kg
                  </span>
                </div>
              </Field>
            )}
          />
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Submitting…" : "Submit bodyweight"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export default function EnglishWeightPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Suspense
        fallback={
          <Card>
            <CardContent className="p-6 text-center text-sm text-muted-foreground">Loading…</CardContent>
          </Card>
        }
      >
        <WeightFormInner />
      </Suspense>
    </main>
  );
}
