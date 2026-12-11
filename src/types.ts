/** A challenge somebody else sent to the player (Lichess or FICS). */
export interface IncomingChallenge {
  id: string; // Lichess challenge id, or the challenger's name on FICS
  from: string;
  rating?: string;
  tc: string; // e.g. "10+0"
  rated: boolean;
}
