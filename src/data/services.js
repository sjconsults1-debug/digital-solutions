// Service catalogue for Smart Digital Solutions.
// Each service belongs to a category and carries search keywords so the
// search box can match either the visible name or hidden terms.

export const categories = [
  {
    id: 'government',
    name: 'Government Services',
    icon: 'Landmark',
    description: 'Help with official paperwork, certificates and scheme applications.',
  },
  {
    id: 'finance',
    name: 'Financial & Banking',
    icon: 'Banknote',
    description: 'Account opening, KYC, loans and subsidy assistance.',
  },
  {
    id: 'education',
    name: 'Education & Exams',
    icon: 'GraduationCap',
    description: 'Admissions, exam forms, certificates and scholarship aid.',
  },
  {
    id: 'business',
    name: 'Business & Legal',
    icon: 'Briefcase',
    description: 'Registrations, licences, tax and compliance support.',
  },
  {
    id: 'utilities',
    name: 'Utilities & Bills',
    icon: 'Plug',
    description: 'Connections, bill payments and address updates.',
  },
  {
    id: 'health',
    name: 'Health & Insurance',
    icon: 'HeartPulse',
    description: 'ABHA, policies, claims and hospital paperwork.',
  },
]

export const services = [
  // Government
  {
    id: 'aadhaar-update',
    name: 'Aadhaar Update / Correction',
    category: 'government',
    description: 'Update address, mobile number or name on your Aadhaar.',
    keywords: ['uidai', 'address', 'mobile', 'demographic', 'biometric'],
  },
  {
    id: 'pan-apply',
    name: 'PAN Card Application',
    category: 'government',
    description: 'New PAN, corrections and reprint of lost PAN cards.',
    keywords: ['income tax', 'tin', 'nsdl', 'utii', 'tan'],
  },
  {
    id: 'voter-id',
    name: 'Voter ID (EPIC) Services',
    category: 'government',
    description: 'Apply, correct or link your Voter ID with Aadhaar.',
    keywords: ['nvsp', 'election', 'form 6', 'form 8'],
  },
  {
    id: 'ration-card',
    name: 'Ration Card Services',
    category: 'government',
    description: 'New ration card, member addition and address transfer.',
    keywords: ['pds', 'food', 'nfsa', 'bpl'],
  },
  {
    id: 'passport',
    name: 'Passport Application',
    category: 'government',
    description: 'Fresh or renewal passport with document checklist.',
    keywords: ['seva kendra', 'psk', 'travel', 'tatkal'],
  },
  {
    id: 'birth-cert',
    name: 'Birth / Death Certificate',
    category: 'government',
    description: 'Obtain or correct birth and death certificates.',
    keywords: ['crb', 'municipality', 'corporation'],
  },

  // Finance
  {
    id: 'bank-account',
    name: 'Bank Account Opening',
    category: 'finance',
    description: 'Assistance with savings and zero-balance accounts.',
    keywords: ['kya', 'kyc', 'jan dhan', 'sb'],
  },
  {
    id: 'kyc-update',
    name: 'KYC / Re-KYC',
    category: 'finance',
    description: 'Complete your bank and wallet KYC updates.',
    keywords: ['e-kyc', 'aadhaar seeding', 'Video KYC'],
  },
  {
    id: 'loan-help',
    name: 'Loan & Subsidy Assistance',
    category: 'finance',
    description: 'Guidance for personal, agriculture and government loans.',
    keywords: ['mudra', 'pmkisan', 'emi', 'interest'],
  },
  {
    id: 'pension',
    name: 'Pension Schemes',
    category: 'finance',
    description: 'Apply for old-age, widow and labour pension schemes.',
    keywords: ['pmvm', 'epfo', 'pf', 'retirement'],
  },

  // Education
  {
    id: 'admission',
    name: 'School / College Admission',
    category: 'education',
    description: 'Fill and submit admission and entrance forms.',
    keywords: ['form', 'merit', 'counselling', 'seat'],
  },
  {
    id: 'exam-form',
    name: 'Exam Form Filling',
    category: 'education',
    description: 'Board, competitive and recruitment exam applications.',
    keywords: ['ssc', 'upsc', 'jee', 'neet', 'hall ticket'],
  },
  {
    id: 'scholarship',
    name: 'Scholarship Applications',
    category: 'education',
    description: 'Apply for state and central scholarship schemes.',
    keywords: ['nsp', 'post matric', 'merit', 'fee'],
  },
  {
    id: 'cert-duplicate',
    name: 'Duplicate Certificates',
    category: 'education',
    description: 'Request duplicate marksheets and degree certificates.',
    keywords: ['transcript', 'marksheet', 'degree', 'duplicate'],
  },

  // Business
  {
    id: 'gst',
    name: 'GST Registration & Filing',
    category: 'business',
    description: 'GSTIN registration, returns and amendment help.',
    keywords: ['tax', 'invoice', 'itc', 'composition'],
  },
  {
    id: 'msme',
    name: 'MSME / Udyam Registration',
    category: 'business',
    description: 'Register your micro, small or medium enterprise.',
    keywords: ['udyog', 'udyam', 'enterprise', 'small business'],
  },
  {
    id: 'shop-license',
    name: 'Shop & Trade Licence',
    category: 'business',
    description: 'Municipal and trade licence applications.',
    keywords: ['establishment', 'fssai', 'trade'],
  },
  {
    id: 'trademark',
    name: 'Trademark & IP Help',
    category: 'business',
    description: 'Guidance on trademark search and filing.',
    keywords: ['ip', 'logo', 'brand', 'copyright'],
  },

  // Utilities
  {
    id: 'electricity',
    name: 'Electricity Connection',
    category: 'utilities',
    description: 'New connection, name transfer and bill payments.',
    keywords: ['discom', 'meter', 'power', 'bill'],
  },
  {
    id: 'water',
    name: 'Water & Sewage Services',
    category: 'utilities',
    description: 'New water connection and tax payments.',
    keywords: ['jal', 'board', 'sewerage'],
  },
  {
    id: 'gas',
    name: 'LPG / Gas Connection',
    category: 'utilities',
    description: 'New LPG connection and KYC for subsidies.',
    keywords: ['pahal', 'cylinder', 'svc', 'distributor'],
  },
  {
    id: 'mobile-port',
    name: 'Mobile & DTH Services',
    category: 'utilities',
    description: 'Recharge, MNP and connection updates.',
    keywords: ['mnp', 'port', 'dth', 'recharge'],
  },

  // Health
  {
    id: 'abha',
    name: 'ABHA / Health ID',
    category: 'health',
    description: 'Create and link your Ayushman Bharat Health Account.',
    keywords: ['ayushman', 'health record', 'ndhm'],
  },
  {
    id: 'insurance',
    name: 'Insurance Policy Help',
    category: 'health',
    description: 'Buy, renew and claim health and life policies.',
    keywords: ['pmjay', 'mediclaim', 'premium', 'claim'],
  },
  {
    id: 'vaccine',
    name: 'Vaccination Certificate',
    category: 'health',
    description: 'Download and correct vaccination certificates.',
    keywords: ['covid', 'cowin', 'dose', 'certificate'],
  },
]

export function getServicesByCategory(categoryId) {
  return services.filter((s) => s.category === categoryId)
}
