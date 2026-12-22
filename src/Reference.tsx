import { useEffect, useRef, useState } from "react";
import * as I from "./icons";
import "./reference.css";

export function Reference({
  onChange,
}: {
  onChange: (selected: boolean) => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const current = useRef("");
  const pending = useRef("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(false);
  function release(ref: { current: string }) {
    if (ref.current) URL.revokeObjectURL(ref.current);
    ref.current = "";
  }
  useEffect(
    () => () => {
      release(current);
      release(pending);
    },
    [],
  );
  function remove() {
    release(current);
    release(pending);
    setUrl("");
    setError("");
    onChange(false);
    picker.current?.focus();
  }
  async function choose(file?: File) {
    if (!file) return;
    release(pending);
    setError("");
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      !file.size ||
      file.size > 10 * 1024 * 1024
    ) {
      setError("Choose a PNG, JPEG or WebP up to 10 MB.");
      return;
    }
    const next = URL.createObjectURL(file);
    pending.current = next;
    const image = new Image();
    image.src = next;
    try {
      await image.decode();
      if (pending.current !== next) return;
      release(current);
      current.current = next;
      pending.current = "";
      setUrl(next);
      onChange(true);
    } catch {
      if (pending.current !== next) return;
      release(pending);
      setError("This image couldn’t be opened. Try a new screenshot.");
    }
  }
  return (
    <div
      className="reference"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        choose(e.dataTransfer.files[0]);
      }}
    >
      <div className="refActions">
        <label className="refPick">
          <input
            ref={picker}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <svg
            width="17"
            height="17"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <rect x="2" y="3" width="16" height="14" rx="3" />
            <circle cx="7" cy="8" r="1.4" />
            <path d="m3 15 4-4 3 3 4-5 4 5" />
          </svg>
          {url ? "Replace screenshot" : "Add screenshot"}
        </label>
        {url ? <button onClick={remove}>Remove</button> : <span>Optional</span>}
      </div>
      {url && (
        <button
          className="refView"
          aria-label="Enlarge screenshot"
          onClick={() => {
            setZoom(false);
            viewer.current?.showModal();
          }}
        >
          <img src={url} alt="Local reference" />
          <span>
            <I.Eye /> Enlarge
          </span>
        </button>
      )}
      <div role="status">
        {url
          ? "Image stays here. AI reads only your notes."
          : "For your reference only. AI reads your notes."}
      </div>
      {error && <div role="alert">{error}</div>}
      <dialog ref={viewer} aria-label="Screenshot reference">
        <div className="row">
          <button onClick={() => setZoom(!zoom)}>
            {zoom ? "Fit to width" : "Actual size"}
          </button>
          <button
            aria-label="Close screenshot"
            onClick={() => viewer.current?.close()}
          >
            <I.Close />
          </button>
        </div>
        <div className="refScroll" tabIndex={0}>
          {url && (
            <img
              style={{ maxWidth: zoom ? "none" : "100%" }}
              src={url}
              alt="Your local screenshot"
            />
          )}
        </div>
      </dialog>
    </div>
  );
}
