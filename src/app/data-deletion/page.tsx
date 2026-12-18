import type { Metadata } from "next";
import Link from "next/link";
import styles from "../privacy-policy/page.module.css";

export const metadata: Metadata = {
  title: "Data Deletion Instructions | Salon",
  description:
    "How to request deletion of personal information connected with the Salon platform.",
};

const sections = [
  ["request", "Request deletion from Salon"],
  ["include", "What to include"],
  ["roles", "If you are a customer or staff member"],
  ["meta", "Remove Salon from Meta"],
  ["whatsapp", "Disconnect WhatsApp bookings"],
  ["processing", "How we handle the request"],
] as const;

export default function DataDeletionPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/login" aria-label="Salon sign in">
          <span className={styles.brandMark}>S</span>
          <span>
            salon<span className={styles.brandDot}>.</span>
          </span>
        </Link>
        <Link className={styles.backLink} href="/privacy-policy">
          Privacy Policy
        </Link>
      </header>

      <section className={styles.hero}>
        <span className={styles.eyebrow}>YOUR DATA, YOUR REQUEST</span>
        <h1>Data Deletion</h1>
        <p>
          Use these instructions to request deletion of personal information
          associated with Salon, including information connected through Meta.
        </p>
        <div className={styles.updated}>
          <span className={styles.updatedDot} />
          Last updated 18 December 2026
        </div>
      </section>

      <div className={styles.columns}>
        <nav
          className={styles.contents}
          aria-label="Data deletion instructions"
        >
          <span className={styles.contentsTitle}>ON THIS PAGE</span>
          {sections.map(([id, label], index) => (
            <a href={`#${id}`} key={id}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>

        <article className={styles.article}>
          <section id="request">
            <h2>1. Request deletion from Salon</h2>
            <p>
              Email IDK Solution at the address below with the subject “Salon
              data deletion request.” You can make a request even if you can no
              longer sign in. We will confirm receipt and may contact you to
              verify that you are authorized to request deletion.
            </p>
            <div className={styles.contactCard}>
              <span className={styles.contactIcon} aria-hidden="true">
                ✳
              </span>
              <div>
                <strong>Send a deletion request</strong>
                <p>
                  IDK Solution · Police Road, Ketethenna, Kahawatta, Sri Lanka
                </p>
                <a href="mailto:indunildhanaranga@gmail.com?subject=Salon%20data%20deletion%20request">
                  indunildhanaranga@gmail.com
                </a>
              </div>
            </div>
          </section>

          <section id="include">
            <h2>2. What to include</h2>
            <p>To help us find the relevant information, include:</p>
            <ul>
              <li>
                your name and the email address or phone number linked to Salon;
              </li>
              <li>
                the salon workspace name, if the request concerns a workspace;
              </li>
              <li>
                whether the request concerns a Salon account, a staff record, a
                customer booking, or Meta/WhatsApp connection data; and
              </li>
              <li>
                the Meta account email or name used to connect, if relevant and
                different from your Salon account.
              </li>
            </ul>
            <p>
              Please do not email your password, payment card details, or a copy
              of an identity document unless we specifically explain why
              additional verification is necessary and how to provide it
              securely.
            </p>
          </section>

          <section id="roles">
            <h2>3. If you are a customer or staff member</h2>
            <p>
              If a salon entered your appointment, order, staff, or payroll
              information, contact that salon first and ask it to delete or
              correct the record. The salon manages those workspace records. If
              you cannot reach the salon, email IDK Solution and tell us which
              salon is involved; we will help route the request where
              appropriate.
            </p>
          </section>

          <section id="meta">
            <h2>4. Remove Salon from Meta</h2>
            <p>
              To remove Salon’s connection to your Facebook account, open{" "}
              <a
                href="https://www.facebook.com/settings?tab=applications"
                target="_blank"
                rel="noreferrer"
              >
                Facebook Apps and Websites settings
              </a>
              , find Salon, and remove it. Then open “View Removed Apps and
              Websites,” select Salon, and choose “Send Request” if that option
              is shown. This asks the app to delete the data associated with
              your Meta account. Meta may change the names or location of these
              settings.
            </p>
            <p>
              Removing Salon in Meta revokes that Meta connection. It does not
              automatically remove a Salon workspace or salon booking records
              already stored in Salon. Send the email request above for those
              records as well.
            </p>
          </section>

          <section id="whatsapp">
            <h2>5. Disconnect WhatsApp bookings</h2>
            <p>
              If you are a salon owner, sign in to Salon, open
              <strong> WhatsApp bookings</strong>, and choose
              <strong> Disconnect</strong>. To revoke the remaining Meta
              business authorization, remove Salon from the connected app’s
              Business Integrations settings in Meta. This stops the connection
              but does not by itself delete the salon’s existing customer
              booking or message data; request that deletion by email or ask the
              salon to do so.
            </p>
          </section>

          <section id="processing">
            <h2>6. How we handle the request</h2>
            <p>
              After verifying the request, we will delete or de-identify
              information we are responsible for where deletion is appropriate.
              We may keep limited information where required by law or needed
              for security, accounting, dispute resolution, or to protect legal
              rights. Information held in backups may remain until those backups
              are rotated out. If we cannot delete particular information, we
              will explain the reason where the law permits.
            </p>
            <p>
              For more detail about information handled by Salon and how to
              contact us, read the{" "}
              <Link href="/privacy-policy">Privacy Policy</Link>.
            </p>
          </section>
        </article>
      </div>

      <footer className={styles.footer}>
        <Link className={styles.brand} href="/login">
          <span className={styles.brandMark}>S</span>
          <span>
            salon<span className={styles.brandDot}>.</span>
          </span>
        </Link>
        <Link href="/privacy-policy">Privacy Policy</Link>
        <Link href="/terms">Terms of Service</Link>
        <Link href="/login">
          Return to sign in <span aria-hidden="true">↗</span>
        </Link>
      </footer>
    </main>
  );
}
