import { io } from 'next/cache';
import { notFound } from 'next/navigation';
import type { SearchParams } from 'nuqs/server';
import { Suspense } from 'react';
import { Temporal } from 'temporal-polyfill';
import { isOpenAt, OpeningHoursCard, summarizeOpeningHours } from '@/features/availability';
import {
  findNextAvailableDays,
  listDoctorWeek,
  listWeeklyRules,
} from '@/features/availability/server';
import { BookingCard, BookingPanel } from '@/features/booking';
import {
  describeInsurance,
  DoctorAboutCard,
  DoctorInsuranceCard,
  DoctorLanguagesCard,
  DoctorPracticeCard,
  DoctorProfileHero,
  getDateRange,
  HeroTag,
} from '@/features/doctors';
import { getDoctorBySlug, type DoctorProfile } from '@/features/doctors/server';
import { formatShortDate, formatTime } from '@/shared/lib/format-date-time';
import { resolvePickerWeek } from '@/shared/lib/picker-week';
import { loadSlotPickerParams } from '@/shared/lib/slot-picker-params';
import { reportServerError } from '@/shared/monitoring/report-server-error';
import { Skeleton } from '@/shared/ui/skeleton';

type SlugParams = Promise<{ slug: string }>;

async function loadDoctor(params: SlugParams): Promise<DoctorProfile> {
  const { slug } = await params;
  const doctor = await getDoctorBySlug(slug);
  if (!doctor) notFound();
  return doctor;
}

/** "Next free: Tue 12 Jan, 10:20"; depends on the clock, so it streams in on its own. */
async function NextFreeTag({ doctor }: { doctor: DoctorProfile }) {
  await io();
  const days = await findNextAvailableDays({
    doctorIds: [doctor.id],
    now: Temporal.Now.instant(),
  });
  const first = days.get(doctor.id);
  const slot = first?.slots[0];
  if (!first || !slot) return null;
  return (
    <HeroTag>
      Next free: {formatShortDate(first.date)}, {formatTime(slot.start, doctor.timeZone)}
    </HeroTag>
  );
}

export async function ProfileHero({ params }: { params: SlugParams }) {
  const doctor = await loadDoctor(params);
  return (
    <DoctorProfileHero
      doctor={doctor}
      nextFree={
        <Suspense fallback={null}>
          <NextFreeTag doctor={doctor} />
        </Suspense>
      }
    />
  );
}

/** The slot picker for the week the URL asks for (or the doctor's next free week). */
async function BookingWeek({
  doctor,
  searchParams,
}: {
  doctor: DoctorProfile;
  searchParams: Promise<SearchParams>;
}) {
  const pickerParams = loadSlotPickerParams(await searchParams);
  await io();
  const now = Temporal.Now.instant();
  const range = getDateRange(now, doctor.timeZone);
  const hasChoice = pickerParams.week ?? pickerParams.date ?? pickerParams.slot;
  const nextFree = hasChoice
    ? undefined
    : (await findNextAvailableDays({ doctorIds: [doctor.id], now })).get(doctor.id);
  const week = resolvePickerWeek({
    params: pickerParams,
    timeZone: doctor.timeZone,
    today: range.today,
    lastDay: range.lastDay,
    nextFreeDate: nextFree?.date ?? null,
  });

  let days: Awaited<ReturnType<typeof listDoctorWeek>> = null;
  let hasFailed = false;
  try {
    days = await listDoctorWeek({
      doctorId: doctor.id,
      weekStart: Temporal.PlainDate.from(week.weekStart),
      now,
    });
  } catch (error) {
    await reportServerError('Loading the slot picker week failed', error, {
      route: '/doctors/[slug]',
    });
    hasFailed = true;
  }

  return (
    <BookingPanel
      // A new week brings new data; reset the panel's transition state with it.
      key={week.weekStart}
      doctor={{
        slug: doctor.slug,
        displayName: doctor.displayName,
        slotMinutes: doctor.slotMinutes,
      }}
      timeZone={doctor.timeZone}
      weekStart={week.weekStart}
      days={days?.days ?? []}
      canGoBack={week.canGoBack}
      canGoForward={week.canGoForward}
      status={hasFailed ? 'error' : 'ready'}
    />
  );
}

export async function ProfileBooking({
  params,
  searchParams,
}: {
  params: SlugParams;
  searchParams: Promise<SearchParams>;
}) {
  const doctor = await loadDoctor(params);
  return (
    <BookingCard
      slotMinutes={doctor.slotMinutes}
      insuranceSummary={describeInsurance(doctor.insurance)}
    >
      {/* Same height as the slot picker, so nothing jumps when it loads. */}
      <Suspense fallback={<Skeleton className="h-116" />}>
        <BookingWeek doctor={doctor} searchParams={searchParams} />
      </Suspense>
    </BookingCard>
  );
}

/** Same size as the booking card, so nothing jumps when it loads. */
export function ProfileBookingSkeleton() {
  return <Skeleton className="h-150 rounded-lg shadow-raised" />;
}

async function OpeningHours({ doctor }: { doctor: DoctorProfile }) {
  await io();
  const now = Temporal.Now.zonedDateTimeISO(doctor.timeZone);
  const rules = await listWeeklyRules({ doctorId: doctor.id, date: now.toPlainDate() });
  return (
    <OpeningHoursCard
      rows={summarizeOpeningHours(rules)}
      today={now.dayOfWeek}
      isOpenNow={isOpenAt(rules, now)}
    />
  );
}

export async function ProfileDetails({ params }: { params: SlugParams }) {
  const doctor = await loadDoctor(params);
  return (
    <>
      <DoctorAboutCard doctor={doctor} />
      <DoctorPracticeCard doctor={doctor} />
      <div className="grid gap-6 sm:grid-cols-2">
        <DoctorLanguagesCard doctor={doctor} />
        <DoctorInsuranceCard doctor={doctor} />
      </div>
      <Suspense fallback={<Skeleton className="h-112 rounded-lg" />}>
        <OpeningHours doctor={doctor} />
      </Suspense>
    </>
  );
}
