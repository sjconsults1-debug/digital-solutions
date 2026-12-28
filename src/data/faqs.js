// Preset FAQ answers for the demo chatbot.
// The chatbot matches a user's message against the keywords and question
// text. It is NOT connected to a live AI model — see README limitations.

export const faqs = [
  {
    question: 'What services do you offer?',
    answer:
      'We help with government services (Aadhaar, PAN, passport), banking and KYC, education and exam forms, business registrations, utility bills, and health/insurance paperwork. Use the service search on this page to find what you need.',
    keywords: ['services', 'offer', 'help', 'do you', 'provide', 'what can'],
  },
  {
    question: 'How do I get started?',
    answer:
      'Search for the service you need above, then fill the enquiry form. We will receive your details via WhatsApp and get back to you with the documents required and next steps.',
    keywords: ['start', 'begin', 'enquiry', 'contact', 'how to', 'first step'],
  },
  {
    question: 'Is my data safe?',
    answer:
      'This is a demo. Enquiries are stored only in your browser (localStorage) and are NOT sent to any server. Do not share Aadhaar numbers, OTPs, passwords or identity documents through this demo.',
    keywords: ['safe', 'secure', 'privacy', 'data', 'otp', 'aadhaar', 'password'],
  },
  {
    question: 'Are you a government website?',
    answer:
      'No. Smart Digital Solutions is a private assistance service. We are not affiliated with or endorsed by any government department or agency.',
    keywords: ['government', 'official', 'affiliated', 'approved', 'agency'],
  },
  {
    question: 'How much do you charge?',
    answer:
      'Pricing depends on the service and complexity. After you submit an enquiry we will share a clear quote before any work begins. Government fees are paid directly by you to the official portal.',
    keywords: ['charge', 'cost', 'price', 'fee', 'fees', 'how much', 'payment'],
  },
  {
    question: 'Which documents do I need?',
    answer:
      'It varies by service. Generally you need a photo ID, address proof and the relevant existing documents. Tell us the service in the enquiry form and we will send a tailored checklist.',
    keywords: ['documents', 'papers', 'proof', 'required', 'need', 'checklist'],
  },
  {
    question: 'Do you support regional languages?',
    answer:
      'The website is in English for now. Our team can assist in multiple Indian languages over WhatsApp and in person.',
    keywords: ['language', 'hindi', 'regional', 'tamil', 'telugu', 'translate'],
  },
  {
    question: 'How long does it take?',
    answer:
      'Simple services can be done the same day; government processing times depend on the department. We will give you a realistic timeline after reviewing your enquiry.',
    keywords: ['time', 'long', 'duration', 'how many days', 'timeline', 'fast'],
  },
]

// Pick the best-matching FAQ for a free-text message.
export function matchFaq(message) {
  const text = message.toLowerCase()
  let best = null
  let bestScore = 0

  for (const faq of faqs) {
    let score = 0
    if (faq.question.toLowerCase().includes(text)) score += 5
    for (const kw of faq.keywords) {
      if (text.includes(kw)) score += 2
    }
    if (score > bestScore) {
      bestScore = score
      best = faq
    }
  }

  return bestScore > 0 ? best : null
}
