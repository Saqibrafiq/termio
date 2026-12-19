import {
  Activity,
  Baby,
  Bone,
  Ear,
  Eye,
  HeartPulse,
  MessageCircleHeart,
  ScanFace,
  Smile,
  Stethoscope,
  Venus,
  type LucideProps,
} from 'lucide-react';

const ICONS: Record<string, typeof Stethoscope> = {
  'general-practice': Stethoscope,
  cardiology: HeartPulse,
  paediatrics: Baby,
  orthopaedics: Bone,
  ophthalmology: Eye,
  neurology: Activity,
  dentistry: Smile,
  dermatology: ScanFace,
  gynaecology: Venus,
  ent: Ear,
  psychotherapy: MessageCircleHeart,
};

/** Decorative icon for a specialty; the specialty name is always shown next to it. */
export function SpecialtyIcon({ slug, ...props }: LucideProps & { slug: string }) {
  const Icon = ICONS[slug] ?? Stethoscope;
  return <Icon aria-hidden strokeWidth={1.75} {...props} />;
}
