import 'server-only';

export {
  getDoctorBySlug,
  listDoctors,
  listDoctorSlugs,
  listSpecialties,
  type DoctorProfile,
  type Specialty,
} from './api/queries';
