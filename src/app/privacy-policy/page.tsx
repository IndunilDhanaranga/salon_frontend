import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Privacy Policy | Salon",
  description:
    "Learn how IDK Solution handles personal data when you use the Salon platform.",
};

const sections = [
  ["who-we-are", "Who we are"],
  ["roles", "Our role and salon records"],
  ["information", "Information we handle"],
  ["use", "How we use information"],
  ["sharing", "When information is shared"],
  ["international", "Processing outside Sri Lanka"],
  ["retention", "How long we keep information"],
  ["choices", "Your choices and requests"],
  ["cookies", "Cookies and device storage"],
  ["security", "Security and children"],
  ["changes", "Changes and contact"],
] as const;

export default function PrivacyPolicyPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/login" aria-label="Salon sign in">
          <span className={styles.brandMark}>S</span>
          <span>
            salon<span className={styles.brandDot}>.</span>
          </span>
        </Link>
        <Link className={styles.backLink} href="/login">
          Back to Salon
        </Link>
      </header>

      <section className={styles.hero}>
        <span className={styles.eyebrow}>
          YOUR INFORMATION, TREATED WITH CARE
        </span>
        <h1>Privacy Policy</h1>
        <p>
          This notice explains how IDK Solution handles personal information
          when salon owners, team members, and customers use the Salon platform.
        </p>
        <div className={styles.updated}>
          <span className={styles.updatedDot} />
          Last updated 18 December 2026
        </div>
      </section>

      <div className={styles.columns}>
        <nav className={styles.contents} aria-label="Privacy policy contents">
          <span className={styles.contentsTitle}>ON THIS PAGE</span>
          {sections.map(([id, label], index) => (
            <a href={`#${id}`} key={id}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>

        <article className={styles.article}>
          <section id="who-we-are">
            <h2>1. Who we are</h2>
            <p>
              Salon is a web-based workspace for salon administration,
              appointments, staff, payroll, and customer bookings. The service
              is operated by <strong>IDK Solution</strong> ("we", "us", or
              "our"). Our contact address is Police Road, Ketethenna, Kahawatta,
              Sri Lanka.
            </p>
          </section>

          <section id="roles">
            <h2>2. Our role and salon records</h2>
            <p>
              We handle account, service, support, and security information to
              operate Salon. A salon decides how it uses its own customer,
              appointment, staff, and business records. For those records, the
              salon is generally responsible for deciding why they are used; IDK
              Solution processes them to provide and secure the platform and on
              the salon’s instructions. The salon should provide its customers
              and staff with any additional privacy information they need.
            </p>
            <p>
              If your information was entered by a salon, contact that salon
              first about the record. We will assist the salon with requests
              where appropriate and handle information for which IDK Solution is
              responsible.
            </p>
          </section>

          <section id="information">
            <h2>3. Information we handle</h2>
            <ul>
              <li>
                <strong>Account and salon details:</strong> name, email address,
                phone number, salon name, sign-in credentials, and workspace
                settings.
              </li>
              <li>
                <strong>Salon operations:</strong> staff names and contact or
                role details, payroll and commission records, services,
                appointments, orders, branch details, and related amounts,
                payment status, payment references, and receipts submitted for
                subscription renewal.
              </li>
              <li>
                <strong>Customer bookings:</strong> customer name, requested
                service, salon or branch, appointment date and time, and booking
                status. If a salon enables WhatsApp bookings, we may also handle
                the customer’s WhatsApp number or account ID, profile name, and
                messages or choices used in the guided booking conversation.
              </li>
              <li>
                <strong>Technical and device details:</strong> session and
                security events, basic browser and device information, and
                push-notification subscription details if you enable browser
                notifications.
              </li>
              <li>
                <strong>Google sign-in details:</strong> if you choose Google
                sign-in, the account information Google returns to verify your
                sign-in, such as your name and email address.
              </li>
            </ul>
          </section>

          <section id="use">
            <h2>4. How we use information</h2>
            <p>We use information as needed to:</p>
            <ul>
              <li>create and secure accounts and salon workspaces;</li>
              <li>
                provide appointments, staff, payroll, order, and reporting
                features;
              </li>
              <li>
                deliver requested WhatsApp booking and browser notification
                features;
              </li>
              <li>respond to support requests and maintain the service;</li>
              <li>
                detect fraud, abuse, security issues, and service faults; and
              </li>
              <li>
                meet applicable legal obligations and protect legal rights.
              </li>
            </ul>
            <p>
              We process information on an appropriate lawful basis under
              applicable Sri Lankan law, such as to provide a requested service,
              meet a legal obligation, protect the service, or where consent is
              required and has been given. We do not sell personal information
              or use it to build advertising profiles.
            </p>
          </section>

          <section id="sharing">
            <h2>5. When information is shared</h2>
            <p>We share information only as needed with:</p>
            <ul>
              <li>
                the salon and its authorized users, for records belonging to
                that salon;
              </li>
              <li>
                service providers that host, secure, support, or deliver Salon
                features, including email and browser push delivery providers;
              </li>
              <li>
                Google, when you choose Google sign-in, and Meta/WhatsApp when a
                salon connects WhatsApp bookings or messages are processed
                through WhatsApp; and
              </li>
              <li>
                authorities or other parties where disclosure is required by law
                or needed to protect people, the service, or legal rights.
              </li>
            </ul>
            <p>
              Providers receive only the information needed for their role and
              are expected to protect it under their applicable terms and
              obligations. Their own privacy notices also apply to information
              they collect directly.
            </p>
          </section>

          <section id="international">
            <h2>6. Processing outside Sri Lanka</h2>
            <p>
              Some service providers, including Google and Meta, may process
              information in countries outside Sri Lanka. Where information is
              transferred or accessed across borders, we take steps required by
              applicable Sri Lankan law to protect it.
            </p>
          </section>

          <section id="retention">
            <h2>7. How long we keep information</h2>
            <p>
              We keep information for as long as needed to provide the service,
              maintain salon records, resolve disputes, protect security, and
              meet legal obligations. A salon may control the retention of
              records it manages in its workspace. In the WhatsApp booking
              feature, an unfinished conversation is configured to expire after
              24 hours; technical event identifiers used to prevent duplicate
              processing may be kept for up to 30 days. Backups and security
              records may remain for a limited period as they rotate through
              normal operational processes.
            </p>
          </section>

          <section id="choices">
            <h2>8. Your choices and requests</h2>
            <p>
              You can ask us to provide access to, correct, or delete personal
              information we handle, or raise an objection or withdraw consent
              where consent is the basis for processing. Some requests may be
              limited by law, another person’s rights, or records a salon must
              keep. For a salon-managed record, please contact the salon; we
              will help route a request where appropriate. We will respond under
              applicable Sri Lankan law, including the Personal Data Protection
              Act, No. 9 of 2022, as amended.
            </p>
            <p>
              You can turn off browser notifications in your device or browser
              settings. You may also contact us using the details in section 11.
              We may need to verify your identity before acting on a request.
            </p>
            <p>
              Follow our{" "}
              <Link href="/data-deletion">data deletion instructions</Link>
              to submit a deletion request.
            </p>
          </section>

          <section id="cookies">
            <h2>9. Cookies and device storage</h2>
            <p>
              Salon uses an essential, secure session cookie to keep you signed
              in. The app also stores your language preference and, if you
              enable notifications, information needed to recognize that browser
              and deliver those notifications. You can clear or block cookies
              and local storage in your browser, though sign-in and some
              features may then stop working. We do not currently use
              third-party advertising cookies or analytics trackers.
            </p>
          </section>

          <section id="security">
            <h2>10. Security and children</h2>
            <p>
              We use technical and organizational safeguards appropriate to the
              service, including access controls, protected sign-in sessions,
              and safeguards for credentials and WhatsApp access tokens. No
              internet service can guarantee absolute security. If you believe
              information in Salon has been exposed, contact us promptly.
            </p>
            <p>
              Salon is business software and is not designed for children to
              create accounts. Salons are responsible for providing suitable
              information and obtaining any permission required before entering
              a child’s personal information.
            </p>
          </section>

          <section id="changes">
            <h2>11. Changes and contact</h2>
            <p>
              We may update this policy when the service or applicable law
              changes. The updated date at the top of this page shows when the
              latest version was published.
            </p>
            <div className={styles.contactCard}>
              <span className={styles.contactIcon} aria-hidden="true">
                ✳
              </span>
              <div>
                <strong>Questions or privacy requests?</strong>
                <p>
                  IDK Solution · Police Road, Ketethenna, Kahawatta, Sri Lanka
                </p>
                <a href="mailto:indunildhanaranga@gmail.com">
                  indunildhanaranga@gmail.com
                </a>
              </div>
            </div>
            <p className={styles.authorityLink}>
              You may also visit the{" "}
              <a
                href="https://www.dpa.gov.lk/"
                target="_blank"
                rel="noreferrer"
              >
                Data Protection Authority of Sri Lanka
              </a>
              .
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
        <Link href="/terms">Terms of Service</Link>
        <Link href="/data-deletion">Data Deletion</Link>
        <span>Privacy matters in every appointment.</span>
        <Link href="/login">
          Return to sign in <span aria-hidden="true">↗</span>
        </Link>
      </footer>
    </main>
  );
}
