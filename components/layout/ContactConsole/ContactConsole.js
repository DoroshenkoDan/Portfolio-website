"use client";

import {useEffect, useRef, useState} from "react";
import usePageEdges from "@/hooks/usePageEdges";
import {windowEdges} from "@/lib/windowEdges";
import {sendContactPulse, setContactIcon} from "@/webgl/sceneStatus";
import styles from "./ContactConsole.module.scss";

const COPIED_FOR = 1500;
const KEYS = {ArrowDown: 1, ArrowUp: -1};

const external = (href) => href.startsWith("http");

function Icon({ icon }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={styles.icon}>
      {icon.stroke
        ? <path d={icon.path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        : <path d={icon.path} fill="currentColor" />}
    </svg>
  );
}

export default function ContactConsole({ contacts }) {
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [copied, setCopied] = useState(null);
  const list = useRef(null);
  const copiedTimer = useRef(null);
  const contact = contacts[selected];

  usePageEdges(windowEdges);

  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  useEffect(() => {
    setContactIcon(contacts[hovered ?? selected].icon);
  }, [contacts, hovered, selected]);

  const onKeyDown = (event) => {
    const direction = KEYS[event.key];
    if(!direction) return;
    event.preventDefault();
    const rows = [...list.current.querySelectorAll("button")];
    const from = rows.indexOf(document.activeElement);
    const next = from === -1 ? selected : from + direction;
    rows[(next + rows.length) % rows.length].focus();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(contact.copy ?? contact.value);
    } catch {
      return;
    }
    sendContactPulse();
    setCopied(contact.id);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), COPIED_FOR);
  };

  return (
    <div className={styles.stack}>
      <section aria-label="Contacts" className={styles.terminal}>
        <p aria-hidden="true" className={styles.head}>$ ./contact --list</p>
        <ul ref={list} data-own-arrows="" onKeyDown={onKeyDown} className={styles.list}>
          {contacts.map((item, position) => (
            <li key={item.id}>
              <button
                type="button"
                aria-label={`${item.label}: ${item.value}`}
                aria-pressed={position === selected}
                onClick={() => setSelected(position)}
                onPointerEnter={() => setHovered(position)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(position)}
                onBlur={() => setHovered(null)}
                className={styles.row}
              >
                <span aria-hidden="true" className={styles.pointer}>&gt;</span>
                <Icon icon={item.icon} />
                <span aria-hidden="true" className={styles.name}>{item.id}</span>
                <span aria-hidden="true" className={styles.value}>{item.value}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={styles.actions}>
          <a
            href={contact.href}
            onClick={sendContactPulse}
            target={external(contact.href) ? "_blank" : undefined}
            rel={external(contact.href) ? "noreferrer" : undefined}
            className={styles.action}
          >
            <span className={styles.prompt}>$</span> open {contact.id}
          </a>
          <button type="button" onClick={copy} className={styles.action}>
            {copied === contact.id
              ? <>✓ copied</>
              : <><span className={styles.prompt}>$</span> copy</>}
          </button>
        </div>
      </section>

      <aside aria-hidden="true" className={styles.scanner}>
        <p className={styles.head}>$ qr --scan {contact.id}</p>
        <div className={styles.scan}>
          <div key={contact.id} className={styles.qr} dangerouslySetInnerHTML={{__html: contact.qr}} />
          <div className={styles.info}>
            <p className={styles.label}>
              <Icon icon={contact.icon} />
              <span>{contact.label}</span>
            </p>
            <p className={styles.infoValue}>{contact.value}</p>
            <p className={styles.hint}>{"// scan with your phone camera"}</p>
          </div>
        </div>
      </aside>
    </div>
  );
}
