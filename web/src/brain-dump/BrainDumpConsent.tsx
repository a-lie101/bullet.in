// The version of the text below. When the text changes, raise this and
// AI_CONSENT_VERSION in src/models/user.ts, so that everyone is asked again.
export const CONSENT_VERSION = 1

const API_DATA_URL = 'https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data'

// What people agree to before Claude sorts their dumps. It has to match what the
// server really sends and keeps (docs/brain-dump/spec.md, §7.2 and §7.3).
export function BrainDumpConsent() {
  return (
    <>
      <p>
        What you write in Brain dump is sent to Anthropic's Claude API, using your API key, to suggest cards. The date and
        time, your time zone and language, and the titles, columns, due dates and labels of your open and recently done
        cards are sent with it. So are the repository and number of GitHub issues on your board. Card notes and
        descriptions, and your account's name and email, are not sent.
      </p>
      <p>
        By default, Anthropic doesn't train on it and normally deletes it after about 30 days. Text its safety systems
        flag can be kept for up to 2 years.{' '}
        <a href={API_DATA_URL} target="_blank" rel="noopener noreferrer">
          How Anthropic handles API data
        </a>
      </p>
      <p>
        Suggestions can be wrong, and nothing is added until you say so. bullet.in is not a crisis or therapy service, and
        nobody is alerted about anything you write. Your dump is stored encrypted on this server and cleared 30 days after
        you review it. You can change that, or delete it, any time.
      </p>
    </>
  )
}
