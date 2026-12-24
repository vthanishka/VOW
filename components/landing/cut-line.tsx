import Image from "next/image";
import scissors from "@/public/desk/scissors.webp";

/** Scissors that cut across the page as it scrolls. */
export function CutLine() {
  return (
    <div className="cut-line" aria-hidden>
      <span className="cut-line-done" />
      <span className="cut-line-scissors"><Image src={scissors} alt="" sizes="90px" /></span>
    </div>
  );
}
