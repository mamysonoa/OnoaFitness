import { FitnessGoal, DashboardItem, Promotion, Coach } from './types';

export const FITNESS_GOALS: { label: FitnessGoal; icon: string }[] = [
  { label: 'musculation', icon: 'Dumbbell' },
  { label: 'perte de poids', icon: 'Weight' },
  { label: 'remise en forme', icon: 'Zap' },
  { label: 'mobilité & pilate', icon: 'Move' },
  { label: 'cours collectifs', icon: 'Users' },
  { label: 'cardio', icon: 'Music' },
  { label: 'récupération', icon: 'Baby' },
  { label: 'autres', icon: 'Plus' },
];

export const COACHES: Coach[] = [
  { 
    id: '1', 
    name: 'Sergius', 
    specialty: 'Body Sculpt & Mobility', 
    avatar: 'https://images.unsplash.com/photo-1594381898411-846e7d193883?q=80&w=800&auto=format&fit=crop',
    description: 'Coach haute intensité. Spécialisé cardio, explosivité et endurance.',
    activities: ['GRIT', 'BODY ATTACK', 'BODY COMBAT'],
    schedules: [
      { day: 'Lundi', class: 'GRIT', time: '08H00 – 08H45' },
      { day: 'Mercredi', class: 'BODY ATTACK', time: '19H00 – 19H45' },
      { day: 'Vendredi', class: 'BODY COMBAT', time: '08H00 – 08H45' }
    ],
    whatsapp: '2250101010101',
    bookingUrl: 'https://onoa.fitness/book/sergius'
  },
  { 
    id: '2', 
    name: 'Jemes', 
    specialty: 'Musculation & Force', 
    avatar: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?q=80&w=800&auto=format&fit=crop',
    description: 'Coach cardio combat et entraînement fonctionnel.',
    activities: ['BODY COMBAT'],
    schedules: [
      { day: 'Lundi', class: 'BODY COMBAT', time: '19H00 – 19H45' }
    ],
    whatsapp: '2250172501137',
    bookingUrl: 'https://onoa.fitness/book/jemes'
  },
  { 
    id: '6', 
    name: 'James', 
    specialty: 'Athleticism & Power', 
    avatar: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?q=80&w=800&auto=format&fit=crop',
    description: 'Expert en performance athlétique et Body Attack.',
    activities: ['BODY ATTACK'],
    schedules: [
      { day: 'Jeudi', class: 'BODY ATTACK', time: '08H00 – 08H45' }
    ],
    whatsapp: '2250172501137',
    bookingUrl: 'https://onoa.fitness/book/james'
  },
  { 
    id: '3', 
    name: 'Karim', 
    specialty: 'Cardio Training', 
    avatar: 'https://images.unsplash.com/photo-1611672585731-fa10603fb9e0?q=80&w=800&auto=format&fit=crop',
    description: 'Coach endurance et cycling performance.',
    activities: ['SPINNING'],
    schedules: [
      { day: 'Mardi', class: 'SPINNING', time: '08H00 – 08H45' },
      { day: 'Jeudi', class: 'SPINNING', time: '19H00 – 19H45' }
    ],
    whatsapp: '2250303030303',
    bookingUrl: 'https://onoa.fitness/book/karim'
  },
  { 
    id: '4', 
    name: 'Kiliane', 
    specialty: 'Stretching & Pilates', 
    avatar: 'https://images.unsplash.com/photo-1549476464-37392f717551?q=80&w=800&auto=format&fit=crop',
    description: 'Coach dance fitness et énergie collective.',
    activities: ['DJEMBEL'],
    schedules: [
      { day: 'Mardi', class: 'DJEMBEL', time: '19H00 – 19H45' },
      { day: 'Samedi', class: 'DJEMBEL', time: '08H00 – 08H45' }
    ],
    whatsapp: '2250404040404',
    bookingUrl: 'https://onoa.fitness/book/kiliane'
  },
  { 
    id: '5', 
    name: 'Abou', 
    specialty: 'Cross Training', 
    avatar: 'https://images.unsplash.com/photo-1597452485669-2c7bb5fef90d?q=80&w=800&auto=format&fit=crop',
    description: 'Coach HIIT et transformation physique.',
    activities: ['GRIT'],
    schedules: [
      { day: 'Mercredi', class: 'GRIT', time: '08H00 – 08H45' },
      { day: 'Vendredi', class: 'GRIT', time: '19H00 – 19H45' }
    ],
    whatsapp: '2250505050505',
    bookingUrl: 'https://onoa.fitness/book/abou'
  },
];

