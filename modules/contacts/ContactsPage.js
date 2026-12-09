import {Suspense} from "react";
import QRCode from "qrcode";
import ContactConsole from "@/components/layout/ContactConsole";
import {contacts} from "@/data/contacts";
import {getDictionary} from "@/lib/i18n/getDictionary";
import {pageHeading} from "@/lib/pageMetadata";
import {contactIcons} from "./contactIcons";
import VisitorBridge from "./VisitorBridge";
import VisitorLocation from "./VisitorLocation";
import styles from "./ContactsPage.module.scss";

const QR_OPTIONS = {type: "svg", margin: 2, errorCorrectionLevel: "M", color: {dark: "#000000", light: "#ffffff"}};

export default async function ContactsPage() {
  const {metadata} = await getDictionary();
  const items = await Promise.all(contacts.map(async (contact) => ({
    ...contact,
    icon: contactIcons[contact.id],
    qr: await QRCode.toString(contact.href, QR_OPTIONS),
  })));

  return (
    <main className={styles.page}>
      <h1 className={styles.srOnly}>{pageHeading(metadata, "contacts")}</h1>
      <ContactConsole contacts={items} />
      <Suspense fallback={<VisitorBridge location={null} />}>
        <VisitorLocation />
      </Suspense>
    </main>
  );
}
