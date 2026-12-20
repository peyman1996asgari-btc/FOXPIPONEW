import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  Ellipsis,
  Eye,
  GraduationCap,
  House,
  Languages,
  EyeOff,
  LogOut,
  LayoutDashboard,
  Menu,
  Moon,
  Puzzle,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  Target,
  User,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

/** The only icons the app may use. Add a name here before using it anywhere. */
const icons = {
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  bell: Bell,
  book: BookOpen,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  close: X,
  compass: Compass,
  dashboard: LayoutDashboard,
  education: GraduationCap,
  home: House,
  language: Languages,
  logout: LogOut,
  eye: Eye,
  eyeOff: EyeOff,
  menu: Menu,
  modules: Puzzle,
  moon: Moon,
  more: Ellipsis,
  audit: ScrollText,
  risk: ShieldCheck,
  settings: Settings,
  sun: Sun,
  target: Target,
  tools: Wrench,
  user: User,
  users: Users,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export interface IconProps {
  name: IconName;
  size?: number;
  className?: string;
  /** Mirrors the icon in RTL (arrows, chevrons). */
  flip?: boolean;
}

export function Icon({ name, size = 20, className, flip = false }: IconProps) {
  const Glyph = icons[name];
  const classes = [className, flip ? 'rtl-flip' : ''].filter(Boolean).join(' ');
  return <Glyph size={size} className={classes || undefined} aria-hidden="true" />;
}
