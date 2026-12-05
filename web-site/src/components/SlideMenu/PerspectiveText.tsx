// Üzerine gelince yazı 3D küp gibi döner: ilk satır yukarı kaçar, ikinci satır alttan katlanarak gelir.
// Referans: giats.me "Menu" / "Get in touch" butonları (perspectiveText).
import "./PerspectiveText.css";

export default function PerspectiveText({ label, label2 }: { label: string; label2?: string }) {
  return (
    <span className="persp-text">
      <span className="persp-text__inner">
        <span>{label}</span>
        <span aria-hidden="true">{label2 ?? label}</span>
      </span>
    </span>
  );
}
