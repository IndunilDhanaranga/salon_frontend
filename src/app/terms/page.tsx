import type { Metadata } from "next";
import Link from "next/link";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Terms of Service | Salon",
  description:
    "Terms for using the Salon workspace and related appointment features.",
};

const sections = [
  ["agreement", "Agreement and service"],
  ["accounts", "Accounts and access"],
  ["salon-duties", "Salon responsibilities"],
  ["bookings", "Appointments and WhatsApp"],
  ["plans", "Trials, plans, and payment"],
  ["your-data", "Your information"],
  ["ownership", "Platform rights and acceptable use"],
  ["providers", "Third-party services"],
  ["suspension", "Suspension and ending use"],
  ["availability", "Availability and liability"],
  ["law", "Sri Lankan law"],
  ["contact", "Changes and contact"],
] as const;

export default function TermsPage() {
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
          CLEAR TERMS FOR YOUR SALON WORKSPACE
        </span>
        <h1>Terms of Service</h1>
        <p>
          These terms explain the rules for using Salon, the salon management
          workspace operated by IDK Solution.
        </p>
        <div className={styles.updated}>
          <span className={styles.updatedDot} />
          Last updated 18 December 2026
        </div>
      </section>

      <div className={styles.columns}>
        <nav className={styles.contents} aria-label="Terms contents">
          <span className={styles.contentsTitle}>ON THIS PAGE</span>
          {sections.map(([id, label], index) => (
            <a href={`#${id}`} key={id}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              {label}
            </a>
          ))}
        </nav>

        <article className={styles.article}>
          <section id="agreement">
            <h2>1. Agreement and service</h2>
            <p>
              These Terms of Service ("Terms") apply when you access or use
              Salon at salon.idksolution.lk and its related features. By
              creating an account or continuing to use Salon after these Terms
              are presented, you agree to them. If you use Salon for a salon or
              other business, you confirm that you are allowed to accept these
              Terms for that business. If you do not agree, do not use the
              service.
            </p>
            <p>
              Salon provides online tools for salon workspaces, appointments,
              staff, payroll records, orders, reporting, and optional customer
              bookings through WhatsApp. These Terms are between you and IDK
              Solution; the salon remains the provider of its salon and
              appointment services.
            </p>
            <p>
              Payroll, pricing, and reporting tools support business
              recordkeeping. You remain responsible for checking calculations,
              meeting tax and employment obligations, approving payroll, and
              making payments. Salon does not file statutory returns or pay
              employees for you.
            </p>
          </section>

          <section id="accounts">
            <h2>2. Accounts and access</h2>
            <p>
              Provide accurate registration and workspace information and keep
              it up to date. You are responsible for protecting your sign-in
              details, choosing appropriate access for team members, and
              activity under your account. Tell us promptly if you suspect
              unauthorized access. Do not share accounts in a way that bypasses
              Salon’s user roles or security controls.
            </p>
            <p>
              Workspace owners are responsible for removing team access when a
              person no longer needs it and for ensuring each team member is
              permitted to use the workspace.
            </p>
          </section>

          <section id="salon-duties">
            <h2>3. Salon responsibilities</h2>
            <p>When using Salon for your business, you must:</p>
            <ul>
              <li>
                use the service in accordance with Sri Lankan law and these
                Terms;
              </li>
              <li>
                provide accurate service, branch, price, availability, staff,
                and booking information;
              </li>
              <li>
                ensure you have the authority and lawful basis to enter
                information about customers and staff, and give them any notices
                required by law;
              </li>
              <li>
                manage your own customer relationships, service terms, prices,
                appointment confirmations, cancellations, refunds, and
                complaints; and
              </li>
              <li>
                keep your business records and any separate backups you need.
              </li>
            </ul>
          </section>

          <section id="bookings">
            <h2>4. Appointments and WhatsApp</h2>
            <p>
              Salon helps salons organize appointment information. The salon is
              responsible for deciding whether to accept a booking and for
              delivering the service. A booking request through WhatsApp is
              subject to the salon’s availability and any confirmation shown to
              the customer. Salon does not guarantee a particular service,
              appointment, result, or customer attendance.
            </p>
            <p>
              WhatsApp booking requires the salon to connect an eligible
              WhatsApp Business account. The salon must have authority to
              connect that account and follow Meta’s and WhatsApp’s terms and
              policies. Meta or WhatsApp may change, limit, or discontinue their
              services independently of IDK Solution.
            </p>
            <p>
              If you are a customer booking with a salon, the salon’s own
              service terms apply to the treatment, price, payment,
              cancellations, and any refund. Contact the salon directly about
              those matters.
            </p>
          </section>

          <section id="plans">
            <h2>5. Trials, plans, and payment</h2>
            <p>
              Trial availability, plan features, prices, currency, and billing
              periods are shown in Salon. A trial may end on the date shown in
              your workspace. A paid plan or renewal is subject to the terms
              shown when it is assigned or requested. We may update prices for
              future terms and will show or communicate the applicable price
              before a new paid term is accepted.
            </p>
            <p>
              Salon’s current renewal process uses a payment reference and may
              request a bank-transfer receipt for review. Sending a receipt is a
              renewal request; it does not itself confirm payment or extend a
              subscription. Access is renewed only after the request is approved
              and the updated term appears in the workspace. Salon does not
              currently automatically charge a saved payment card.
            </p>
            <p>
              A seven-day grace period currently applies to paid subscriptions
              after expiry. After it ends, access to paid features may be
              limited or suspended until renewal is approved. Expiry or
              cancellation does not by itself delete the salon’s stored records;
              see our <Link href="/privacy-policy">Privacy Policy</Link>. If you
              believe a renewal or payment record is incorrect, contact us using
              section 12.
            </p>
          </section>

          <section id="your-data">
            <h2>6. Your information</h2>
            <p>
              You and your salon retain your rights to information you submit.
              You give IDK Solution permission to host, use, transmit, and
              protect that information as needed to provide, maintain, and
              secure Salon, and to meet legal obligations. You are responsible
              for ensuring that your use of customer and staff information is
              lawful. Our handling of personal information is described in the{" "}
              <Link href="/privacy-policy">Privacy Policy</Link>.
            </p>
            <p>
              Do not submit information you are not authorized to use, or
              information that is unlawful, harmful, or unrelated to the
              workspace. Do not put sensitive personal information into Salon
              unless the feature is intended for it and you have an appropriate
              legal basis and safeguards.
            </p>
          </section>

          <section id="ownership">
            <h2>7. Platform rights and acceptable use</h2>
            <p>
              IDK Solution and its licensors own Salon, including its software,
              design, and branding. We give you a limited, non-exclusive,
              revocable right to use the service for your business while your
              account and subscription allow it. These Terms do not transfer
              ownership of Salon to you.
            </p>
            <p>You must not:</p>
            <ul>
              <li>
                break, probe, or bypass the service’s security or access
                controls;
              </li>
              <li>
                copy, resell, sublicense, reverse engineer, or interfere with
                Salon except where applicable law permits;
              </li>
              <li>
                upload malware, unlawful content, or information that violates
                another person’s rights; or
              </li>
              <li>
                use Salon to send unsolicited messages, commit fraud, or disrupt
                another salon’s workspace.
              </li>
            </ul>
          </section>

          <section id="providers">
            <h2>8. Third-party services</h2>
            <p>
              Some features rely on third-party services, including Google
              sign-in, Meta/WhatsApp, hosting, email delivery, and browser push
              providers. Their services are governed by their own terms and
              privacy notices. IDK Solution is not responsible for a third-party
              service’s independent actions or availability, but this does not
              remove any rights you have under applicable law.
            </p>
          </section>

          <section id="suspension">
            <h2>9. Suspension and ending use</h2>
            <p>
              You may stop using Salon and ask us to close your workspace by
              contacting us. We may restrict or suspend access if necessary to
              protect users or the service, respond to suspected misuse, comply
              with law, or address an overdue or expired subscription. Where
              practical, we will give notice and a chance to resolve the issue.
              You remain responsible for exporting any records you need before
              access ends. Data handling after closure is described in the
              Privacy Policy and remains subject to legal retention
              requirements.
            </p>
          </section>

          <section id="availability">
            <h2>10. Availability and liability</h2>
            <p>
              We work to keep Salon useful and secure, but the service may be
              unavailable for maintenance, technical problems, or events outside
              our reasonable control. We may change or discontinue a feature and
              will give notice where practical. Keep separate records for
              information that is important to your business.
            </p>
            <p>
              To the extent permitted by Sri Lankan law, IDK Solution is not
              responsible for losses caused by inaccurate information you or a
              salon enters, a salon’s services or decisions, missed
              appointments, or an independent third-party service. Nothing in
              these Terms excludes or limits liability or consumer protection
              rights that cannot lawfully be excluded or limited.
            </p>
          </section>

          <section id="law">
            <h2>11. Sri Lankan law</h2>
            <p>
              These Terms are governed by the laws of Sri Lanka. Disputes
              relating to the service should first be raised with us so we can
              try to resolve them. This does not prevent either party from using
              any court, regulator, or other remedy available under applicable
              law, and does not take away mandatory consumer rights.
            </p>
          </section>

          <section id="contact">
            <h2>12. Changes and contact</h2>
            <p>
              We may revise these Terms when Salon or the law changes. We will
              update the date at the top of this page. If a change materially
              affects your use, we will provide notice where practical.
            </p>
            <div className={styles.contactCard}>
              <span className={styles.contactIcon} aria-hidden="true">
                ✳
              </span>
              <div>
                <strong>Contact IDK Solution</strong>
                <p>Police Road, Ketethenna, Kahawatta, Sri Lanka</p>
                <a href="mailto:indunildhanaranga@gmail.com">
                  indunildhanaranga@gmail.com
                </a>
              </div>
            </div>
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
        <Link href="/login">
          Return to sign in <span aria-hidden="true">↗</span>
        </Link>
      </footer>
    </main>
  );
}
