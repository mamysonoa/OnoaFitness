export type UserRole = 'admin' | 'client' | 'manager' | 'dev' | 'support';

export type FitnessGoal = 
  | 'perte de poids'
  | 'remise en forme'
  | 'mobilité & pilate'
  | 'musculation'
  | 'cours collectifs'
  | 'cardio'
  | 'récupération'
  | 'autres';

export interface UserProfile {
  fullName: string;
  whatsapp: string;
  secondaryWhatsapp?: string;
  email?: string;
  gender: 'homme' | 'femme' | 'autre';
  age: string;
  goals: {
    primary: FitnessGoal;
    secondary: FitnessGoal;
    tertiary: FitnessGoal;
  };
  otherGoal?: string;
  role: UserRole;
  isDemo?: boolean;
}

export interface ScheduleItem {
  id: string;
  day: string;
  time: string;
  class: string;
  coach: string;
}

export interface MediaItem {
  format: '16:9' | '1:1' | '9:16';
  type: 'video' | 'photo';
  title: string;
  category: string;
  duration: string;
  url: string;
}

export interface AppConfig {
  logoUrl: string; // Used as the default / dark background logo
  logoUrlLight?: string; // Used as the light background logo
  logoWhiteBgUrl?: string; // Used for white backgrounds
  logoSize: number;
  logoAlignment: 'left' | 'center' | 'right';
  virtualTourUrl: string;
  virtualTourUrlSpa?: string;
  guideUrl?: string;
  programMediaUrl?: string;
  scheduleMediaUrl?: string;
  programModalTitle?: string;
  programModalSubtitle?: string;
  programTabTitle?: string;
  scheduleTabTitle?: string;
  schedule?: ScheduleItem[];
  mediaItems?: MediaItem[];
  goalGalleries?: Record<string, string[]>;
  whatsappContact?: string;
  coaches?: Coach[];
}

export interface Coach {
  id: string;
  name: string;
  specialty: string;
  avatar: string;
  description: string;
  activities: string[];
  schedules: { day: string; time: string; class: string }[];
  whatsapp?: string;
  bookingUrl?: string;
  instagram?: string;
  classes?: string[];
}

export interface DashboardItem {
  id: string;
  title: string;
  icon: string;
  color?: string;
  link?: string;
  description?: string;
}

export interface Promotion {
  id: string;
  title: string;
  description: string;
  code?: string;
  image?: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'alert' | 'info' | 'success' | 'warning';
  is_read: boolean;
  created_at: string;
}
