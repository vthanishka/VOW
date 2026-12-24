import { ElementPicture } from "@/components/board-preview";
import { Credit } from "@/components/picture";
import { elementLabel } from "@/lib/element-label";
import type { Piece } from "@/lib/rooms";
import type { BoardElement, ImageAsset } from "@/lib/types";

export const imagesOf = (e: BoardElement, image: ImageAsset | null) => (e.type === "image" && image ? { [e.imageId]: image } : {});
export const pieceLabel = (p: Piece) => elementLabel({ ...p.element, name: undefined }, imagesOf(p.element, p.image));

/** A shared piece, with whose it is and what it means to them. */
export function PieceCard({ piece, owner, children }: { piece: Piece; owner: string; children?: React.ReactNode }) {
  return (
    <figure className="piece">
      <div className="piece-picture" role="img" aria-label={pieceLabel(piece)}><ElementPicture element={piece.element} images={imagesOf(piece.element, piece.image)} /></div>
      <figcaption>
        <span className="piece-owner">{owner}</span>
        {piece.meaning ? <q>{piece.meaning}</q> : <span className="muted">No words added</span>}
        {piece.image && piece.image.provider !== "upload" && <Credit image={piece.image} />}
        {children}
      </figcaption>
    </figure>
  );
}