export const DEFAULT_CONFIG = {
  whatsappContact: '2250101352836',
  logoUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsM9qwzbhKrWdUYCfykHfWVdODT5WODYKqng&s',
  logoWhiteBgUrl: '',
  logoSize: 120,
  logoAlignment: 'center' as const,
  virtualTourUrl: 'https://my.matterport.com/show/?m=example', // Placeholder for 3dvista/matterport
  virtualTourUrlSpa: 'https://aliceblue-rabbit-501531.hostingersite.com/onoa/onoaspa/',
  guideUrl: '', // Add link to guide here
  programMediaUrl: 'https://ihzvgrjqyyufrjtsiprb.supabase.co/storage/v1/object/sign/Medias/images/affiche%201.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV9jNWZiMDlmZS0zYjFiLTQwZTMtYTBhNS00ZjRiYzczOWI0MTgiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJNZWRpYXMvaW1hZ2VzL2FmZmljaGUgMS5wbmciLCJpYXQiOjE3Nzk3MTI1NzYsImV4cCI6MTgxMTI0ODU3Nn0.7NrSFA935IkOxb36RL3ncwWV1TC3cMn_E-vNPhSJqjA',
  scheduleMediaUrl: 'https://ihzvgrjqyyufrjtsiprb.supabase.co/storage/v1/object/sign/Medias/images/HORAIRES%20ONOA.png?token=eyJraWQiOiJzdG9yYWdlLXVybC1zaWduaW5nLWtleV9jNWZiMDlmZS0zYjFiLTQwZTMtYTBhNS00ZjRiYzczOWI0MTgiLCJhbGciOiJIUzI1NiJ9.eyJ1cmwiOiJNZWRpYXMvaW1hZ2VzL0hPUkFJUkVTIE9OT0EucG5nIiwiaWF0IjoxNzc5NzEyNjU5LCJleHAiOjE4MTEyNDg2NTl9.y_HMip6XR8b-g2pQxQBjBIDcxI_5yyOOX33jNFntN9U',
  schedule: [
    { id: '1', day: 'Lundi', time: '08H00 - 08H45', class: 'GRIT', coach: 'SERGIUS' },
    { id: '2', day: 'Lundi', time: '19H00 - 19H45', class: 'BODY COMBAT', coach: 'JEMES' },
    { id: '3', day: 'Mardi', time: '08H00 - 08H45', class: 'SPINNING', coach: 'KARIM' },
    { id: '4', day: 'Mardi', time: '19H00 - 19H45', class: 'DJEMBEL', coach: 'KILIANE' },
    { id: '5', day: 'Mercredi', time: '08H00 - 08H45', class: 'GRIT', coach: 'ABOU' },
    { id: '6', day: 'Mercredi', time: '19H00 - 19H45', class: 'BODY ATTACK', coach: 'SERGIUS' },
    { id: '7', day: 'Jeudi', time: '08H00 - 08H45', class: 'BODY ATTACK', coach: 'JAMES' },
    { id: '8', day: 'Jeudi', time: '19H00 - 19H45', class: 'SPINNING', coach: 'KARIM' },
    { id: '9', day: 'Vendredi', time: '08H00 - 08H45', class: 'BODY COMBAT', coach: 'SERGIUS' },
    { id: '10', day: 'Vendredi', time: '19H00 - 19H45', class: 'GRIT', coach: 'ABOU' },
    { id: '11', day: 'Samedi', time: '08H00 - 08H45', class: 'DJEMBEL', coach: 'KILIANE' },
  ],
  mediaItems: [
    { format: "16:9", type: "video", title: "Transformation Élite", category: "Vidéo", duration: "1:24", url: "https://assets.mixkit.co/videos/preview/mixkit-man-holding-barbell-with-weights-gym-34145-large.mp4" },
    { format: "16:9", type: "video", title: "Lounge & Wellness", category: "Ambiance", duration: "0:45", url: "https://assets.mixkit.co/videos/preview/mixkit-young-woman-running-on-treadmill-in-gym-40502-large.mp4" },
    { format: "16:9", type: "video", title: "Coaching Signature", category: "Review", duration: "2:10", url: "https://assets.mixkit.co/videos/preview/mixkit-sporty-man-doing-lunges-with-dumbbells-40498-large.mp4" },
    { format: "16:9", type: "photo", title: "Façade ONOA", category: "Lieu", duration: "HD", url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=800" },
    { format: "16:9", type: "photo", title: "Espace Musculation", category: "Équipement", duration: "HD", url: "https://images.unsplash.com/photo-1593079831268-3381b0db4a77?q=80&w=800" },
    { format: "1:1", type: "video", title: "Biceps Drill", category: "Drill", duration: "0:15", url: "https://assets.mixkit.co/videos/preview/mixkit-very-close-shot-of-a-man-doing-biceps-34139-large.mp4" },
    { format: "1:1", type: "photo", title: "Coach Sergius", category: "Portrait", duration: "HD", url: "https://images.unsplash.com/photo-1561044824-3c7250917631?q=80&w=800" },
    { format: "1:1", type: "photo", title: "Nutrition Shot", category: "Lifestyle", duration: "HD", url: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=800" },
    { format: "1:1", type: "photo", title: "Accessoires Expert", category: "Détail", duration: "HD", url: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?q=80&w=800" },
    { format: "9:16", type: "video", title: "Reel ONOA Pushup", category: "Social", duration: "0:30", url: "https://assets.mixkit.co/videos/preview/mixkit-woman-doing-crossfit-clapping-pushups-40520-large.mp4" },
    { format: "9:16", type: "video", title: "ONOA Training", category: "Social", duration: "0:45", url: "https://www.facebook.com/share/r/1CvwGEM5yv/" },
    { format: "9:16", type: "video", title: "Fitness Flow", category: "Social", duration: "0:50", url: "https://www.facebook.com/share/r/18acVqxYak/" },
    { format: "9:16", type: "video", title: "Body Sculpt", category: "Social", duration: "0:40", url: "https://www.facebook.com/share/r/1GYx9eDZZZ/" },
    { format: "9:16", type: "video", title: "Elite Cardio", category: "Social", duration: "0:35", url: "https://www.facebook.com/share/r/1HBWRNTr39/" },
    { format: "9:16", type: "video", title: "ONOA Session", category: "Social", duration: "1:00", url: "https://www.facebook.com/share/v/1CUbJfEe4r/" },
    { format: "9:16", type: "video", title: "Gym Vibes", category: "Social", duration: "1:20", url: "https://www.facebook.com/share/v/17gYUPf3w7/" },
    { format: "9:16", type: "video", title: "Workout Reel", category: "Social", duration: "0:25", url: "https://www.facebook.com/share/r/17qPR7KEY3/" },
    { format: "9:16", type: "video", title: "Intensity Reel", category: "Social", duration: "0:30", url: "https://www.facebook.com/share/r/1EDDKsTprD/" },
    { format: "9:16", type: "photo", title: "Story Workout", category: "Action", duration: "HD", url: "https://images.unsplash.com/photo-1518310383802-640c2de311b2?q=80&w=800" },
    { format: "9:16", type: "photo", title: "Elite View", category: "Ambiance", duration: "HD", url: "https://images.unsplash.com/photo-1579758629938-03607297fbb2?q=80&w=800" },
  ],
  goalGalleries: {
    'perte de poids': [
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1550345332-09e3ac987658?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1548690312-e3b507d8c110?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1538805060514-97d9cc17730c?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1594882645126-14020914d58d?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1599058917212-d750089bc07e?auto=format&fit=crop&q=80&w=600'
    ],
    'remise en forme': [
      'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1508962914676-134849a727f0?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1549576490-b0b4831ef60a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1554284126-aa88f22d8b74?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&q=80&w=600'
    ],
    'mobilité & pilate': [
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1575052814086-f385e2e2ad1b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1510894347713-fc3ed6fdf539?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1599447292180-45fd84092ef0?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1522844990272-649f378a504c?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1600880292203-757bb62b4baf?auto=format&fit=crop&q=80&w=600'
    ],
    'musculation': [
      'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1623874514711-0f3cdc1dd967?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1605296867304-46d5465a25f1?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?auto=format&fit=crop&q=80&w=600'
    ],
    'cours collectifs': [
      'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1549576490-b0b4831ef60a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1574680096145-d05b474e2155?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1554284126-aa88f22d8b74?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1607962837359-5e7e89f866fe?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&q=80&w=600'
    ],
    'cardio': [
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1594882645126-14020914d58d?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1476480862126-209bfaa8edc8?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1508962914676-134849a727f0?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1599447421416-3414500d18a5?auto=format&fit=crop&q=80&w=600'
    ],
    'récupération': [
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1600334089648-b0d9d3028eb2?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1591343395902-1adcb454c29e?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1510894347713-fc3ed6fdf539?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&q=80&w=600'
    ],
    'autres': [
      'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1593079831268-3381b0db4a77?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1549576490-b0b4831ef60a?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1518310383802-640c2de311b2?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?auto=format&fit=crop&q=80&w=600',
      'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&q=80&w=600'
    ]
  }
};

export const DASHBOARD_ITEMS: DashboardItem[] = [
  { id: 'planning', title: 'Planning', icon: 'Calendar', description: 'Consultez les horaires' },
  { id: 'programs', title: 'Programmes', icon: 'ClipboardList', description: 'Vos entraînements' },
  { id: 'promos', title: 'Promotions', icon: 'Tag', description: 'Offres exclusives' },
  { id: 'events', title: 'Événements', icon: 'PartyPopper', description: 'Ne manquez rien' },
  { id: 'social', title: 'Réseaux', icon: 'Instagram', description: 'Suivez-nous' },
  { id: 'whatsapp', title: 'WhatsApp', icon: 'MessageCircle', description: 'Contact direct' },
  { id: 'website', title: 'Site Web', icon: 'Globe', description: 'Plus d\'infos' },
  { id: 'tour', title: 'Visite Virtuelle', icon: 'Camera', description: 'Découvrez la salle' },
];

export const MOCK_PROMOTIONS: Promotion[] = [
  { 
    id: '1', 
    title: 'Offre Bienvenue', 
    description: '-20% sur votre premier abonnement',
    code: 'ONOA20'
  },
  { 
    id: '2', 
    title: 'Duo Pack', 
    description: 'Venez à deux, payez -30% chacun',
    code: 'DUO30'
  }
];
