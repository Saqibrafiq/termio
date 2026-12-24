import { DoctorSidebar } from './_components/doctor-sidebar';

/** The doctor portal: sidebar on larger screens, then the page. */
export default function DoctorLayout({ children }: LayoutProps<'/doctor'>) {
  return (
    <div className="flex flex-1 items-start">
      <DoctorSidebar />
      <div className="flex min-w-0 flex-1 flex-col self-stretch">{children}</div>
    </div>
  );
}
