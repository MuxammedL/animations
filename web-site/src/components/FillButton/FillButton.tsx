import "./FillButton.css";

function Btn({ children, dark = false }: { children: string; dark?: boolean }) {
  return (
    <button className={`fill-btn ${dark ? "dark" : ""}`}>
      <span className="label">{children}</span>
      <span className="blob one" />
      <span className="blob two" />
      <span className="blob three" />
    </button>
  );
}

export default function FillButton() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#0b0b0f] text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      <div className="text-center">
        <h1 className="mb-12 text-4xl font-bold sm:text-6xl">Fill button</h1>
        <div className="flex flex-wrap items-center justify-center gap-8">
          <Btn>Get in touch</Btn>
          <Btn dark>See our work</Btn>
        </div>
      </div>
    </div>
  );
}
