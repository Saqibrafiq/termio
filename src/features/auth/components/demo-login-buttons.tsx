'use client';

import { ArrowRight } from 'lucide-react';
import { useActionState } from 'react';
import type { ActionResult } from '@/shared/lib/action-result';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { continueAsDoctorAction, continueAsPatientAction } from '../api/actions';

/** The two demo entry points on the landing page's green hero. Each signs in with one press. */
export function DemoLoginButtons() {
  const [patientState, continueAsPatient, isPatientPending] = useActionState(
    (): Promise<ActionResult<never>> => continueAsPatientAction(),
    null,
  );
  const [doctorState, continueAsDoctor, isDoctorPending] = useActionState(
    (): Promise<ActionResult<never>> => continueAsDoctorAction(),
    null,
  );
  const isPending = isPatientPending || isDoctorPending;
  const failure = [patientState, doctorState].find((state) => state && !state.ok);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:flex sm:justify-center">
        <form action={continueAsPatient} className="grid">
          <Button
            type="submit"
            variant="accent"
            size="xl"
            isLoading={isPatientPending}
            disabled={isDoctorPending}
          >
            Try as patient
          </Button>
        </form>
        <form action={continueAsDoctor} className="grid">
          <Button
            type="submit"
            variant="on-hero"
            size="xl"
            isLoading={isDoctorPending}
            disabled={isPatientPending}
          >
            Try as doctor
            {!isDoctorPending && <ArrowRight aria-hidden />}
          </Button>
        </form>
      </div>
      {!isPending && failure && !failure.ok && (
        <Alert
          tone="danger"
          announce="assertive"
          title={failure.message}
          className="mx-auto text-left"
        />
      )}
    </div>
  );
}
