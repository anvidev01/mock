import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { LegalPage } from '@/components/marketing/LegalPage'
import { policy } from '@/data/plans'

export default function PrivacyPolicy() {
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])
  return (
    <LegalPage title="Privacy policy" updated="8 Dec 2026"
      intro="What Mocklingo collects when you practise, why, and how to delete it.">
      <section id="collect">
        <h2>What we collect</h2>
        <ul>
          <li>Account details: name, email and the profile details you enter.</li>
          <li>Resumes and job descriptions you upload or paste.</li>
          <li>Interview transcripts, scores and reports.</li>
        </ul>
      </section>
      <section id="recordings">
        <h2>Voice and audio</h2>
        <p>Mocklingo does not store audio, and does not record video. When you answer by voice, your browser’s speech recognition turns speech into text and we save that text.</p>
        <p>That recognition is provided by the browser, not by us. Some browsers, including Chrome, send audio to their maker’s servers to transcribe it. If you would rather not, type your answers.</p>
      </section>
      <section id="use">
        <h2>How we use it</h2>
        <p>To run interviews, write your reports and show your progress. Your resume, job description and answers are sent to an AI model provider to generate questions and feedback. We do not use them to train models of our own.</p>
      </section>
      <section id="delete">
        <h2>Deleting and exporting your data</h2>
        <p>From <Link to="/app/settings/privacy">Settings</Link> you can export your data, delete your resumes, delete all interview transcripts (scores remain, quotes are removed) or delete your account.</p>
        <p>After you ask to delete your account it is removed once {policy.accountDeletionGraceDays} days have passed. Signing in before then cancels the deletion.</p>
      </section>
      <section id="sharing">
        <h2>Sharing</h2>
        <p>We do not sell your data or show your reports to colleges or recruiters.</p>
      </section>
      <section id="contact">
        <h2>Contact</h2>
        <p>Questions or requests: <a href="mailto:help@mocklingo.app">help@mocklingo.app</a>.</p>
      </section>
    </LegalPage>
  )
}
