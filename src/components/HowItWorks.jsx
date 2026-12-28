import { Search, MessageSquareText, FileCheck2 } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    icon: Search,
    title: 'Choose a service',
    description:
      'Browse or search the service catalogue to find the digital documentation or application support you need.',
  },
  {
    number: '02',
    icon: MessageSquareText,
    title: 'Share basic details',
    description:
      'Submit the short enquiry form (name, mobile number, and service) or tap WhatsApp to start a conversation. Never share OTPs or passwords.',
  },
  {
    number: '03',
    icon: FileCheck2,
    title: 'Get checklist & apply',
    description:
      'We confirm the required documents, estimated timeline, and pricing before guiding you through the official process.',
  },
]

export default function HowItWorks() {
  return (
    <section className="section section-alt" id="how-it-works">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">Simple process</span>
          <h2>How it works</h2>
          <p>Three clear steps from enquiry to application assistance.</p>
        </div>

        <div className="steps-grid">
          {STEPS.map((step) => {
            const Icon = step.icon
            return (
              <div key={step.number} className="step-card">
                <div className="step-top">
                  <span className="step-icon">
                    <Icon size={20} />
                  </span>
                  <span className="step-num">{step.number}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
