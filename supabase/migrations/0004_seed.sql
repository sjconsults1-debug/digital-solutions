-- ===========================================================================
-- 0004_seed.sql
-- Seed the services catalogue. Categories match src/data/services.js so the
-- public website categories line up. All seeded services are active.
-- Re-runnable: uses ON CONFLICT DO NOTHING on a transient key is not possible
-- without a unique title; safe to run once. To re-seed, truncate first.
-- ===========================================================================

insert into public.services (title, category, description, is_active) values
  -- Government Services
  ('Aadhaar Update / Correction', 'government', 'Update address, mobile number or name on your Aadhaar.', true),
  ('PAN Card Application', 'government', 'New PAN, corrections and reprint of lost PAN cards.', true),
  ('Voter ID (EPIC) Services', 'government', 'Apply, correct or link your Voter ID with Aadhaar.', true),
  ('Ration Card Services', 'government', 'New ration card, member addition and address transfer.', true),
  ('Passport Application', 'government', 'Fresh or renewal passport with document checklist.', true),
  ('Birth / Death Certificate', 'government', 'Obtain or correct birth and death certificates.', true),
  -- Financial & Banking
  ('Bank Account Opening', 'finance', 'Assistance with savings and zero-balance accounts.', true),
  ('KYC / Re-KYC', 'finance', 'Complete your bank and wallet KYC updates.', true),
  ('Loan & Subsidy Assistance', 'finance', 'Guidance for personal, agriculture and government loans.', true),
  ('Pension Schemes', 'finance', 'Apply for old-age, widow and labour pension schemes.', true),
  -- Education & Exams
  ('School / College Admission', 'education', 'Fill and submit admission and entrance forms.', true),
  ('Exam Form Filling', 'education', 'Board, competitive and recruitment exam applications.', true),
  ('Scholarship Applications', 'education', 'Apply for state and central scholarship schemes.', true),
  ('Duplicate Certificates', 'education', 'Request duplicate marksheets and degree certificates.', true),
  -- Business & Legal
  ('GST Registration & Filing', 'business', 'GSTIN registration, returns and amendment help.', true),
  ('MSME / Udyam Registration', 'business', 'Register your micro, small or medium enterprise.', true),
  ('Shop & Trade Licence', 'business', 'Municipal and trade licence applications.', true),
  ('Trademark & IP Help', 'business', 'Guidance on trademark search and filing.', true),
  -- Utilities & Bills
  ('Electricity Connection', 'utilities', 'New connection, name transfer and bill payments.', true),
  ('Water & Sewage Services', 'utilities', 'New water connection and tax payments.', true),
  ('LPG / Gas Connection', 'utilities', 'New LPG connection and KYC for subsidies.', true),
  ('Mobile & DTH Services', 'utilities', 'Recharge, MNP and connection updates.', true),
  -- Health & Insurance
  ('ABHA / Health ID', 'health', 'Create and link your Ayushman Bharat Health Account.', true),
  ('Insurance Policy Help', 'health', 'Buy, renew and claim health and life policies.', true),
  ('Vaccination Certificate', 'health', 'Download and correct vaccination certificates.', true);
