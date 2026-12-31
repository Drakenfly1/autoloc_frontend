import { Link } from "react-router-dom";
import { useEffect, useRef, type ReactNode } from "react";
import { X, ArrowUpRight } from "lucide-react";
export function Logo() {
  return (
    <Link className="logo" to="/">
      <img src="/mark.svg" alt="" />
      AUTO<span>LOC</span>
    </Link>
  );
}
export function Spinner() {
  return <i className="spinner" role="status" aria-label="Chargement" />;
}
export function Modal({
  title,
  close,
  children,
  busy,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <div className="row">
        <h3>{title}</h3>
        <button
          className="circle"
          disabled={busy}
          onClick={close}
          aria-label="Fermer"
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Esprit() {
  return (
    <a
      className="esprit"
      href="https://esprit.tn"
      target="_blank"
      rel="noreferrer"
    >
      <small>Projet académique</small>
      <b>
        esprit<span>.</span>
      </b>
      <ArrowUpRight size={16} />
    </a>
  );
}
