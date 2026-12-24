import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountSheet } from '@/features/auth';
import {
  addDays,
  AgendaList,
  AppointmentSheet,
  CancellationsCard,
  DayTimeline,
  describeDay,
  describeTimeUntil,
  FreeSlotsCard,
  getDoctorSurname,
  getGreeting,
  getWeekDates,
  getWeekStart,
  LaterTodayCard,
  loadScheduleParams,
  NextPatientCard,
  ThisWeekCard,
  TodayHero,
  TodaySkeleton,
} from '@/features/schedule';
import { loadSchedule } from '@/features/schedule/server';
import { formatFullDate } from '@/shared/lib/format-date-time';
import { Avatar } from '@/shared/ui/avatar';
import { loadPortalDoctor } from './_lib/load-portal-doctor';

export const metadata: Metadata = { title: 'Today' };

function dayHref(date: string, today: string): string {
  return date === today ? '/doctor' : `/doctor?date=${date}`;
}

async function Today({ searchParams }: { searchParams: PageProps<'/doctor'>['searchParams'] }) {
  const { user, doctor, now, today, nowMinute, nowTime, localHour } = await loadPortalDoctor();
  const params = loadScheduleParams(await searchParams);
  const date = params.date ?? today;
  const isToday = date === today;
  const schedule = await loadSchedule({
    doctor,
    dates: getWeekDates(getWeekStart(date)),
    now,
  });
  const day = schedule.days.find((candidate) => candidate.date === date);
  if (!day) throw new Error(`The schedule has no day ${date}.`);

  const active = day.entries.filter((entry) => entry.state !== 'cancelled');
  const done = active.filter((entry) => entry.state === 'done').length;
  const next = day.entries.find((entry) => entry.state === 'next');
  const timeUntil = next ? describeTimeUntil(next, now) : '';
  const later = active.filter((entry) => entry.state === 'upcoming');
  const dayNowMinute = isToday ? nowMinute : null;

  return (
    <>
      <TodayHero
        dateLabel={formatFullDate(date)}
        greeting={getGreeting(localHour)}
        doctorName={getDoctorSurname(doctor.displayName)}
        summary={describeDay(day)}
        done={done}
        total={active.length}
        isToday={isToday}
        navigation={{
          previousHref: dayHref(addDays(date, -1), today),
          todayHref: '/doctor',
          nextHref: dayHref(addDays(date, 1), today),
        }}
        nextPatient={
          next && <NextPatientCard entry={next} timeUntil={timeUntil} appearance="on-hero" />
        }
        account={
          <AccountSheet
            user={user}
            trigger={
              <button
                type="button"
                aria-label={`Account: ${user.name}`}
                className="cursor-pointer rounded-full focus-visible:outline-on-hero"
              >
                <Avatar name={user.name} className="size-14 text-lg" />
              </button>
            }
          />
        }
      />
      <main
        id="main"
        className="grid gap-6 px-5 py-6 md:px-6 lg:px-8 xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start"
      >
        {next && (
          <div className="xl:hidden">
            <NextPatientCard entry={next} timeUntil={timeUntil} appearance="card" />
          </div>
        )}
        <section
          aria-labelledby="day-schedule-heading"
          className="grid gap-4 md:rounded-lg md:border md:border-border md:bg-surface-raised md:p-6 md:shadow-soft"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="day-schedule-heading" className="text-2xl">
              {isToday ? 'Today’s schedule' : 'Schedule'}
            </h2>
            <p className="text-muted-fg">
              {active.length} {active.length === 1 ? 'appointment' : 'appointments'}
            </p>
          </div>
          <div className="max-md:hidden">
            <DayTimeline
              day={day}
              grid={schedule.grid}
              nowMinute={dayNowMinute}
              nowTime={nowTime}
            />
          </div>
          <AgendaList day={day} nowMinute={dayNowMinute} nowTime={nowTime} className="md:hidden" />
        </section>
        <aside aria-label="Overview" className="grid gap-6 max-md:hidden md:grid-cols-2">
          <FreeSlotsCard day={day} />
          <CancellationsCard days={schedule.days} />
          <div className="col-span-2">
            <ThisWeekCard days={schedule.days} today={date} />
          </div>
          {isToday && later.length > 0 && (
            <div className="col-span-2">
              <LaterTodayCard entries={later} />
            </div>
          )}
        </aside>
      </main>
      <AppointmentSheet entries={day.entries} timeZone={doctor.timeZone} now={now.toString()} />
    </>
  );
}

/** The doctor's day: hero with progress and the next patient, timeline, and side cards. */
export default function TodayPage({ searchParams }: PageProps<'/doctor'>) {
  return (
    <Suspense
      fallback={
        <>
          <div
            aria-hidden
            className="h-72 bg-hero max-md:rounded-b-xl md:mx-6 md:mt-6 md:h-80 md:rounded-xl lg:mx-8 lg:mt-8"
          />
          <div className="px-5 py-6 md:px-6 lg:px-8">
            <TodaySkeleton />
          </div>
        </>
      }
    >
      <Today searchParams={searchParams} />
    </Suspense>
  );
}
