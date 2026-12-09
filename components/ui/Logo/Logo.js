import Image from "next/image";
import Link from "next/link";
import styles from "./Logo.module.scss";

export default function Logo({ href, label }) {
  return (
    <Link href={href} aria-label={label} className={styles.logo}>
      <Image src="/textures/dd-logo.png" alt="" width={2095} height={1317} sizes="84px" preload className={styles.image} />
    </Link>
  );
}
