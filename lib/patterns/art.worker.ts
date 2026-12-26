import { renderArt, type Art } from "./render";

export interface ArtRequest {
  id: number;
  art: Art;
}
export type ArtReply = { id: number; blob: Blob } | { id: number; error: string };

const reply = (message: ArtReply): void => self.postMessage(message);

self.addEventListener("message", (event: MessageEvent<ArtRequest>) => {
  const { id, art } = event.data;
  renderArt(art).then(
    (blob) => reply({ id, blob }),
    (error: unknown) => reply({ id, error: error instanceof Error ? error.message : String(error) }),
  );
});
