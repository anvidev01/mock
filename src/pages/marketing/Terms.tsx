import { Link } from 'react-router-dom'
import { LegalPage } from '@/components/marketing/LegalPage'
import { entitlements, rules } from '@/data/plans'

export default function Terms() {
  const free = entitlements.Free
  return (
    <LegalPage title="Terms of use" updated="8 Dec 2026"
      intro="These terms cover your use of Mocklingo, a practice tool for placement and job interviews. By creating an account you agree to them.">
      <section id="account">
        <h2>Your account</h2>
        <p>You need an email address to sign up. Keep your password to yourself; you are responsible for what happens under your account. You can delete the account at any time from Settings.</p>
      </section>
      <section id="plans">
        <h2>Plans</h2>
        <ul>
          <li>Free: {free.interviewsPerMonth} interviews a month, up to {free.maxMinutes} minutes each, with a basic report.</li>
          <li>A session shorter than {rules.shortSessionMinutes} minutes does not use an interview from your allowance.</li>
          <li>Paid plans aren’t open yet. Mocklingo does not currently charge anything or collect payment details.</li>
        </ul>
        <p>Prices shown on <Link to="/pricing">Pricing</Link> are planned and are not an offer. Terms for paid plans will be published before they open.</p>
      </section>
      <section id="use">
        <h2>Acceptable use</h2>
        <ul>
          <li>Use Mocklingo to practise for your own interviews.</li>
          <li>Do not upload a resume or job description you have no right to share.</li>
          <li>Do not try to extract the question bank, overload the service, or get into other people's accounts.</li>
        </ul>
      </section>
      <section id="feedback">
        <h2>Scores and feedback</h2>
        <p>Reports are generated automatically against a rubric. They are practice feedback and can be wrong. A score is not a prediction of whether any company will hire you. If you think a score is wrong, write to us.</p>
      </section>
      <section id="content">
        <h2>Your content</h2>
        <p>Your resume and answers stay yours. We use them only to run the service for you, as described in the <Link to="/privacy">privacy policy</Link>.</p>
      </section>
      <section id="changes">
        <h2>Changes and contact</h2>
        <p>If these terms change in a way that affects you, we will email you before the change applies. Questions: <a href="mailto:help@mocklingo.app">help@mocklingo.app</a>.</p>
      </section>
    </LegalPage>
  )
}
