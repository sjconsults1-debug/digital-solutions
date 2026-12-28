import { SITE } from '../config.js'

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container narrow">
        <div className="section-head" style={{ textAlign: 'left' }}>
          <span className="eyebrow">Legal</span>
          <h1>Terms & Conditions</h1>
          <p>General terms for using the {SITE.name} website.</p>
        </div>

        <div className="page-card prose">
          <h2>1. Private Assistance Service</h2>
          <p>
            {SITE.name} is a private digital documentation and online application assistance
            service located in {SITE.location}. We are not affiliated with, endorsed by, or
            operating on behalf of any government department or agency.
          </p>

          <h2>2. Information Requiring Verification</h2>
          <p>
            Service descriptions, document checklists, eligibility criteria, fees, and estimated
            processing times shown on this website are for general guidance only and must be
            verified against the latest official department portals before submission.
          </p>

          <h2>3. Government Fees & Guarantees</h2>
          <p>
            Official government fees are paid directly to the respective portals. We do not
            guarantee approval times or decisions made by government or third-party authorities.
          </p>

          <h2>4. Demo Stage Limitations</h2>
          <p>
            In the current demo build, the admin dashboard is a UI preview only and does not
            include live authentication. Do not enter real customer records or sensitive personal
            information until a secured backend (such as Supabase with Row Level Security) is
            configured.
          </p>
        </div>
      </div>
    </section>
  )
}
